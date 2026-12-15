const db = require("../config/db");
const { validatePasswordStrength, hashPassword } = require("../utils/passwordPolicy");

// 1. Get comprehensive platform statistics & recent activity
const getPlatformStats = async (req, res) => {
    try {
        const [[userCounts]] = await db.query(`
            SELECT
                COUNT(*) AS totalUsers,
                SUM(CASE WHEN role = 'student' THEN 1 ELSE 0 END) AS totalStudents,
                SUM(CASE WHEN role = 'instructor' THEN 1 ELSE 0 END) AS totalInstructors,
                SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END) AS totalAdmins
            FROM users
        `);

        const [[courseCounts]] = await db.query(`
            SELECT
                COUNT(*) AS totalCourses,
                SUM(CASE WHEN is_published = 1 THEN 1 ELSE 0 END) AS publishedCourses,
                SUM(CASE WHEN is_published = 0 THEN 1 ELSE 0 END) AS draftCourses
            FROM courses
        `);

        const [[contentCounts]] = await db.query(`
            SELECT
                (SELECT COUNT(*) FROM categories) AS totalCategories,
                (SELECT COUNT(*) FROM modules) AS totalModules,
                (SELECT COUNT(*) FROM lessons) AS totalLessons,
                (SELECT COUNT(*) FROM exercises) AS totalExercises,
                (SELECT COUNT(*) FROM quizzes) AS totalQuizzes,
                (SELECT COUNT(*) FROM enrollments) AS totalEnrollments,
                (SELECT COUNT(*) FROM enrollments WHERE status = 'completed') AS completedEnrollments,
                (SELECT COUNT(*) FROM certificates WHERE status = 'valid') AS totalCertificates,
                (SELECT COUNT(*) FROM exercise_submissions) AS totalSubmissions,
                (SELECT COUNT(*) FROM quiz_attempts) AS totalQuizAttempts,
                (SELECT COUNT(*) FROM course_reviews) AS totalReviews
        `);

        const [recentEnrollments] = await db.query(`
            SELECT
                e.id,
                e.enrollment_date AS created_at,
                e.status,
                u.name AS student_name,
                c.title AS course_title
            FROM enrollments e
            JOIN users u ON e.student_id = u.id
            JOIN courses c ON e.course_id = c.id
            ORDER BY e.enrollment_date DESC
            LIMIT 6
        `);

        const [recentCertificates] = await db.query(`
            SELECT
                cert.id,
                cert.certificate_code,
                cert.status,
                cert.issued_at,
                u.name AS student_name,
                c.title AS course_title
            FROM certificates cert
            JOIN users u ON cert.student_id = u.id
            JOIN courses c ON cert.course_id = c.id
            ORDER BY cert.issued_at DESC
            LIMIT 6
        `);

        res.status(200).json({
            stats: {
                totalUsers: Number(userCounts.totalUsers || 0),
                totalStudents: Number(userCounts.totalStudents || 0),
                totalInstructors: Number(userCounts.totalInstructors || 0),
                totalAdmins: Number(userCounts.totalAdmins || 0),
                totalCourses: Number(courseCounts.totalCourses || 0),
                publishedCourses: Number(courseCounts.publishedCourses || 0),
                draftCourses: Number(courseCounts.draftCourses || 0),
                totalCategories: Number(contentCounts.totalCategories || 0),
                totalModules: Number(contentCounts.totalModules || 0),
                totalLessons: Number(contentCounts.totalLessons || 0),
                totalExercises: Number(contentCounts.totalExercises || 0),
                totalQuizzes: Number(contentCounts.totalQuizzes || 0),
                totalEnrollments: Number(contentCounts.totalEnrollments || 0),
                completedEnrollments: Number(contentCounts.completedEnrollments || 0),
                totalCertificates: Number(contentCounts.totalCertificates || 0),
                totalSubmissions: Number(contentCounts.totalSubmissions || 0),
                totalQuizAttempts: Number(contentCounts.totalQuizAttempts || 0),
                totalReviews: Number(contentCounts.totalReviews || 0)
            },
            recentEnrollments,
            recentCertificates
        });
    } catch (error) {
        console.error("Admin stats error:", error);
        res.status(500).json({ message: "Unable to load platform statistics." });
    }
};

