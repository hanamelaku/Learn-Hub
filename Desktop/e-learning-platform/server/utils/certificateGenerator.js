const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const PDFDocument = require("pdfkit");
const QRCode = require("qrcode");
const db = require("../config/db");
const { evaluateCourseCompletion } = require("./courseCompletion");

const CERTIFICATES_DIR = path.resolve(__dirname, "..", "storage", "certificates");

const ensureCertificatesDir = () => {
    fs.mkdirSync(CERTIFICATES_DIR, { recursive: true });
};

const generateCertificateCode = () => {
    return "LH-" + crypto.randomBytes(6).toString("hex").toUpperCase();
};

const getClientBaseUrl = () => {
    const primaryUrl = String(process.env.CLIENT_URL || "http://localhost:5173")
        .split(",")[0]
        .trim()
        .replace(/\/+$/, "");
    return primaryUrl || "http://localhost:5173";
};

const buildVerifyUrl = (certificateCode) => {
    return `${getClientBaseUrl()}/verify-certificate?code=${encodeURIComponent(certificateCode)}`;
};

const getRelativeStoragePath = (certificateCode) => {
    return `storage/certificates/LearnHub-Certificate-${certificateCode}.pdf`;
};

const resolveStoredCertificatePath = (relativeUrl) => {
    if (!relativeUrl) return null;
    const filename = path.basename(String(relativeUrl));
    if (!filename.endsWith(".pdf")) return null;
    const candidate = path.resolve(CERTIFICATES_DIR, filename);
    if (!candidate.startsWith(CERTIFICATES_DIR)) return null;
    return candidate;
};

const drawLearnHubEmblem = (doc, cx, cy, scale = 1) => {
    doc.save();
    doc.translate(cx, cy).scale(scale);

    // Gold graduation cap top diamond
    doc.moveTo(0, -14)
        .lineTo(-18, -6)
        .lineTo(0, 2)
        .lineTo(18, -6)
        .closePath()
        .fill("#FACC15");

    // Cap crown
    doc.moveTo(-10, -2)
        .lineTo(-10, 5)
        .quadraticCurveTo(0, 10, 10, 5)
        .lineTo(10, -2)
        .lineTo(0, 2.5)
        .closePath()
        .fill("#EAB308");

    // Tassel
    doc.moveTo(15, -5)
        .lineTo(15, 4)
        .lineWidth(1.8)
        .stroke("#FACC15");

    // Open white book below cap
    doc.moveTo(-14, 10)
        .lineTo(-2, 13)
        .lineTo(-2, 22)
        .lineTo(-14, 19)
        .closePath()
        .lineWidth(1.6)
        .stroke("#FFFFFF");

    doc.moveTo(14, 10)
        .lineTo(2, 13)
        .lineTo(2, 22)
        .lineTo(14, 19)
        .closePath()
        .lineWidth(1.6)
        .stroke("#FFFFFF");

    doc.restore();
};

const drawOfficialSeal = (doc, cx, cy) => {
    doc.save();
    doc.circle(cx, cy, 24).fill("#07172D");
    doc.circle(cx, cy, 20.5).lineWidth(1.5).stroke("#FACC15");
    doc.circle(cx, cy, 16).lineWidth(0.7).stroke("#FACC15");

    // Inner checkmark
    doc.moveTo(cx - 7, cy + 1)
        .lineTo(cx - 2, cy + 6)
        .lineTo(cx + 8, cy - 5)
        .lineWidth(2.4)
        .stroke("#FACC15");
    doc.restore();
};

