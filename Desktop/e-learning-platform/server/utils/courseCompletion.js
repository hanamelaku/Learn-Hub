const db = require("../config/db");

/**
 * Evaluate a student's complete progress and certificate eligibility for a course.
 * Checks lesson completion, practical exercises (if any), and published quizzes (if any).
 */
const evaluateCourseCompletion = async (studentId, courseId, executor = db) => {
    const [enrollments] = await executor.query(
        `SELECT id, status
         FROM enrollments
         WHERE student_id = ? AND course_id = ?`,
        [studentId, courseId]
    );

    if (enrollments.length === 0) {
        return {
            enrolled: false,
            enrollmentId: null,
            status: null,
            totalLessons: 0,
            completedLessons: 0,
            totalExercises: 0,
            passedExercises: 0,
            totalQuizzes: 0,
            passedQuizzes: 0,
            allRequirementsMet: false,
            missingRequirements: ["You must enroll in this course first."]
        };
    }

    const enrollment = enrollments[0];

    // 1. Lessons completion
    const [lessonStats] = await executor.query(
        `SELECT
            COUNT(l.id) AS total_lessons,
            COUNT(CASE WHEN lp.is_completed = TRUE THEN 1 END) AS completed_lessons
         FROM modules m
         JOIN lessons l ON l.module_id = m.id
         LEFT JOIN lesson_progress lp
            ON lp.lesson_id = l.id
            AND lp.enrollment_id = ?
         WHERE m.course_id = ?`,
        [enrollment.id, courseId]
    );

    const totalLessons = Number(lessonStats[0]?.total_lessons || 0);
    const completedLessons = Number(lessonStats[0]?.completed_lessons || 0);

    // 2. Practical exercises completion
    const [exerciseStats] = await executor.query(
        `SELECT
            COUNT(DISTINCT ex.id) AS total_exercises,
            COUNT(DISTINCT CASE WHEN es.is_correct = 1 THEN ex.id END) AS passed_exercises
         FROM modules m
         JOIN lessons l ON l.module_id = m.id
         JOIN exercises ex ON ex.lesson_id = l.id
         LEFT JOIN exercise_submissions es
            ON es.exercise_id = ex.id
            AND es.student_id = ?
            AND es.is_correct = 1
         WHERE m.course_id = ?`,
        [studentId, courseId]
    );

    const totalExercises = Number(exerciseStats[0]?.total_exercises || 0);
    const passedExercises = Number(exerciseStats[0]?.passed_exercises || 0);

    // 3. Published quizzes completion
    const [quizStats] = await executor.query(
        `SELECT
            COUNT(DISTINCT q.id) AS total_quizzes,
            COUNT(DISTINCT CASE WHEN qa.passed = 1 AND qa.submitted_at IS NOT NULL THEN q.id END) AS passed_quizzes
         FROM quizzes q
         LEFT JOIN quiz_attempts qa
            ON qa.quiz_id = q.id
            AND qa.student_id = ?
            AND qa.passed = 1
            AND qa.submitted_at IS NOT NULL
         WHERE q.course_id = ? AND q.is_published = TRUE`,
        [studentId, courseId]
    );

    const totalQuizzes = Number(quizStats[0]?.total_quizzes || 0);
    const passedQuizzes = Number(quizStats[0]?.passed_quizzes || 0);

    const missingRequirements = [];

    if (totalLessons === 0) {
        missingRequirements.push("This course does not have any lessons yet.");
    } else if (completedLessons < totalLessons) {
        const remaining = totalLessons - completedLessons;
        missingRequirements.push(
            `Complete ${remaining} remaining lesson${remaining === 1 ? "" : "s"}.`
        );
    }

    if (totalExercises > 0 && passedExercises < totalExercises) {
        const remaining = totalExercises - passedExercises;
        missingRequirements.push(
            `Pass ${remaining} remaining practical exercise${remaining === 1 ? "" : "s"}.`
        );
    }

    if (totalQuizzes > 0 && passedQuizzes < totalQuizzes) {
        const remaining = totalQuizzes - passedQuizzes;
        missingRequirements.push(
            `Pass ${remaining} remaining course quiz${remaining === 1 ? "" : "zes"}.`
        );
    }

    const allRequirementsMet = missingRequirements.length === 0;

    if (allRequirementsMet && enrollment.status !== "completed") {
        await executor.query(
            "UPDATE enrollments SET status = 'completed' WHERE id = ?",
            [enrollment.id]
        );
    }

    return {
        enrolled: true,
        enrollmentId: enrollment.id,
        status: allRequirementsMet ? "completed" : enrollment.status,
        totalLessons,
        completedLessons,
        totalExercises,
        passedExercises,
        totalQuizzes,
        passedQuizzes,
        allRequirementsMet,
        missingRequirements
    };
};

module.exports = { evaluateCourseCompletion };
