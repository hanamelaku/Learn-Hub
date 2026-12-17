const db = require("../config/db");
const { evaluateCourseCompletion } = require("../utils/courseCompletion");
const { ensureCourseCertificate } = require("../utils/certificateGenerator");

const trackLessonAccess = async (req, res) => {
    try {
        const studentId = req.user.id;
        const lessonId = Number(req.params.lessonId);

        if (!Number.isInteger(lessonId) || lessonId <= 0) {
            return res.status(400).json({
                message: "Invalid lesson ID."
            });
        }

        // Find the student's enrollment for this lesson's course
        const [records] = await db.execute(
            `SELECT e.id AS enrollment_id
             FROM enrollments e
             JOIN modules m ON e.course_id = m.course_id
             JOIN lessons l ON l.module_id = m.id
             WHERE e.student_id = ? AND l.id = ?`,
            [studentId, lessonId]
        );

        if (records.length === 0) {
            return res.status(403).json({
                message: "You must enroll in this course first."
            });
        }

        const enrollmentId = records[0].enrollment_id;

        // Create a progress record or update its last access time
        await db.execute(
            `INSERT INTO lesson_progress
             (enrollment_id, lesson_id, last_accessed_at)
             VALUES (?, ?, CURRENT_TIMESTAMP)
             ON DUPLICATE KEY UPDATE
             last_accessed_at = CURRENT_TIMESTAMP`,
            [enrollmentId, lessonId]
        );

        return res.status(200).json({
            message: "Lesson access recorded successfully."
        });

    } catch (error) {
        console.error("Track lesson access error:", error);

        return res.status(500).json({
            message: "Unable to record lesson access."
        });
    }
};


// Mark a lesson as completed
const completeLesson = async (req, res) => {
    try {
        const studentId = req.user.id;
        const lessonId = Number(req.params.lessonId);

        if (!Number.isInteger(lessonId) || lessonId <= 0) {
            return res.status(400).json({
                message: "Invalid lesson ID."
            });
        }

        // Confirm that the student is enrolled in this lesson's course
        const [records] = await db.execute(
            `SELECT e.id AS enrollment_id, m.course_id
             FROM enrollments e
             JOIN modules m ON e.course_id = m.course_id
             JOIN lessons l ON l.module_id = m.id
             WHERE e.student_id = ? AND l.id = ?`,
            [studentId, lessonId]
        );

        if (records.length === 0) {
            return res.status(403).json({
                message: "You must enroll in this course first."
            });
        }

        const enrollmentId = records[0].enrollment_id;
        const courseId = records[0].course_id;

        // Save completion status
        await db.execute(
            `INSERT INTO lesson_progress
             (enrollment_id, lesson_id, is_completed,
              completed_at, last_accessed_at)
             VALUES (?, ?, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
             ON DUPLICATE KEY UPDATE
             is_completed = TRUE,
             completed_at = COALESCE(completed_at, CURRENT_TIMESTAMP),
             last_accessed_at = CURRENT_TIMESTAMP`,
            [enrollmentId, lessonId]
        );

        let completion = { allRequirementsMet: false };
        let issuedCert = null;
        try {
            completion = await evaluateCourseCompletion(studentId, courseId);
            if (completion.allRequirementsMet) {
                const certResult = await ensureCourseCertificate(studentId, courseId);
                issuedCert = certResult.certificate;
            }
        } catch (certErr) {
            console.error("Post-lesson certificate issuance warning:", certErr);
        }

        return res.status(200).json({
            message: "Lesson marked as completed.",
            courseCompleted: Boolean(completion.allRequirementsMet),
            completion,
            certificate: issuedCert
        });

    } catch (error) {
        console.error("Complete lesson error:", error);

        return res.status(500).json({
            message: "Unable to complete lesson."
        });
    }
};


// Get a student's progress in a course
const getCourseProgress = async (req, res) => {
    try {
        const studentId = req.user.id;
        const courseId = Number(req.params.courseId);

        if (!Number.isInteger(courseId) || courseId <= 0) {
            return res.status(400).json({
                message: "Invalid course ID."
            });
        }

        // Check that the student is enrolled
        const [enrollments] = await db.execute(
            `SELECT id
             FROM enrollments
             WHERE student_id = ? AND course_id = ?`,
            [studentId, courseId]
        );

        if (enrollments.length === 0) {
            return res.status(403).json({
                message: "You are not enrolled in this course."
            });
        }

        const enrollmentId = enrollments[0].id;

        // Get every lesson and its completion status
        const [lessons] = await db.execute(
            `SELECT
                l.id,
                l.title,
                l.lesson_order,
                m.title AS module_title,
                COALESCE(lp.is_completed, FALSE) AS is_completed,
                lp.completed_at,
                lp.last_accessed_at
             FROM modules m
             JOIN lessons l ON l.module_id = m.id
             LEFT JOIN lesson_progress lp
                ON lp.lesson_id = l.id
                AND lp.enrollment_id = ?
             WHERE m.course_id = ?
             ORDER BY m.module_order, l.lesson_order`,
            [enrollmentId, courseId]
        );

        const totalLessons = lessons.length;

        const completedLessons = lessons.filter(
            lesson => Boolean(lesson.is_completed)
        ).length;

        const percentage = totalLessons === 0
            ? 0
            : Math.round((completedLessons / totalLessons) * 100);

        const [lastAccessedRows] = await db.execute(
            `SELECT lesson_id
             FROM lesson_progress
             WHERE enrollment_id = ?
             ORDER BY last_accessed_at DESC
             LIMIT 1`,
            [enrollmentId]
        );

        const lastAccessedLessonId = lastAccessedRows[0]?.lesson_id || null;

        const completion = await evaluateCourseCompletion(studentId, courseId);
        if (completion.allRequirementsMet) {
            try {
                await ensureCourseCertificate(studentId, courseId);
            } catch (certErr) {
                console.error("Course progress certificate issuance warning:", certErr);
            }
        }

        const [certs] = await db.execute(
            `SELECT id, certificate_code, certificate_file_url, status, issued_at
             FROM certificates
             WHERE student_id = ? AND course_id = ?`,
            [studentId, courseId]
        );

        return res.status(200).json({
            courseId,
            totalLessons,
            completedLessons,
            remainingLessons: totalLessons - completedLessons,
            percentage,
            lastAccessedLessonId,
            totalExercises: completion.totalExercises,
            passedExercises: completion.passedExercises,
            totalQuizzes: completion.totalQuizzes,
            passedQuizzes: completion.passedQuizzes,
            certificateEligible: completion.allRequirementsMet,
            missingRequirements: completion.missingRequirements,
            certificate: certs[0] || null,
            lessons
        });

    } catch (error) {
        console.error("Get course progress error:", error);

        return res.status(500).json({
            message: "Unable to retrieve course progress."
        });
    }
};


module.exports = {
    trackLessonAccess,
    completeLesson,
    getCourseProgress
};