const renderCertificatePdfBuffer = async (cert) => {
    const verifyUrl = buildVerifyUrl(cert.certificate_code);
    const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
        margin: 1,
        width: 180,
        color: { dark: "#07172D", light: "#FFFFFF" }
    });
    const qrBuffer = Buffer.from(qrDataUrl.split(",")[1], "base64");

    return await new Promise((resolve, reject) => {
        const doc = new PDFDocument({
            layout: "landscape",
            size: "A4",
            margin: 32
        });

        const chunks = [];
        doc.on("data", (chunk) => chunks.push(chunk));
        doc.on("end", () => resolve(Buffer.concat(chunks)));
        doc.on("error", reject);

        const pageWidth = doc.page.width; // 841.89
        const pageHeight = doc.page.height; // 595.28

        // Crisp light porcelain canvas
        doc.rect(0, 0, pageWidth, pageHeight).fill("#FAFBFD");

        // Outer Midnight Navy frame
        doc.rect(20, 20, pageWidth - 40, pageHeight - 40)
            .lineWidth(3)
            .stroke("#07172D");

        // Inner Academic Gold accent frame
        doc.rect(28, 28, pageWidth - 56, pageHeight - 56)
            .lineWidth(1)
            .stroke("#D4AF37");

        // Top Midnight Navy banner
        doc.rect(28, 28, pageWidth - 56, 102).fill("#07172D");

        // Emblem inside header
        drawLearnHubEmblem(doc, 92, 74, 1.05);

        // Header text
        doc.fillColor("#FACC15")
            .font("Helvetica-Bold")
            .fontSize(10.5)
            .text("LEARNHUB INTERACTIVE E-LEARNING PLATFORM", 60, 48, {
                align: "center",
                width: pageWidth - 120,
                characterSpacing: 1.5
            });

        doc.fillColor("#FFFFFF")
            .font("Helvetica-Bold")
            .fontSize(26)
            .text("CERTIFICATE OF COMPLETION", 60, 72, {
                align: "center",
                width: pageWidth - 120,
                characterSpacing: 0.8
            });

        // Decorative gold divider directly below header
        doc.rect(28, 130, pageWidth - 56, 3.5).fill("#EAB308");

        // Main Recipient Section
        doc.fillColor("#64748B")
            .font("Helvetica-Bold")
            .fontSize(11)
            .text("THIS PROUDLY CERTIFIES THAT", 60, 165, {
                align: "center",
                width: pageWidth - 120,
                characterSpacing: 1.4
            });

        doc.fillColor("#07172D")
            .font("Helvetica-Bold")
            .fontSize(33)
            .text(cert.student_name || "LearnHub Student", 64, 192, {
                align: "center",
                width: pageWidth - 128
            });

        // Gold rule under student name
        doc.moveTo(pageWidth / 2 - 150, 238)
            .lineTo(pageWidth / 2 + 150, 238)
            .lineWidth(2)
            .stroke("#EAB308");

        doc.fillColor("#475569")
            .font("Helvetica")
            .fontSize(13)
            .text(
                "has successfully fulfilled all required curriculum lessons, practical exercises, and assessments for",
                90,
                254,
                {
                    align: "center",
                    width: pageWidth - 180
                }
            );

        doc.fillColor("#0B1F3A")
            .font("Helvetica-Bold")
            .fontSize(21)
            .text(cert.course_title, 70, 288, {
                align: "center",
                width: pageWidth - 140
            });

        // Divider above credential footer
        doc.moveTo(56, 382)
            .lineTo(pageWidth - 56, 382)
            .lineWidth(0.75)
            .stroke("#CBD5E1");

        const issuedDate = cert.issued_at
            ? new Date(cert.issued_at).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric"
              })
            : new Date().toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric"
              });

        const footerY = 402;

        // Left Column: Completion Date & Platform Issuer
        doc.fillColor("#64748B")
            .font("Helvetica-Bold")
            .fontSize(8.5)
            .text("COMPLETION DATE", 58, footerY);
        doc.fillColor("#07172D")
            .font("Helvetica-Bold")
            .fontSize(12)
            .text(issuedDate, 58, footerY + 13);

        doc.fillColor("#64748B")
            .font("Helvetica-Bold")
            .fontSize(8.5)
            .text("COURSE INSTRUCTOR", 58, footerY + 42);
        doc.fillColor("#07172D")
            .font("Helvetica-Bold")
            .fontSize(11.5)
            .text(cert.instructor_name || "LearnHub Faculty", 58, footerY + 55);

        doc.fillColor("#64748B")
            .font("Helvetica-Bold")
            .fontSize(8.5)
            .text("ISSUED BY", 58, footerY + 84);
        doc.fillColor("#07172D")
            .font("Helvetica-Bold")
            .fontSize(10.5)
            .text("LearnHub Interactive E-Learning Platform", 58, footerY + 97);

        // Center Column: Seal + Certificate ID + Verification URL
        drawOfficialSeal(doc, 325, footerY + 26);

        doc.fillColor("#64748B")
            .font("Helvetica-Bold")
            .fontSize(8.5)
            .text("AUTHORIZED PLATFORM CREDENTIAL", 362, footerY + 6);
        doc.fillColor("#07172D")
            .font("Helvetica-Bold")
            .fontSize(11)
            .text("LearnHub Certification Registry", 362, footerY + 19);

        doc.fillColor("#64748B")
            .font("Helvetica-Bold")
            .fontSize(8.5)
            .text("CERTIFICATE ID", 362, footerY + 44);
        doc.fillColor("#07172D")
            .font("Courier-Bold")
            .fontSize(12)
            .text(cert.certificate_code, 362, footerY + 57);

        doc.fillColor("#64748B")
            .font("Helvetica-Bold")
            .fontSize(8.5)
            .text("VERIFICATION URL", 362, footerY + 82);
        doc.fillColor("#1D4ED8")
            .font("Helvetica")
            .fontSize(8.5)
            .text(verifyUrl, 362, footerY + 95, {
                width: 280,
                link: verifyUrl,
                underline: true
            });

        // Right Column: QR Code
        doc.rect(pageWidth - 168, footerY - 2, 110, 128)
            .lineWidth(0.75)
            .stroke("#E2E8F0");
        doc.image(qrBuffer, pageWidth - 162, footerY + 4, {
            width: 98,
            height: 98
        });
        doc.fillColor("#475569")
            .font("Helvetica-Bold")
            .fontSize(7.5)
            .text("SCAN QR TO VERIFY", pageWidth - 168, footerY + 107, {
                width: 110,
                align: "center"
            });

        doc.end();
    });
};

