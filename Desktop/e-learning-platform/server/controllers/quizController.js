
const db = require("../config/db");
const { evaluateCourseCompletion } = require("../utils/courseCompletion");
const { ensureCourseCertificate } = require("../utils/certificateGenerator");

// Helper: Check whether the instructor owns the course.
const checkCourseOwnership = async (courseId, user) => {
    if (user.role === "admin") {
        return true;
    }

    const [courses] = await db.query(
        `SELECT id FROM courses
         WHERE id = ? AND instructor_id = ?`,
        [courseId, user.id]
    );

    return courses.length > 0;
};


// 1. Create a quiz
const createQuiz = async (req, res) => {
    try {
        const {
            courseId,
            title,
            description,
            timeLimitMinutes,
            passingScore
        } = req.body;

        if (!courseId || !title) {
            return res.status(400).json({
                message: "Course ID and quiz title are required."
            });
        }

        const hasPermission = await checkCourseOwnership(
            courseId,
            req.user
        );

        if (!hasPermission) {
            return res.status(403).json({
                message: "You cannot create a quiz for this course."
            });
        }

        const cleanTimeLimit =
            timeLimitMinutes === null || timeLimitMinutes === "" || timeLimitMinutes === undefined
                ? null
                : Number(timeLimitMinutes);

        const [result] = await db.query(
            `INSERT INTO quizzes
             (course_id, title, description,
              time_limit_minutes, passing_score, is_published)
             VALUES (?, ?, ?, ?, ?, FALSE)`,
            [
                courseId,
                title,
                description || null,
                cleanTimeLimit,
                passingScore || 70
            ]
        );

        res.status(201).json({
            message: "Quiz created successfully.",
            quizId: result.insertId
        });

    } catch (error) {
        console.error("Start quiz error:", error);
        res.status(500).json({
            message: "Server error.",
            error: error.message
        });
    }
};


