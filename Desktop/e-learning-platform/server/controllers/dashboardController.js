
const db = require("../config/db");

const getStudentDashboard = async (req, res) => {
    try {
        const studentId = req.user.id;
        const [users] = await db.execute(
            `SELECT id, name, email, profile_image_url
             FROM users
             WHERE id = ?`,
            [studentId]
        );

        if (users.length === 0) {
            return res.status(404).json({
                message: "Student not found."
            });
        }

        const [courses] = await db.execute(
            `SELECT
                c.id,
                c.title,
                c.description,
                c.thumbnail_url,
                c.difficulty,
                e.id AS enrollment_id,
                e.enrollment_date,
                e.status,
                (SELECT lp2.lesson_id FROM lesson_progress lp2 WHERE lp2.enrollment_id = e.id ORDER BY lp2.last_accessed_at DESC LIMIT 1) AS last_accessed_lesson_id,
                COUNT(DISTINCT l.id) AS total_lessons,
                COUNT(DISTINCT CASE
                    WHEN lp.is_completed = TRUE THEN l.id
                END) AS completed_lessons
             FROM enrollments e
             JOIN courses c ON e.course_id = c.id
             LEFT JOIN modules m ON m.course_id = c.id
             LEFT JOIN lessons l ON l.module_id = m.id
             LEFT JOIN lesson_progress lp
                ON lp.lesson_id = l.id
                AND lp.enrollment_id = e.id
             WHERE e.student_id = ?
             GROUP BY
                c.id, c.title, c.description,
                c.thumbnail_url, c.difficulty,
                e.id, e.enrollment_date
             ORDER BY e.enrollment_date DESC`,
            [studentId]
        );

        // 3. Calculate progress for each course
        const formattedCourses = courses.map(course => {
            const total = Number(course.total_lessons);
            const completed = Number(course.completed_lessons);

            const percentage = total === 0
                ? 0
                : Math.round((completed / total) * 100);

            return {
                ...course,
                total_lessons: total,
                completed_lessons: completed,
                percentage
            };
        });

        // 4. Get recently accessed lessons
        const [recentLessons] = await db.execute(
            `SELECT
                l.id AS lesson_id,
                l.title AS lesson_title,
                c.id AS course_id,
                c.title AS course_title,
                lp.last_accessed_at
             FROM lesson_progress lp
             JOIN lessons l ON lp.lesson_id = l.id
             JOIN modules m ON l.module_id = m.id
             JOIN courses c ON m.course_id = c.id
             JOIN enrollments e ON lp.enrollment_id = e.id
             WHERE e.student_id = ?
             ORDER BY lp.last_accessed_at DESC
             LIMIT 5`,
            [studentId]
        );

        // 5. Count completed lessons
        const [lessonStats] = await db.execute(
            `SELECT COUNT(*) AS total
             FROM lesson_progress lp
             JOIN enrollments e ON lp.enrollment_id = e.id
             WHERE e.student_id = ?
             AND lp.is_completed = TRUE`,
            [studentId]
        );

        // 6. Count earned certificates
        const [certificateStats] = await db.execute(
            `SELECT COUNT(*) AS total
             FROM certificates
             WHERE student_id = ?
             AND status = 'valid'`,
            [studentId]
        );

        // 7. Count quiz attempts
        const [quizStats] = await db.execute(
            `SELECT COUNT(*) AS total
             FROM quiz_attempts
             WHERE student_id = ?`,
            [studentId]
        );

        // 8. Exercise submissions stats & recent submissions
        const [exerciseStats] = await db.execute(
            `SELECT
                COUNT(*) AS totalSubmissions,
                COUNT(DISTINCT CASE WHEN is_correct = 1 THEN exercise_id END) AS completedExercises
             FROM exercise_submissions
             WHERE student_id = ?`,
            [studentId]
        );

        const [recentSubmissions] = await db.execute(
            `SELECT
                es.id,
                es.exercise_id,
                es.is_correct,
                es.feedback,
                es.submitted_at,
                ex.title AS exercise_title,
                l.id AS lesson_id,
                c.id AS course_id,
                c.title AS course_title
             FROM exercise_submissions es
             JOIN exercises ex ON es.exercise_id = ex.id
             JOIN lessons l ON ex.lesson_id = l.id
             JOIN modules m ON l.module_id = m.id
             JOIN courses c ON m.course_id = c.id
             WHERE es.student_id = ?
             ORDER BY es.submitted_at DESC
             LIMIT 5`,
            [studentId]
        );

        // 9. Recent quiz attempts
        const [recentQuizzes] = await db.execute(
            `SELECT
                qa.id AS attempt_id,
                qa.quiz_id,
                qa.score,
                qa.total_points,
                qa.passed,
                qa.submitted_at,
                q.title AS quiz_title,
                c.id AS course_id,
                c.title AS course_title
             FROM quiz_attempts qa
             JOIN quizzes q ON qa.quiz_id = q.id
             JOIN courses c ON q.course_id = c.id
             WHERE qa.student_id = ? AND qa.submitted_at IS NOT NULL
             ORDER BY qa.submitted_at DESC
             LIMIT 5`,
            [studentId]
        );

        return res.status(200).json({
            message: "Dashboard retrieved successfully.",

            student: users[0],

            statistics: {
                enrolledCourses: formattedCourses.length,
                completedLessons: Number(lessonStats[0].total),
                certificates: Number(certificateStats[0].total),
                quizAttempts: Number(quizStats[0].total),
                completedExercises: Number(exerciseStats[0]?.completedExercises || 0),
                totalSubmissions: Number(exerciseStats[0]?.totalSubmissions || 0)
            },

            courses: formattedCourses,
            recentLessons,
            recentSubmissions,
            recentQuizzes
        });

    } catch (error) {
        console.error("Dashboard error:", error);

        return res.status(500).json({
            message: "Unable to retrieve dashboard."
        });
    }
};

