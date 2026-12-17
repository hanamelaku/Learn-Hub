const fs = require("fs");
const db = require("../config/db");
const {
    buildVerifyUrl,
    resolveStoredCertificatePath,
    writeCertificatePdfToDisk,
    fetchJoinedCertificateById,
    ensureCourseCertificate
} = require("../utils/certificateGenerator");

// Issue a certificate (idempotent; enforces completion eligibility on backend)
const issueCertificate = async (req, res) => {
    try {
        const studentId = req.user.id;
        const { courseId } = req.params;
        const numericCourseId = Number(courseId);

        if (!courseId || !Number.isInteger(numericCourseId) || numericCourseId <= 0) {
            return res.status(400).json({
                message: "A valid course ID is required."
            });
        }

        const outcome = await ensureCourseCertificate(studentId, numericCourseId);

        if (!outcome.completion.enrolled) {
            return res.status(404).json({
                message: "Enrollment not found."
            });
        }

        if (!outcome.completion.allRequirementsMet) {
            return res.status(403).json({
                message:
                    outcome.completion.missingRequirements[0] ||
                    "You must complete all lessons and assessments before receiving a certificate.",
                missingRequirements: outcome.completion.missingRequirements
            });
        }

        return res.status(outcome.alreadyExists ? 200 : 201).json({
            message: outcome.alreadyExists
                ? "Certificate already issued."
                : "Certificate issued successfully.",
            certificate: outcome.certificate
        });
    } catch (error) {
        console.error("Issue certificate error:", error);
        return res.status(500).json({
            message: "Failed to issue certificate."
        });
    }
};

// Get certificates belonging to the logged-in student (auto-issuing any newly qualified courses)
const getMyCertificates = async (req, res) => {
    try {
        const studentId = req.user.id;

        // Automatically finalize any enrolled course whose requirements are already met
        const [unissuedEnrollments] = await db.query(
            `SELECT e.course_id, co.title AS course_title
             FROM enrollments e
             JOIN courses co ON e.course_id = co.id
             LEFT JOIN certificates cert
                ON cert.student_id = e.student_id AND cert.course_id = e.course_id
             WHERE e.student_id = ? AND cert.id IS NULL`,
            [studentId]
        );

        for (const row of unissuedEnrollments) {
            try {
                await ensureCourseCertificate(studentId, row.course_id);
            } catch (certErr) {
                console.error(`Auto-issue certificate warning (course ${row.course_id}):`, certErr);
            }
        }

        const [certificates] = await db.query(
            `SELECT
                c.id,
                c.course_id,
                c.certificate_code,
                c.certificate_file_url,
                c.status,
                c.issued_at,
                co.title AS course_title,
                u.name AS student_name,
                inst.name AS instructor_name
             FROM certificates c
             JOIN courses co ON c.course_id = co.id
             JOIN users u ON c.student_id = u.id
             JOIN users inst ON co.instructor_id = inst.id
             WHERE c.student_id = ?
             ORDER BY c.issued_at DESC`,
            [studentId]
        );

        const enriched = certificates.map((c) => ({
            ...c,
            verifyUrl: buildVerifyUrl(c.certificate_code),
            issuer: "LearnHub Interactive E-Learning Platform"
        }));

        return res.json({
            message: "Certificates retrieved successfully.",
            certificates: enriched,
            eligibleCourses: []
        });
    } catch (error) {
        console.error("Get certificates error:", error);
        return res.status(500).json({
            message: "Failed to retrieve certificates."
        });
    }
};

// Download certificate PDF (serves stored PDF from disk or generates on demand)
const downloadCertificatePdf = async (req, res) => {
    try {
        const certId = Number(req.params.id);
        if (!Number.isInteger(certId) || certId <= 0) {
            return res.status(400).json({ message: "Invalid certificate ID." });
        }

        const cert = await fetchJoinedCertificateById(certId);
        if (!cert) {
            return res.status(404).json({ message: "Certificate not found." });
        }

        if (req.user.role !== "admin" && Number(cert.student_id) !== Number(req.user.id)) {
            return res.status(403).json({ message: "Access denied." });
        }

        if (cert.status !== "valid") {
            return res.status(400).json({
                message: "This certificate has been revoked and cannot be downloaded."
            });
        }

        let pdfBuffer = null;
        const storedPath = resolveStoredCertificatePath(cert.certificate_file_url);
        if (storedPath && fs.existsSync(storedPath)) {
            const candidate = fs.readFileSync(storedPath);
            if (candidate && candidate.length > 100 && candidate.subarray(0, 5).toString("ascii") === "%PDF-") {
                pdfBuffer = candidate;
            }
        }

        if (!pdfBuffer) {
            const generated = await writeCertificatePdfToDisk(cert);
            pdfBuffer = generated.buffer;
            await db.query(
                "UPDATE certificates SET certificate_file_url = ? WHERE id = ?",
                [generated.relPath, cert.id]
            );
        }

        const safeCode = String(cert.certificate_code || cert.id).replace(/[^A-Za-z0-9_-]/g, "");
        const filename = `LearnHub-Certificate-${safeCode}.pdf`;

        res.status(200);
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
        res.setHeader("Content-Length", String(pdfBuffer.length));
        res.setHeader("Cache-Control", "private, no-store");
        res.setHeader("X-Content-Type-Options", "nosniff");
        return res.end(pdfBuffer);
    } catch (error) {
        console.error("Download certificate PDF error:", error);
        if (!res.headersSent) {
            return res.status(500).json({ message: "Failed to generate certificate PDF." });
        }
    }
};

// Public certificate verification
const verifyCertificate = async (req, res) => {
    try {
        const code = (req.params.code || "").trim();
        if (!code) {
            return res.status(400).json({
                valid: false,
                message: "Certificate code is required."
            });
        }

        const [certificates] = await db.query(
            `SELECT
                c.certificate_code,
                c.status,
                c.issued_at,
                u.name AS student_name,
                co.title AS course_title,
                inst.name AS instructor_name
             FROM certificates c
             JOIN users u ON c.student_id = u.id
             JOIN courses co ON c.course_id = co.id
             JOIN users inst ON co.instructor_id = inst.id
             WHERE c.certificate_code = ?`,
            [code]
        );

        if (certificates.length === 0) {
            return res.status(404).json({
                valid: false,
                message: "Certificate not found."
            });
        }

        const certificate = {
            ...certificates[0],
            issuer: "LearnHub Interactive E-Learning Platform",
            verifyUrl: buildVerifyUrl(certificates[0].certificate_code)
        };

        if (certificate.status !== "valid") {
            return res.status(400).json({
                valid: false,
                revoked: true,
                message: "This certificate has been revoked.",
                certificate
            });
        }

        return res.json({
            valid: true,
            revoked: false,
            message: "Certificate is valid.",
            certificate
        });
    } catch (error) {
        console.error("Verify certificate error:", error);
        return res.status(500).json({
            message: "Failed to verify certificate."
        });
    }
};

module.exports = {
    issueCertificate,
    getMyCertificates,
    downloadCertificatePdf,
    verifyCertificate
};