// 2. List users with search & role filtering + course/enrollment summary
const getUsers = async (req, res) => {
    try {
        const { q, role } = req.query;

        let sql = `
            SELECT
                u.id,
                u.name,
                u.email,
                u.role,
                u.profile_image_url,
                u.bio,
                u.created_at,
                (SELECT COUNT(*) FROM courses c WHERE c.instructor_id = u.id) AS courses_created,
                (SELECT COUNT(*) FROM enrollments e WHERE e.student_id = u.id) AS enrollments_count
            FROM users u
            WHERE 1=1
        `;
        const params = [];

        if (q && q.trim() !== "") {
            sql += " AND (u.name LIKE ? OR u.email LIKE ?)";
            const pattern = `%${q.trim()}%`;
            params.push(pattern, pattern);
        }

        if (role && ["student", "instructor", "admin"].includes(role)) {
            sql += " AND u.role = ?";
            params.push(role);
        }

        sql += " ORDER BY u.created_at DESC";

        const [users] = await db.query(sql, params);
        res.status(200).json({ users });
    } catch (error) {
        console.error("Admin get users error:", error);
        res.status(500).json({ message: "Unable to retrieve users." });
    }
};

// 3. Create a user (student, instructor, or admin)
const createUser = async (req, res) => {
    try {
        const { name, email, password, role } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Name, email, and password are required."
            });
        }

        const cleanName = name.trim();
        const cleanEmail = email.trim().toLowerCase();
        const cleanRole = role || "instructor";

        if (!["student", "instructor", "admin"].includes(cleanRole)) {
            return res.status(400).json({ message: "Invalid user role." });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            return res.status(400).json({ message: "Please enter a valid email address." });
        }

        const pwdCheck = validatePasswordStrength(password);
        if (!pwdCheck.valid) {
            return res.status(400).json({
                message: pwdCheck.message,
                errors: pwdCheck.failedRules
            });
        }

        const [existing] = await db.query(
            "SELECT id FROM users WHERE email = ?",
            [cleanEmail]
        );
        if (existing.length > 0) {
            return res.status(409).json({
                message: "This email is already registered."
            });
        }

        const hashedPassword = await hashPassword(password);
        const [result] = await db.query(
            `INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)`,
            [cleanName, cleanEmail, hashedPassword, cleanRole]
        );

        res.status(201).json({
            message: "User created successfully.",
            user: {
                id: result.insertId,
                name: cleanName,
                email: cleanEmail,
                role: cleanRole
            }
        });
    } catch (error) {
        console.error("Admin create user error:", error);
        res.status(500).json({ message: "Unable to create user." });
    }
};

// 4. Update user role securely
const updateUserRole = async (req, res) => {
    try {
        const targetId = Number(req.params.id);
        const { role } = req.body;

        if (!Number.isInteger(targetId) || targetId <= 0) {
            return res.status(400).json({ message: "Invalid user ID." });
        }

        if (!["student", "instructor", "admin"].includes(role)) {
            return res.status(400).json({ message: "Invalid user role." });
        }

        if (targetId === req.user.id && role !== "admin") {
            return res.status(400).json({
                message: "You cannot remove your own administrator role."
            });
        }

        const [users] = await db.query("SELECT id, role FROM users WHERE id = ?", [targetId]);
        if (users.length === 0) {
            return res.status(404).json({ message: "User not found." });
        }

        await db.query("UPDATE users SET role = ? WHERE id = ?", [role, targetId]);

        res.status(200).json({
            message: "User role updated successfully."
        });
    } catch (error) {
        console.error("Admin update role error:", error);
        res.status(500).json({ message: "Unable to update user role." });
    }
};

// 5. Delete a user safely
const deleteUser = async (req, res) => {
    const connection = await db.getConnection();
    try {
        const targetId = Number(req.params.id);

        if (!Number.isInteger(targetId) || targetId <= 0) {
            return res.status(400).json({ message: "Invalid user ID." });
        }

        if (targetId === req.user.id) {
            return res.status(400).json({
                message: "You cannot delete your own administrator account."
            });
        }

        const [users] = await connection.query(
            "SELECT id, role FROM users WHERE id = ?",
            [targetId]
        );
        if (users.length === 0) {
            return res.status(404).json({ message: "User not found." });
        }

        const [ownedCourses] = await connection.query(
            "SELECT COUNT(*) AS total FROM courses WHERE instructor_id = ?",
            [targetId]
        );
        if (Number(ownedCourses[0].total) > 0) {
            return res.status(400).json({
                message: "Cannot delete an instructor who owns courses. Delete or reassign their courses first."
            });
        }

        await connection.beginTransaction();
        await connection.query("DELETE FROM certificates WHERE student_id = ?", [targetId]);
        await connection.query("DELETE FROM users WHERE id = ?", [targetId]);
        await connection.commit();

        res.status(200).json({ message: "User deleted successfully." });
    } catch (error) {
        await connection.rollback();
        console.error("Admin delete user error:", error);
        res.status(500).json({ message: "Unable to delete user." });
    } finally {
        connection.release();
    }
};