const getInstructorDashboard = async (req, res) => {
    try {
        const instructorId = req.user.id;

        const [courses] = await db.execute(
            `SELECT
                c.*,
                cat.name AS category_name,
                (SELECT COUNT(*) FROM modules m WHERE m.course_id = c.id) AS module_count,
                (SELECT COUNT(*) FROM lessons l JOIN modules m ON l.module_id = m.id WHERE m.course_id = c.id) AS lesson_count,
                (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) AS student_count
             FROM courses c
             LEFT JOIN categories cat ON c.category_id = cat.id
             WHERE c.instructor_id = ?
             ORDER BY c.created_at DESC`,
            [instructorId]
        );

        const [[statsRow]] = await db.execute(
            `SELECT
                (SELECT COUNT(DISTINCT e.student_id)
                 FROM enrollments e
                 JOIN courses c ON e.course_id = c.id
                 WHERE c.instructor_id = ?) AS totalStudents,
                (SELECT COUNT(*)
                 FROM enrollments e
                 JOIN courses c ON e.course_id = c.id
                 WHERE c.instructor_id = ?) AS totalEnrollments,
                (SELECT COUNT(*)
                 FROM lessons l
                 JOIN modules m ON l.module_id = m.id
                 JOIN courses c ON m.course_id = c.id
                 WHERE c.instructor_id = ?) AS totalLessons,
                (SELECT COUNT(*)
                 FROM exercises ex
                 JOIN lessons l ON ex.lesson_id = l.id
                 JOIN modules m ON l.module_id = m.id
                 JOIN courses c ON m.course_id = c.id
                 WHERE c.instructor_id = ?) AS totalExercises,
                (SELECT COUNT(*)
                 FROM exercise_submissions es
                 JOIN exercises ex ON es.exercise_id = ex.id
                 JOIN lessons l ON ex.lesson_id = l.id
                 JOIN modules m ON l.module_id = m.id
                 JOIN courses c ON m.course_id = c.id
                 WHERE c.instructor_id = ?) AS totalSubmissions,
                (SELECT COUNT(*)
                 FROM quizzes q
                 JOIN courses c ON q.course_id = c.id
                 WHERE c.instructor_id = ?) AS totalQuizzes,
                (SELECT COUNT(*)
                 FROM quiz_attempts qa
                 JOIN quizzes q ON qa.quiz_id = q.id
                 JOIN courses c ON q.course_id = c.id
                 WHERE c.instructor_id = ?) AS totalQuizAttempts`,
            [instructorId, instructorId, instructorId, instructorId, instructorId, instructorId, instructorId]
        );

        const [enrollments] = await db.execute(
            `SELECT
                e.id AS enrollment_id,
                e.enrollment_date,
                e.status,
                u.id AS student_id,
                u.name AS student_name,
                u.email AS student_email,
                c.id AS course_id,
                c.title AS course_title,
                (SELECT COUNT(*) FROM lessons l JOIN modules m ON l.module_id = m.id WHERE m.course_id = c.id) AS total_lessons,
                (SELECT COUNT(*) FROM lesson_progress lp WHERE lp.enrollment_id = e.id AND lp.is_completed = 1) AS completed_lessons
             FROM enrollments e
             JOIN courses c ON e.course_id = c.id
             JOIN users u ON e.student_id = u.id
             WHERE c.instructor_id = ?
             ORDER BY e.enrollment_date DESC`,
            [instructorId]
        );

        const [recentSubmissions] = await db.execute(
            `SELECT
                es.id,
                es.exercise_id,
                es.is_correct,
                es.feedback,
                es.submitted_at,
                u.name AS student_name,
                ex.title AS exercise_title,
                c.title AS course_title
             FROM exercise_submissions es
             JOIN exercises ex ON es.exercise_id = ex.id
             JOIN lessons l ON ex.lesson_id = l.id
             JOIN modules m ON l.module_id = m.id
             JOIN courses c ON m.course_id = c.id
             JOIN users u ON es.student_id = u.id
             WHERE c.instructor_id = ?
             ORDER BY es.submitted_at DESC
             LIMIT 10`,
            [instructorId]
        );

        const published = courses.filter((c) => Boolean(c.is_published)).length;

        return res.status(200).json({
            statistics: {
                totalCourses: courses.length,
                publishedCourses: published,
                draftCourses: courses.length - published,
                totalStudents: Number(statsRow.totalStudents || 0),
                totalEnrollments: Number(statsRow.totalEnrollments || 0),
                totalLessons: Number(statsRow.totalLessons || 0),
                totalExercises: Number(statsRow.totalExercises || 0),
                totalSubmissions: Number(statsRow.totalSubmissions || 0),
                totalQuizzes: Number(statsRow.totalQuizzes || 0),
                totalQuizAttempts: Number(statsRow.totalQuizAttempts || 0)
            },
            courses,
            enrollments,
            recentSubmissions
        });
    } catch (error) {
        console.error("Instructor dashboard error:", error);
        return res.status(500).json({
            message: "Unable to retrieve instructor dashboard."
        });
    }
};

module.exports = { getStudentDashboard, getInstructorDashboard };
