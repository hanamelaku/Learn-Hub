
const db = require("../config/db");

const enrollCourse = async (req, res) => {
    try {
        const studentId = req.user.id;
        const { courseId } = req.body;

        if (!courseId) {
            return res.status(400).json({
                message: "Course ID is required."
            });
        }

        const [courses] = await db.execute(
            "SELECT id FROM courses WHERE id = ? AND is_published = TRUE",
            [courseId]
        );

        if (courses.length === 0) {
            return res.status(404).json({
                message: "Published course not found."
            });
        }

        const [existing] = await db.execute(
            `SELECT id FROM enrollments
             WHERE student_id = ? AND course_id = ?`,
            [studentId, courseId]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                message: "You are already enrolled in this course."
            });
        }

        const [result] = await db.execute(
            `INSERT INTO enrollments (student_id, course_id)
             VALUES (?, ?)`,
            [studentId, courseId]
        );

        return res.status(201).json({
            message: "Successfully enrolled in the course.",
            enrollmentId: result.insertId,
            courseId
        });

    } catch (error) {
        console.error("Enrollment error:", error);

        return res.status(500).json({
            message: "Server error while enrolling."
        });
    }
};


const getMyEnrollments = async (req, res) => {
    try {
        const studentId = req.user.id;

        const [enrollments] = await db.execute(
            `SELECT
                e.id AS enrollment_id,
                e.course_id,
                e.enrollment_date,
                e.status,
                c.title,
                c.description,
                c.thumbnail_url,
                c.difficulty,
                c.duration_minutes,
                (SELECT COUNT(*) FROM lessons l JOIN modules m ON l.module_id = m.id WHERE m.course_id = c.id) AS total_lessons,
                (SELECT COUNT(*) FROM lesson_progress lp WHERE lp.enrollment_id = e.id AND lp.is_completed = 1) AS completed_lessons,
                (SELECT lp.lesson_id FROM lesson_progress lp WHERE lp.enrollment_id = e.id ORDER BY lp.last_accessed_at DESC LIMIT 1) AS last_accessed_lesson_id
             FROM enrollments e
             JOIN courses c ON e.course_id = c.id
             WHERE e.student_id = ?
             ORDER BY e.enrollment_date DESC`,
            [studentId]
        );

        const formatted = enrollments.map((item) => {
            const total = Number(item.total_lessons || 0);
            const completed = Number(item.completed_lessons || 0);
            return {
                ...item,
                total_lessons: total,
                completed_lessons: completed,
                percentage: total > 0 ? Math.round((completed / total) * 100) : 0
            };
        });

        return res.status(200).json({ enrollments: formatted });

    } catch (error) {
        console.error("Get enrollments error:", error);

        return res.status(500).json({
            message: "Unable to retrieve enrollments."
        });
    }
};


module.exports = {
    enrollCourse,
    getMyEnrollments
};