// 6. Get all courses (published & drafts) with counts
const getAllCourses = async (req, res) => {
    try {
        const { q, status } = req.query;

        let sql = `
            SELECT
                c.*,
                cat.name AS category_name,
                u.name AS instructor_name,
                u.email AS instructor_email,
                (SELECT COUNT(*) FROM modules m WHERE m.course_id = c.id) AS module_count,
                (SELECT COUNT(*) FROM lessons l JOIN modules m ON l.module_id = m.id WHERE m.course_id = c.id) AS lesson_count,
                (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) AS enrollment_count
            FROM courses c
            LEFT JOIN categories cat ON c.category_id = cat.id
            JOIN users u ON c.instructor_id = u.id
            WHERE 1=1
        `;
        const params = [];

        if (q && q.trim() !== "") {
            sql += " AND (c.title LIKE ? OR u.name LIKE ?)";
            const pattern = `%${q.trim()}%`;
            params.push(pattern, pattern);
        }

        if (status === "published") {
            sql += " AND c.is_published = 1";
        } else if (status === "draft") {
            sql += " AND c.is_published = 0";
        }

        sql += " ORDER BY c.created_at DESC";

        const [courses] = await db.query(sql, params);
        res.status(200).json({ courses });
    } catch (error) {
        console.error("Admin get courses error:", error);
        res.status(500).json({ message: "Unable to retrieve courses." });
    }
};

// 7. Get all certificate records
const getAllCertificates = async (req, res) => {
    try {
        const [certificates] = await db.query(`
            SELECT
                cert.id,
                cert.student_id,
                cert.course_id,
                cert.certificate_code,
                cert.status,
                cert.issued_at,
                u.name AS student_name,
                u.email AS student_email,
                c.title AS course_title
            FROM certificates cert
            JOIN users u ON cert.student_id = u.id
            JOIN courses c ON cert.course_id = c.id
            ORDER BY cert.issued_at DESC
        `);

        res.status(200).json({ certificates });
    } catch (error) {
        console.error("Admin get certificates error:", error);
        res.status(500).json({ message: "Unable to retrieve certificate records." });
    }
};

// 8. Revoke or reinstate a certificate
const updateCertificateStatus = async (req, res) => {
    try {
        const certId = Number(req.params.id);
        const { status } = req.body;

        if (!Number.isInteger(certId) || certId <= 0) {
            return res.status(400).json({ message: "Invalid certificate ID." });
        }

        if (!["valid", "revoked"].includes(status)) {
            return res.status(400).json({ message: "Status must be 'valid' or 'revoked'." });
        }

        const [result] = await db.query(
            "UPDATE certificates SET status = ? WHERE id = ?",
            [status, certId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Certificate not found." });
        }

        res.status(200).json({
            message: status === "valid" ? "Certificate reinstated." : "Certificate revoked."
        });
    } catch (error) {
        console.error("Update certificate status error:", error);
        res.status(500).json({ message: "Unable to update certificate status." });
    }
};

// 9. Review moderation: list all course reviews
const getAllReviews = async (req, res) => {
    try {
        const [reviews] = await db.query(`
            SELECT
                r.id,
                r.course_id,
                r.student_id,
                r.rating,
                r.comment,
                r.created_at,
                u.name AS student_name,
                u.email AS student_email,
                c.title AS course_title
            FROM course_reviews r
            JOIN users u ON r.student_id = u.id
            JOIN courses c ON r.course_id = c.id
            ORDER BY r.created_at DESC
        `);

        res.status(200).json({ reviews });
    } catch (error) {
        console.error("Admin get reviews error:", error);
        res.status(500).json({ message: "Unable to retrieve reviews." });
    }
};

// 10. Delete a moderated review
const deleteReviewAdmin = async (req, res) => {
    try {
        const reviewId = Number(req.params.id);
        if (!Number.isInteger(reviewId) || reviewId <= 0) {
            return res.status(400).json({ message: "Invalid review ID." });
        }

        const [result] = await db.query(
            "DELETE FROM course_reviews WHERE id = ?",
            [reviewId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Review not found." });
        }

        res.status(200).json({ message: "Review removed by administrator." });
    } catch (error) {
        console.error("Admin delete review error:", error);
        res.status(500).json({ message: "Unable to delete review." });
    }
};

module.exports = {
    getPlatformStats,
    getUsers,
    createUser,
    updateUserRole,
    deleteUser,
    getAllCourses,
    getAllCertificates,
    updateCertificateStatus,
    getAllReviews,
    deleteReviewAdmin
};