const fetchJoinedCertificateById = async (certId, executor = db) => {
    const [rows] = await executor.query(
        `SELECT
            c.*,
            u.name AS student_name,
            co.title AS course_title,
            inst.name AS instructor_name
         FROM certificates c
         JOIN users u ON c.student_id = u.id
         JOIN courses co ON c.course_id = co.id
         JOIN users inst ON co.instructor_id = inst.id
         WHERE c.id = ?`,
        [certId]
    );
    return rows[0] || null;
};

const writeCertificatePdfToDisk = async (cert) => {
    ensureCertificatesDir();
    const relPath = getRelativeStoragePath(cert.certificate_code);
    const fullPath = path.resolve(CERTIFICATES_DIR, path.basename(relPath));
    const buffer = await renderCertificatePdfBuffer(cert);
    fs.writeFileSync(fullPath, buffer);
    return { relPath, fullPath, buffer };
};

/**
 * Automatically issues and persists a certificate + PDF file when a student completes
 * all required lessons, exercises, and quizzes of a course. Idempotent and duplicate-safe.
 */
const ensureCourseCertificate = async (studentId, courseId, executor = db) => {
    const completion = await evaluateCourseCompletion(studentId, courseId, executor);

    if (!completion.enrolled || !completion.allRequirementsMet) {
        return {
            issued: false,
            alreadyExists: false,
            certificate: null,
            completion
        };
    }

    const [existing] = await executor.query(
        `SELECT id, student_id, course_id, certificate_code, certificate_file_url, status, issued_at
         FROM certificates
         WHERE student_id = ? AND course_id = ?`,
        [studentId, courseId]
    );

    if (existing.length > 0) {
        const cert = existing[0];
        if (cert.status === "valid") {
            const existingPath = resolveStoredCertificatePath(cert.certificate_file_url);
            if (!existingPath || !fs.existsSync(existingPath)) {
                try {
                    const fullCert = await fetchJoinedCertificateById(cert.id, executor);
                    if (fullCert) {
                        const { relPath } = await writeCertificatePdfToDisk(fullCert);
                        await executor.query(
                            "UPDATE certificates SET certificate_file_url = ? WHERE id = ?",
                            [relPath, cert.id]
                        );
                        cert.certificate_file_url = relPath;
                    }
                } catch (pdfErr) {
                    console.error("Certificate PDF pre-generation warning:", pdfErr);
                }
            }
        }

        return {
            issued: true,
            alreadyExists: true,
            certificate: {
                ...cert,
                certificateCode: cert.certificate_code,
                verifyUrl: buildVerifyUrl(cert.certificate_code)
            },
            completion
        };
    }

    const certificateCode = generateCertificateCode();
    const relPath = getRelativeStoragePath(certificateCode);

    let certId;
    try {
        const [result] = await executor.query(
            `INSERT INTO certificates
             (student_id, course_id, certificate_code, certificate_file_url, status)
             VALUES (?, ?, ?, ?, 'valid')`,
            [studentId, courseId, certificateCode, relPath]
        );
        certId = Number(result.insertId);
        if (!Number.isInteger(certId) || certId <= 0) {
            throw new Error("Failed to generate certificate ID.");
        }
    } catch (err) {
        if (err.code === "ER_DUP_ENTRY") {
            const [raceRows] = await executor.query(
                `SELECT id, student_id, course_id, certificate_code, certificate_file_url, status, issued_at
                 FROM certificates
                 WHERE student_id = ? AND course_id = ?`,
                [studentId, courseId]
            );
            if (raceRows.length > 0) {
                return {
                    issued: true,
                    alreadyExists: true,
                    certificate: {
                        ...raceRows[0],
                        certificateCode: raceRows[0].certificate_code,
                        verifyUrl: buildVerifyUrl(raceRows[0].certificate_code)
                    },
                    completion
                };
            }
        }
        throw err;
    }

    let fullCert = null;
    try {
        fullCert = await fetchJoinedCertificateById(certId, executor);
        if (fullCert) {
            await writeCertificatePdfToDisk(fullCert);
        }
    } catch (pdfErr) {
        console.error("Certificate PDF disk write warning:", pdfErr);
    }

    return {
        issued: true,
        alreadyExists: false,
        certificate: {
            id: certId,
            studentId,
            courseId,
            certificate_code: certificateCode,
            certificateCode,
            certificate_file_url: relPath,
            status: "valid",
            issued_at: fullCert?.issued_at || new Date().toISOString(),
            verifyUrl: buildVerifyUrl(certificateCode)
        },
        completion
    };
};

module.exports = {
    CERTIFICATES_DIR,
    buildVerifyUrl,
    resolveStoredCertificatePath,
    renderCertificatePdfBuffer,
    writeCertificatePdfToDisk,
    fetchJoinedCertificateById,
    ensureCourseCertificate
};