// 2. Add a question to a quiz
const addQuestion = async (req, res) => {
    try {
        const { quizId } = req.params;

        const {
            questionText,
            questionType,
            options,
            correctAnswer,
            explanation,
            points
        } = req.body;

        if (!questionText || !questionType || !correctAnswer) {
            return res.status(400).json({
                message: "Question, question type and correct answer are required."
            });
        }

        const allowedTypes = [
            "multiple_choice",
            "true_false",
            "short_answer"
        ];

        if (!allowedTypes.includes(questionType)) {
            return res.status(400).json({
                message: "Invalid question type."
            });
        }

        if (
            questionType === "multiple_choice" &&
            (!Array.isArray(options) || options.length < 2)
        ) {
            return res.status(400).json({
                message: "Multiple-choice questions need at least two options."
            });
        }

        if (
            questionType === "true_false" &&
            !["true", "false"].includes(
                String(correctAnswer).toLowerCase()
            )
        ) {
            return res.status(400).json({
                message: "True/false answers must be true or false."
            });
        }

        const [quizzes] = await db.query(
            `SELECT course_id FROM quizzes WHERE id = ?`,
            [quizId]
        );

        if (quizzes.length === 0) {
            return res.status(404).json({
                message: "Quiz not found."
            });
        }

        const hasPermission = await checkCourseOwnership(
            quizzes[0].course_id,
            req.user
        );

        if (!hasPermission) {
            return res.status(403).json({
                message: "You cannot add questions to this quiz."
            });
        }

        const [orderResult] = await db.query(
            `SELECT COUNT(*) AS total
             FROM questions
             WHERE quiz_id = ?`,
            [quizId]
        );

        const questionOrder = orderResult[0].total + 1;

        const [result] = await db.query(
            `INSERT INTO questions
             (quiz_id, question_text, question_type,
              options, correct_answer, explanation, points, question_order)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                quizId,
                questionText,
                questionType,
                options ? JSON.stringify(options) : null,
                String(correctAnswer),
                explanation ? String(explanation).trim() : null,
                points || 1,
                questionOrder
            ]
        );

        res.status(201).json({
            message: "Question added successfully.",
            questionId: result.insertId
        });

    } catch (error) {
        console.error("Start quiz error:", error);
        res.status(500).json({
            message: "Server error.",
            error: error.message
        });
    }
};


// 3. Publish or unpublish a quiz
const updateQuizPublication = async (req, res) => {
    try {
        const { quizId } = req.params;
        const { isPublished } = req.body;

        if (typeof isPublished !== "boolean") {
            return res.status(400).json({
                message: "isPublished must be true or false."
            });
        }

        const [quizzes] = await db.query(
            `SELECT course_id FROM quizzes WHERE id = ?`,
            [quizId]
        );

        if (quizzes.length === 0) {
            return res.status(404).json({
                message: "Quiz not found."
            });
        }

        const hasPermission = await checkCourseOwnership(
            quizzes[0].course_id,
            req.user
        );

        if (!hasPermission) {
            return res.status(403).json({
                message: "You cannot update this quiz."
            });
        }

        if (isPublished) {
            const [questions] = await db.query(
                `SELECT id FROM questions WHERE quiz_id = ?`,
                [quizId]
            );

            if (questions.length === 0) {
                return res.status(400).json({
                    message: "Add at least one question before publishing."
                });
            }
        }

        await db.query(
            `UPDATE quizzes
             SET is_published = ?
             WHERE id = ?`,
            [isPublished, quizId]
        );

        res.status(200).json({
            message: isPublished
                ? "Quiz published successfully."
                : "Quiz unpublished successfully."
        });

    } catch (error) {
        console.error("Start quiz error:", error);
        res.status(500).json({
            message: "Server error.",
            error: error.message
        });
    }
};


// Get published quizzes belonging to a course
const getQuizzesByCourse = async (req, res) => {
    try {
        const studentId = req.user.id;
        const courseId = Number(req.params.courseId);

        if (!Number.isInteger(courseId) || courseId <= 0) {
            return res.status(400).json({
                message: "Invalid course ID."
            });
        }

        // Confirm that the student is enrolled.
        const [enrollments] = await db.query(
            `SELECT id
             FROM enrollments
             WHERE student_id = ?
             AND course_id = ?
             AND status IN ('enrolled', 'completed')`,
            [studentId, courseId]
        );

        if (enrollments.length === 0) {
            return res.status(403).json({
                message: "You must enroll in this course first."
            });
        }

        // Retrieve published quizzes with student attempt summary.
        const [quizzes] = await db.query(
            `SELECT
                q.id,
                q.title,
                q.description,
                q.time_limit_minutes,
                q.passing_score,
                (SELECT COUNT(*) FROM questions qu WHERE qu.quiz_id = q.id) AS question_count,
                (SELECT COUNT(*) FROM quiz_attempts qa WHERE qa.quiz_id = q.id AND qa.student_id = ? AND qa.submitted_at IS NOT NULL) AS attempt_count,
                (SELECT MAX(CASE WHEN qa.passed = 1 THEN 1 ELSE 0 END) FROM quiz_attempts qa WHERE qa.quiz_id = q.id AND qa.student_id = ? AND qa.submitted_at IS NOT NULL) AS has_passed,
                (SELECT MAX(CASE WHEN qa.total_points > 0 THEN ROUND((qa.score / qa.total_points) * 100, 1) ELSE 0 END) FROM quiz_attempts qa WHERE qa.quiz_id = q.id AND qa.student_id = ? AND qa.submitted_at IS NOT NULL) AS best_percentage
             FROM quizzes q
             WHERE q.course_id = ?
             AND q.is_published = TRUE
             ORDER BY q.id ASC`,
            [studentId, studentId, studentId, courseId]
        );

        return res.status(200).json({
            quizzes
        });

    } catch (error) {
        console.error("Get course quizzes error:", error);

        return res.status(500).json({
            message: "Unable to retrieve quizzes."
        });
    }
};


// 4. Start a quiz
const startQuiz = async (req, res) => {
    let connection;

    try {
        const quizId = Number(req.params.quizId);
        const studentId = req.user.id;

        if (!Number.isInteger(quizId) || quizId <= 0) {
            return res.status(400).json({
                message: "Invalid quiz ID."
            });
        }

        const [quizzes] = await db.query(
            `SELECT id, course_id, time_limit_minutes
             FROM quizzes
             WHERE id = ? AND is_published = TRUE`,
            [quizId]
        );

        if (quizzes.length === 0) {
            return res.status(404).json({
                message: "Quiz not found or not published."
            });
        }

        const quiz = quizzes[0];

        connection = await db.getConnection();
        await connection.beginTransaction();

        // Serialize concurrent start requests for the same student and enrollment.
        const [enrollments] = await connection.query(
            `SELECT id
             FROM enrollments
             WHERE student_id = ?
             AND course_id = ?
             AND status IN ('enrolled', 'completed')
             FOR UPDATE`,
            [studentId, quiz.course_id]
        );

        if (enrollments.length === 0) {
            await connection.rollback();
            return res.status(403).json({
                message: "You must enroll in this course first."
            });
        }

        // Reuse an active unfinished attempt if one exists.
        const [existingAttempts] = await connection.query(
            `SELECT id, started_at,
                    TIMESTAMPDIFF(SECOND, started_at, NOW()) AS seconds_elapsed
             FROM quiz_attempts
             WHERE quiz_id = ?
             AND student_id = ?
             AND submitted_at IS NULL
             ORDER BY started_at DESC
             LIMIT 1
             FOR UPDATE`,
            [quizId, studentId]
        );

        if (existingAttempts.length > 0) {
            const attempt = existingAttempts[0];
            const limitMinutes = quiz.time_limit_minutes;

            if (limitMinutes && Number(limitMinutes) > 0) {
                const timeLimitSeconds = Number(limitMinutes) * 60;

                if (Number(attempt.seconds_elapsed) >= timeLimitSeconds) {
                    await connection.query(
                        `UPDATE quiz_attempts
                         SET submitted_at = NOW()
                         WHERE id = ? AND submitted_at IS NULL`,
                        [attempt.id]
                    );
                    await connection.commit();

                    return res.status(400).json({
                        message: "Your quiz time has expired."
                    });
                }
            }

            await connection.commit();
            return res.status(200).json({
                message: "You already have an active quiz attempt.",
                attemptId: attempt.id,
                startedAt: attempt.started_at,
                timeLimitMinutes: limitMinutes
            });
        }

        const [result] = await connection.query(
            `INSERT INTO quiz_attempts
             (quiz_id, student_id, started_at)
             VALUES (?, ?, NOW())`,
            [quizId, studentId]
        );

        const attemptId = Number(result.insertId);
        if (!Number.isInteger(attemptId) || attemptId <= 0) {
            throw new Error("Failed to generate quiz attempt ID.");
        }

        const [createdAttempt] = await connection.query(
            `SELECT started_at FROM quiz_attempts WHERE id = ?`,
            [attemptId]
        );

        await connection.commit();

        return res.status(201).json({
            message: "Quiz started successfully.",
            attemptId,
            startedAt: createdAttempt[0]?.started_at || new Date().toISOString(),
            timeLimitMinutes: quiz.time_limit_minutes
        });

    } catch (error) {
        if (connection) {
            try {
                await connection.rollback();
            } catch (rollbackErr) {
                console.error("Start quiz rollback error:", rollbackErr);
            }
        }

        if (error.code === "ER_NO_DEFAULT_FOR_FIELD") {
            console.error(
                "Start quiz schema error: quiz_attempts.id is missing AUTO_INCREMENT in the database.",
                error.message
            );
        } else {
            console.error("Start quiz error:", error);
        }

        return res.status(500).json({
            message: "Server error.",
            error: error.message
        });
    } finally {
        if (connection) {
            connection.release();
        }
    }
};


// 5. Get a quiz and its questions
const getQuiz = async (req, res) => {
    try {
        const quizId = Number(req.params.quizId);
        const studentId = req.user.id;

        if (!Number.isInteger(quizId) || quizId <= 0) {
            return res.status(400).json({
                message: "Invalid quiz ID."
            });
        }

        const [quizzes] = await db.query(
            `SELECT id, course_id, title, description,
                    time_limit_minutes, passing_score
             FROM quizzes
             WHERE id = ? AND is_published = TRUE`,
            [quizId]
        );

        if (quizzes.length === 0) {
            return res.status(404).json({
                message: "Quiz not found or not published."
            });
        }

        const [enrollments] = await db.query(
            `SELECT id FROM enrollments
             WHERE student_id = ?
             AND course_id = ?
             AND status IN ('enrolled', 'completed')`,
            [studentId, quizzes[0].course_id]
        );

        if (enrollments.length === 0) {
            return res.status(403).json({
                message: "You must enroll in this course first."
            });
        }

        const [questions] = await db.query(
            `SELECT id, question_text, question_type,
                    options, points, question_order
             FROM questions
             WHERE quiz_id = ?
             ORDER BY question_order ASC`,
            [quizId]
        );

        res.status(200).json({
            quiz: quizzes[0],
            questions
        });

    } catch (error) {
        console.error("Get quiz error:", error);
        res.status(500).json({
            message: "Server error.",
            error: error.message
        });
    }
};


// 6. Submit and grade a quiz
const submitQuiz = async (req, res) => {
    let connection;

    try {
        const quizId = Number(req.params.quizId);
        const attemptId = Number(req.body?.attemptId);
        const answers = req.body?.answers;
        const studentId = req.user.id;

        if (!Number.isInteger(quizId) || quizId <= 0) {
            return res.status(400).json({
                message: "Invalid quiz ID."
            });
        }

        if (!Number.isInteger(attemptId) || attemptId <= 0 || !Array.isArray(answers)) {
            return res.status(400).json({
                message: "Attempt ID and answers are required."
            });
        }

        connection = await db.getConnection();
        await connection.beginTransaction();

        // Lock the attempt so it cannot be submitted twice concurrently.
        const [attempts] = await connection.query(
            `SELECT id, started_at, submitted_at
             FROM quiz_attempts
             WHERE id = ?
             AND quiz_id = ?
             AND student_id = ?
             FOR UPDATE`,
            [attemptId, quizId, studentId]
        );

        if (attempts.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                message: "Quiz attempt not found."
            });
        }

        const attempt = attempts[0];

        if (attempt.submitted_at !== null) {
            await connection.rollback();

            return res.status(400).json({
                message: "This quiz attempt has already been submitted."
            });
        }

        const [existingAttemptAnswers] = await connection.query(
            `SELECT id FROM quiz_answers WHERE attempt_id = ? LIMIT 1`,
            [attemptId]
        );

        if (existingAttemptAnswers.length > 0) {
            await connection.rollback();

            return res.status(400).json({
                message: "Answers have already been recorded for this quiz attempt."
            });
        }

        // Get quiz time limit and passing score.
        const [quizzes] = await connection.query(
            `SELECT course_id, time_limit_minutes, passing_score
             FROM quizzes
             WHERE id = ? AND is_published = TRUE`,
            [quizId]
        );

        if (quizzes.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                message: "Quiz not found or not published."
            });
        }

        // Check elapsed time using database time when a time limit is configured.
        const limitMinutes = quizzes[0].time_limit_minutes;
        if (limitMinutes && Number(limitMinutes) > 0) {
            const [timeResult] = await connection.query(
                `SELECT TIMESTAMPDIFF(
                    SECOND, started_at, NOW()
                 ) AS seconds_elapsed
                 FROM quiz_attempts
                 WHERE id = ?`,
                [attemptId]
            );

            const timeLimitSeconds = Number(limitMinutes) * 60;

            if (timeResult[0].seconds_elapsed >= timeLimitSeconds) {
                await connection.query(
                    `UPDATE quiz_attempts
                     SET submitted_at = NOW()
                     WHERE id = ?`,
                    [attemptId]
                );

                await connection.commit();

                return res.status(400).json({
                    message: "Your quiz time has expired. Your answers were not graded."
                });
            }
        }

        // Retrieve correct answers privately (never exposed before submission).
        const [questions] = await connection.query(
            `SELECT id, question_text, question_type, correct_answer, explanation, points
             FROM questions
             WHERE quiz_id = ?
             ORDER BY question_order ASC`,
            [quizId]
        );

        if (questions.length === 0) {
            await connection.rollback();

            return res.status(400).json({
                message: "This quiz has no questions."
            });
        }

        // Prevent duplicate or unrelated question IDs.
        const submittedIds = answers.map(
            (answer) => Number(answer.questionId)
        );

        if (
            submittedIds.some((id) => !Number.isInteger(id)) ||
            new Set(submittedIds).size !== submittedIds.length ||
            submittedIds.some(
                (id) => !questions.some((question) => question.id === id)
            )
        ) {
            await connection.rollback();

            return res.status(400).json({
                message: "Invalid or duplicate question answers."
            });
        }

        let score = 0;
        let totalPoints = 0;
        const answerRecords = [];
        const breakdown = [];

        for (const question of questions) {
            const submittedAnswer = answers.find(
                (answer) =>
                    Number(answer.questionId) === question.id
            );

            const answerText = submittedAnswer
                ? String(submittedAnswer.answer ?? "").trim()
                : "";

            const correctAnswer =
                String(question.correct_answer).trim();

            const isCorrect =
                answerText.toLowerCase() ===
                correctAnswer.toLowerCase();

            const questionPoints = Number(question.points) || 0;
            const pointsAwarded = isCorrect ? questionPoints : 0;

            score += pointsAwarded;
            totalPoints += questionPoints;

            answerRecords.push([
                attemptId,
                question.id,
                answerText,
                isCorrect ? 1 : 0,
                pointsAwarded
            ]);

            breakdown.push({
                questionId: question.id,
                questionText: question.question_text,
                submittedAnswer: answerText,
                correctAnswer,
                explanation: question.explanation || null,
                isCorrect,
                pointsAwarded,
                maxPoints: questionPoints
            });
        }

        const percentage = totalPoints > 0
            ? (score / totalPoints) * 100
            : 0;

        const passed =
            percentage >= Number(quizzes[0].passing_score);

        // Save all answers.
        for (const answer of answerRecords) {
            await connection.query(
                `INSERT INTO quiz_answers
                 (attempt_id, question_id, answer_text,
                  is_correct, points_awarded)
                 VALUES (?, ?, ?, ?, ?)`,
                answer
            );
        }

        // Complete the attempt.
        await connection.query(
            `UPDATE quiz_attempts
             SET score = ?,
                 total_points = ?,
                 passed = ?,
                 submitted_at = NOW()
             WHERE id = ?`,
            [score, totalPoints, passed ? 1 : 0, attemptId]
        );

        await connection.commit();

        let courseCompleted = false;
        let issuedCert = null;
        if (passed && quizzes[0].course_id) {
            try {
                const completion = await evaluateCourseCompletion(studentId, quizzes[0].course_id);
                courseCompleted = completion.allRequirementsMet;
                if (courseCompleted) {
                    const certResult = await ensureCourseCertificate(studentId, quizzes[0].course_id);
                    issuedCert = certResult.certificate;
                }
            } catch (certErr) {
                console.error("Post-quiz certificate issuance warning:", certErr);
            }
        }

        res.status(200).json({
            message: "Quiz submitted successfully.",
            attemptId,
            score,
            totalPoints,
            percentage: Number(percentage.toFixed(2)),
            passed,
            courseCompleted,
            certificate: issuedCert,
            breakdown
        });

    } catch (error) {
        if (connection) {
            try {
                await connection.rollback();
            } catch (rollbackErr) {
                console.error("Submit quiz rollback error:", rollbackErr);
            }
        }

        console.error("Submit quiz error:", error);
        res.status(500).json({
            message: "Server error.",
            error: error.message
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
};


// 7. Get student's quiz history
const getQuizHistory = async (req, res) => {
    try {
        const studentId = req.user.id;

        const [attempts] = await db.query(
            `SELECT
                qa.id AS attempt_id,
                qa.quiz_id,
                q.title AS quiz_title,
                q.passing_score,
                c.id AS course_id,
                c.title AS course_title,
                qa.score,
                qa.total_points,
                CASE WHEN qa.total_points > 0 THEN ROUND((qa.score / qa.total_points) * 100, 2) ELSE 0 END AS percentage,
                qa.passed,
                qa.started_at,
                qa.submitted_at
             FROM quiz_attempts qa
             JOIN quizzes q ON qa.quiz_id = q.id
             JOIN courses c ON q.course_id = c.id
             WHERE qa.student_id = ?
             ORDER BY qa.started_at DESC`,
            [studentId]
        );

        res.status(200).json({
            attempts
        });

    } catch (error) {
        console.error("Get quiz history error:", error);
        res.status(500).json({
            message: "Server error.",
            error: error.message
        });
    }
};

// 8. Instructor/admin: list all quizzes for instructor's courses
const getInstructorQuizzes = async (req, res) => {
    try {
        const isAdmin = req.user.role === "admin";
        const [quizzes] = await db.query(
            `SELECT
                q.*,
                c.title AS course_title,
                (SELECT COUNT(*) FROM questions qu WHERE qu.quiz_id = q.id) AS question_count,
                (SELECT COUNT(*) FROM quiz_attempts qa WHERE qa.quiz_id = q.id AND qa.submitted_at IS NOT NULL) AS attempt_count,
                (SELECT COUNT(*) FROM quiz_attempts qa WHERE qa.quiz_id = q.id AND qa.submitted_at IS NOT NULL AND qa.passed = 1) AS passed_count
             FROM quizzes q
             JOIN courses c ON q.course_id = c.id
             ${isAdmin ? "" : "WHERE c.instructor_id = ?"}
             ORDER BY q.created_at DESC`,
            isAdmin ? [] : [req.user.id]
        );

        res.status(200).json({ quizzes });
    } catch (error) {
        console.error("Get instructor quizzes error:", error);
        res.status(500).json({ message: "Unable to retrieve quizzes." });
    }
};

// 9. Instructor/admin: get full quiz with questions & attempts for management
const manageQuizDetails = async (req, res) => {
    try {
        const { quizId } = req.params;
        const [quizzes] = await db.query(
            `SELECT q.*, c.title AS course_title, c.instructor_id
             FROM quizzes q
             JOIN courses c ON q.course_id = c.id
             WHERE q.id = ?`,
            [quizId]
        );

        if (quizzes.length === 0) {
            return res.status(404).json({ message: "Quiz not found." });
        }

        if (req.user.role !== "admin" && Number(quizzes[0].instructor_id) !== Number(req.user.id)) {
            return res.status(403).json({ message: "Access denied." });
        }

        const [questions] = await db.query(
            `SELECT * FROM questions WHERE quiz_id = ? ORDER BY question_order ASC`,
            [quizId]
        );

        const [attempts] = await db.query(
            `SELECT
                qa.id AS attempt_id,
                qa.student_id,
                qa.score,
                qa.total_points,
                qa.passed,
                qa.started_at,
                qa.submitted_at,
                u.name AS student_name,
                u.email AS student_email
             FROM quiz_attempts qa
             JOIN users u ON qa.student_id = u.id
             WHERE qa.quiz_id = ?
             ORDER BY qa.started_at DESC`,
            [quizId]
        );

        res.status(200).json({
            quiz: quizzes[0],
            questions,
            attempts
        });
    } catch (error) {
        console.error("Manage quiz details error:", error);
        res.status(500).json({ message: "Unable to load quiz details." });
    }
};

// 10. Instructor/admin: update quiz
const updateQuiz = async (req, res) => {
    try {
        const { quizId } = req.params;
        const { title, description, timeLimitMinutes, passingScore } = req.body;

        const [quizzes] = await db.query(
            "SELECT * FROM quizzes WHERE id = ?",
            [quizId]
        );
        if (quizzes.length === 0) {
            return res.status(404).json({ message: "Quiz not found." });
        }

        const hasPermission = await checkCourseOwnership(quizzes[0].course_id, req.user);
        if (!hasPermission) {
            return res.status(403).json({ message: "Access denied." });
        }

        const cleanTitle = title !== undefined ? String(title).trim() : quizzes[0].title;
        if (!cleanTitle) {
            return res.status(400).json({ message: "Quiz title cannot be empty." });
        }

        const cleanTime = timeLimitMinutes === undefined
            ? quizzes[0].time_limit_minutes
            : (timeLimitMinutes === null || timeLimitMinutes === "" ? null : Number(timeLimitMinutes));

        await db.query(
            `UPDATE quizzes
             SET title = ?, description = ?, time_limit_minutes = ?, passing_score = ?
             WHERE id = ?`,
            [
                cleanTitle,
                description !== undefined ? (description || null) : quizzes[0].description,
                cleanTime,
                passingScore !== undefined ? Number(passingScore) : quizzes[0].passing_score,
                quizId
            ]
        );

        res.status(200).json({ message: "Quiz updated successfully." });
    } catch (error) {
        console.error("Update quiz error:", error);
        res.status(500).json({ message: "Unable to update quiz." });
    }
};

// 11. Instructor/admin: delete quiz
const deleteQuiz = async (req, res) => {
    try {
        const { quizId } = req.params;
        const [quizzes] = await db.query("SELECT course_id FROM quizzes WHERE id = ?", [quizId]);
        if (quizzes.length === 0) {
            return res.status(404).json({ message: "Quiz not found." });
        }

        const hasPermission = await checkCourseOwnership(quizzes[0].course_id, req.user);
        if (!hasPermission) {
            return res.status(403).json({ message: "Access denied." });
        }

        await db.query("DELETE FROM quizzes WHERE id = ?", [quizId]);
        res.status(200).json({ message: "Quiz deleted successfully." });
    } catch (error) {
        console.error("Delete quiz error:", error);
        res.status(500).json({ message: "Unable to delete quiz." });
    }
};

// 12. Instructor/admin: update question
const updateQuestion = async (req, res) => {
    try {
        const { questionId } = req.params;
        const { questionText, questionType, options, correctAnswer, explanation, points } = req.body;

        const [rows] = await db.query(
            `SELECT qu.*, q.course_id
             FROM questions qu
             JOIN quizzes q ON qu.quiz_id = q.id
             WHERE qu.id = ?`,
            [questionId]
        );
        if (rows.length === 0) {
            return res.status(404).json({ message: "Question not found." });
        }

        const hasPermission = await checkCourseOwnership(rows[0].course_id, req.user);
        if (!hasPermission) {
            return res.status(403).json({ message: "Access denied." });
        }

        const existing = rows[0];
        const nextType = questionType || existing.question_type;
        const nextText = questionText !== undefined ? String(questionText).trim() : existing.question_text;
        const nextCorrect = correctAnswer !== undefined ? String(correctAnswer).trim() : existing.correct_answer;

        if (!nextText || !nextCorrect) {
            return res.status(400).json({ message: "Question text and correct answer are required." });
        }

        await db.query(
            `UPDATE questions
             SET question_text = ?, question_type = ?, options = ?, correct_answer = ?, explanation = ?, points = ?
             WHERE id = ?`,
            [
                nextText,
                nextType,
                options !== undefined ? (options ? JSON.stringify(options) : null) : existing.options,
                nextCorrect,
                explanation !== undefined ? (explanation ? String(explanation).trim() : null) : existing.explanation,
                points !== undefined ? Number(points) : existing.points,
                questionId
            ]
        );

        res.status(200).json({ message: "Question updated successfully." });
    } catch (error) {
        console.error("Update question error:", error);
        res.status(500).json({ message: "Unable to update question." });
    }
};

// 13. Instructor/admin: delete question
const deleteQuestion = async (req, res) => {
    try {
        const { questionId } = req.params;
        const [rows] = await db.query(
            `SELECT qu.id, q.course_id
             FROM questions qu
             JOIN quizzes q ON qu.quiz_id = q.id
             WHERE qu.id = ?`,
            [questionId]
        );
        if (rows.length === 0) {
            return res.status(404).json({ message: "Question not found." });
        }

        const hasPermission = await checkCourseOwnership(rows[0].course_id, req.user);
        if (!hasPermission) {
            return res.status(403).json({ message: "Access denied." });
        }

        await db.query("DELETE FROM questions WHERE id = ?", [questionId]);
        res.status(200).json({ message: "Question deleted successfully." });
    } catch (error) {
        console.error("Delete question error:", error);
        res.status(500).json({ message: "Unable to delete question." });
    }
};

module.exports = {
    createQuiz,
    addQuestion,
    updateQuizPublication,
    getQuizzesByCourse,
    startQuiz,
    getQuiz,
    submitQuiz,
    getQuizHistory,
    getInstructorQuizzes,
    manageQuizDetails,
    updateQuiz,
    deleteQuiz,
    updateQuestion,
    deleteQuestion
};
