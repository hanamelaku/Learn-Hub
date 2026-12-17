const db = require("../config/db");
const { evaluateCourseCompletion } = require("../utils/courseCompletion");
const { ensureCourseCertificate } = require("../utils/certificateGenerator");

// Convert test cases into a JavaScript array
const getTestCases = (value) => {
    if (!value) return [];
    if (Array.isArray(value)) return value;
    try {
        return JSON.parse(value);
    } catch {
        return [];
    }
};

// Evaluate submitted code using live sandbox execution snapshot (when supplied) + structural validation
const evaluateCode = (submittedCode, testCases, executionSnapshot = null) => {
    const results = [];
    const cleanCode = submittedCode.replace(/<!--[\s\S]*?-->/g, "");
    const hasSandboxSnapshot = Boolean(executionSnapshot && executionSnapshot.executed);
    const runtimeErrors = Array.isArray(executionSnapshot?.runtimeErrors)
        ? executionSnapshot.runtimeErrors.filter(Boolean)
        : [];

    if (runtimeErrors.length > 0) {
        results.push({
            type: "sandbox_runtime",
            expected: "No JavaScript syntax or runtime errors",
            passed: false,
            validationType: "runtime",
            evaluationMethod: "Sandboxed Browser Execution",
            message: `JavaScript execution error: ${runtimeErrors[0]}`
        });
    }

    const renderedTags = new Set(
        Array.isArray(executionSnapshot?.renderedTags)
            ? executionSnapshot.renderedTags.map((t) => String(t).toLowerCase())
            : []
    );
    const renderedText = typeof executionSnapshot?.renderedText === "string"
        ? executionSnapshot.renderedText.replace(/\s+/g, " ").toLowerCase()
        : null;
    const renderedAttrs = Array.isArray(executionSnapshot?.renderedAttributes)
        ? executionSnapshot.renderedAttributes.map((a) => String(a).toLowerCase())
        : null;
    const parsedCss = Array.isArray(executionSnapshot?.parsedCssRules)
        ? executionSnapshot.parsedCssRules.join(" ").replace(/\s+/g, "").toLowerCase()
        : null;

    for (const test of testCases) {
        const expected = String(
            test.expected ?? test.value ?? test.tag ?? ""
        ).trim();

        let passed = false;
        let message = "";
        let validationType = "static";
        let evaluationMethod = "Static Source Validation";

        if (test.type === "html_element") {
            const tag = expected.replace(/[<>]/g, "").trim().toLowerCase();
            if (hasSandboxSnapshot) {
                passed = renderedTags.has(tag);
                validationType = "runtime";
                evaluationMethod = "Sandboxed Browser DOM Inspection";
                message = passed
                    ? `Rendered DOM contains <${tag}> element.`
                    : `Rendered output does not contain <${tag}> element.`;
            } else {
                const escaped = tag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
                const regex = new RegExp(`<${escaped}(\\s|>|/)`, "i");
                passed = regex.test(cleanCode);
                evaluationMethod = "Static HTML Tag Validation";
                message = passed
                    ? `Found required <${tag}> HTML element.`
                    : `Missing required <${tag}> HTML element.`;
            }
        } else if (test.type === "html_text") {
            if (hasSandboxSnapshot && renderedText !== null) {
                passed = renderedText.includes(expected.toLowerCase());
                validationType = "runtime";
                evaluationMethod = "Sandboxed Browser Rendered Text Inspection";
                message = passed
                    ? `Rendered output displays "${expected}".`
                    : `Expected rendered text "${expected}" was not found in the output.`;
            } else {
                const text = cleanCode
                    .replace(/<style[\s\S]*?<\/style>/gi, " ")
                    .replace(/<script[\s\S]*?<\/script>/gi, " ")
                    .replace(/<[^>]*>/g, " ")
                    .replace(/\s+/g, " ")
                    .toLowerCase();
                passed = text.includes(expected.toLowerCase());
                evaluationMethod = "Static HTML Text Validation";
                message = passed
                    ? `Text "${expected}" is displayed in the page content.`
                    : `Expected text "${expected}" was not found in the page content.`;
            }
        } else if (test.type === "html_attribute") {
            if (hasSandboxSnapshot && renderedAttrs !== null) {
                const target = expected.toLowerCase();
                passed =
                    renderedAttrs.some((attr) => attr.includes(target)) ||
                    cleanCode.toLowerCase().includes(target);
                validationType = "runtime";
                evaluationMethod = "Sandboxed Browser Attribute Inspection";
                message = passed
                    ? `Rendered DOM includes required attribute "${expected}".`
                    : `Expected HTML attribute "${expected}" was not found on rendered elements.`;
            } else {
                passed = cleanCode.toLowerCase().includes(expected.toLowerCase());
                evaluationMethod = "Static HTML Attribute Validation";
                message = passed
                    ? `Found expected HTML attribute "${expected}".`
                    : `Expected HTML attribute "${expected}" was not found.`;
            }
        } else if (test.type === "css_contains") {
            const normalizedExpected = expected.replace(/\s+/g, "").toLowerCase();
            if (hasSandboxSnapshot && parsedCss !== null) {
                passed = parsedCss.includes(normalizedExpected);
                validationType = "runtime";
                evaluationMethod = "Sandboxed Browser CSSOM Rule Inspection";
                message = passed
                    ? `Active stylesheet contains "${expected}".`
                    : `Expected active CSS rule or property "${expected}" was not parsed.`;
            } else {
                const css = cleanCode.replace(/\s+/g, "").toLowerCase();
                passed = css.includes(normalizedExpected);
                evaluationMethod = "Static CSS Validation";
                message = passed
                    ? `CSS includes "${expected}".`
                    : `Expected CSS rule or property "${expected}" was not found.`;
            }
        } else if (test.type === "js_contains") {
            const normalizedJs = cleanCode.replace(/\s+/g, " ");
            const matchedSource =
                cleanCode.includes(expected) ||
                normalizedJs.includes(expected.replace(/\s+/g, " "));
            passed = matchedSource && runtimeErrors.length === 0;
            validationType = "static";
            evaluationMethod = hasSandboxSnapshot
                ? "Sandbox Execution (0 errors) + Static Source Check"
                : "Static Source Pattern Check (no server runtime)";
            message = passed
                ? `Source includes expected pattern "${expected}"${hasSandboxSnapshot ? " with zero runtime errors" : ""}.`
                : runtimeErrors.length > 0
                ? `JavaScript runtime error prevented verification of "${expected}".`
                : `Expected source expression "${expected}" was not found.`;
        } else if (test.type === "regex_match") {
            try {
                const regex = new RegExp(expected, "i");
                passed = regex.test(cleanCode) && runtimeErrors.length === 0;
                validationType = "static";
                evaluationMethod = hasSandboxSnapshot
                    ? "Sandbox Execution (0 errors) + Static Pattern Check"
                    : "Static Source Pattern Check (no server runtime)";
                message = passed
                    ? `Code matches expected pattern.`
                    : runtimeErrors.length > 0
                    ? `Execution error blocked pattern check.`
                    : `Code does not match required pattern (${expected}).`;
            } catch {
                passed = false;
                message = "Invalid test pattern configured.";
            }
        } else {
            passed = cleanCode.toLowerCase().includes(expected.toLowerCase());
            evaluationMethod = "Static Source Check";
            message = passed
                ? `Matched "${expected}".`
                : `Expected "${expected}" was not found.`;
        }

        results.push({
            type: test.type,
            expected,
            passed,
            validationType,
            evaluationMethod,
            message
        });
    }

    const passedCount = results.filter((result) => result.passed).length;
    const runtimeChecksCount = results.filter((r) => r.validationType === "runtime").length;
    const staticChecksCount = results.filter((r) => r.validationType === "static").length;

    return {
        results,
        passedCount,
        totalTests: results.length,
        runtimeChecksCount,
        staticChecksCount,
        sandboxExecuted: hasSandboxSnapshot,
        runtimeErrors,
        isCorrect: results.length > 0 && passedCount === results.length && runtimeErrors.length === 0
    };
};

// Create an exercise
const createExercise = async (req, res) => {
    try {
        const {
            lessonId,
            title,
            instructions,
            starterCode,
            expectedOutput,
            difficulty,
            marks,
            hints,
            testCases
        } = req.body;

        if (!lessonId || !title || !instructions) {
            return res.status(400).json({
                message: "Lesson ID, title and instructions are required."
            });
        }

        if (!Array.isArray(testCases) || testCases.length === 0) {
            return res.status(400).json({
                message: "At least one test case is required."
            });
        }

        const cleanDifficulty = difficulty || "easy";
        if (!["easy", "medium", "hard"].includes(cleanDifficulty)) {
            return res.status(400).json({
                message: "Invalid exercise difficulty."
            });
        }

        const [lessons] = await db.query(
            `SELECT c.instructor_id
             FROM lessons l
             JOIN modules m ON l.module_id = m.id
             JOIN courses c ON m.course_id = c.id
             WHERE l.id = ?`,
            [lessonId]
        );

        if (lessons.length === 0) {
            return res.status(404).json({ message: "Lesson not found." });
        }

        if (
            req.user.role !== "admin" &&
            Number(lessons[0].instructor_id) !== Number(req.user.id)
        ) {
            return res.status(403).json({
                message: "You cannot create exercises for this course."
            });
        }

        const [result] = await db.query(
            `INSERT INTO exercises
            (lesson_id, title, instructions, starter_code,
             expected_output, difficulty, marks, hints, test_cases)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                lessonId,
                title.trim(),
                instructions,
                starterCode || null,
                expectedOutput || null,
                cleanDifficulty,
                Number(marks) > 0 ? Number(marks) : 10,
                hints ? String(hints).trim() : null,
                JSON.stringify(testCases)
            ]
        );

        res.status(201).json({
            message: "Exercise created successfully.",
            exerciseId: result.insertId
        });
    } catch (error) {
        console.error("Create exercise error:", error);
        res.status(500).json({ message: "Failed to create exercise." });
    }
};

// Get exercises belonging to a lesson
const getExercisesByLesson = async (req, res) => {
    try {
        const { lessonId } = req.params;
        const userId = req.user.id;
        const isInstructorOrAdmin = ["instructor", "admin"].includes(req.user.role);

        const [exercises] = await db.query(
            `SELECT id, lesson_id, title, instructions,
                    starter_code, expected_output, hints,
                    difficulty, marks, ${isInstructorOrAdmin ? "test_cases," : ""} created_at
             FROM exercises
             WHERE lesson_id = ?
             ORDER BY id ASC`,
            [lessonId]
        );

        if (req.user.role === "student" && exercises.length > 0) {
            const exerciseIds = exercises.map((ex) => ex.id);
            const [subs] = await db.query(
                `SELECT exercise_id, submitted_code, is_correct, feedback, submitted_at
                 FROM exercise_submissions
                 WHERE student_id = ? AND exercise_id IN (?)
                 ORDER BY submitted_at DESC`,
                [userId, exerciseIds]
            );

            const enriched = exercises.map((ex) => {
                const exSubs = subs.filter((s) => s.exercise_id === ex.id);
                return {
                    ...ex,
                    isCompleted: exSubs.some((s) => Boolean(s.is_correct)),
                    submissionCount: exSubs.length,
                    lastSubmission: exSubs[0] || null
                };
            });

            return res.json({
                message: "Exercises retrieved successfully.",
                exercises: enriched
            });
        }

        res.json({
            message: "Exercises retrieved successfully.",
            exercises
        });
    } catch (error) {
        console.error("Get exercises error:", error);
        res.status(500).json({ message: "Failed to retrieve exercises." });
    }
};

// Submit an exercise
const submitExercise = async (req, res) => {
    try {
        const { id } = req.params;
        const { submittedCode, executionSnapshot } = req.body;
        const studentId = req.user.id;

        if (!submittedCode || !submittedCode.trim()) {
            return res.status(400).json({
                message: "Submitted code is required."
            });
        }

        const [exercises] = await db.query(
            `SELECT e.id, e.test_cases, m.course_id
             FROM exercises e
             JOIN lessons l ON e.lesson_id = l.id
             JOIN modules m ON l.module_id = m.id
             WHERE e.id = ?`,
            [id]
        );

        if (exercises.length === 0) {
            return res.status(404).json({ message: "Exercise not found." });
        }

        const [enrollments] = await db.query(
            `SELECT id
             FROM enrollments
             WHERE student_id = ? AND course_id = ?`,
            [studentId, exercises[0].course_id]
        );

        if (enrollments.length === 0) {
            return res.status(403).json({
                message: "You must enroll in this course first."
            });
        }

        const testCases = getTestCases(exercises[0].test_cases);
        if (testCases.length === 0) {
            return res.status(400).json({
                message: "This exercise has no valid test cases."
            });
        }

        const evaluation = evaluateCode(submittedCode, testCases, executionSnapshot);
        const failedMessages = evaluation.results
            .filter((r) => !r.passed)
            .map((r) => r.message);

        const modeNote =
            evaluation.runtimeChecksCount > 0 && evaluation.staticChecksCount > 0
                ? "Verified via browser sandbox execution + static source checks."
                : evaluation.runtimeChecksCount > 0
                ? "Verified via sandboxed browser DOM & runtime execution."
                : "Verified via static source pattern check (no server-side Python/SQL runtime configured).";

        const feedback = evaluation.isCorrect
            ? `Excellent! All ${evaluation.totalTests} checks passed. (${modeNote})`
            : `${evaluation.passedCount} out of ${evaluation.totalTests} checks passed. ${failedMessages.join(" ")}`;

        const [result] = await db.query(
            `INSERT INTO exercise_submissions
            (exercise_id, student_id, submitted_code, is_correct, feedback)
            VALUES (?, ?, ?, ?, ?)`,
            [id, studentId, submittedCode, evaluation.isCorrect, feedback]
        );

        let completion = { allRequirementsMet: false };
        let issuedCert = null;
        try {
            completion = await evaluateCourseCompletion(
                studentId,
                exercises[0].course_id
            );

            if (completion.allRequirementsMet) {
                const certResult = await ensureCourseCertificate(studentId, exercises[0].course_id);
                issuedCert = certResult.certificate;
            }
        } catch (certErr) {
            console.error("Post-exercise certificate issuance warning:", certErr);
        }

        res.status(201).json({
            message: "Exercise submitted successfully.",
            submissionId: result.insertId,
            isCorrect: evaluation.isCorrect,
            feedback,
            results: evaluation.results,
            passedCount: evaluation.passedCount,
            totalTests: evaluation.totalTests,
            runtimeChecksCount: evaluation.runtimeChecksCount,
            staticChecksCount: evaluation.staticChecksCount,
            sandboxExecuted: evaluation.sandboxExecuted,
            runtimeErrors: evaluation.runtimeErrors,
            courseCompleted: completion.allRequirementsMet,
            certificate: issuedCert
        });
    } catch (error) {
        console.error("Submit exercise error:", error);
        res.status(500).json({ message: "Failed to submit exercise." });
    }
};

// Get student's own submissions for one exercise
const getMyExerciseSubmissions = async (req, res) => {
    try {
        const studentId = req.user.id;
        const exerciseId = Number(req.params.id);

        const [submissions] = await db.query(
            `SELECT id, exercise_id, submitted_code, is_correct, feedback, submitted_at
             FROM exercise_submissions
             WHERE exercise_id = ? AND student_id = ?
             ORDER BY submitted_at DESC`,
            [exerciseId, studentId]
        );

        res.status(200).json({ submissions });
    } catch (error) {
        console.error("Get my exercise submissions error:", error);
        res.status(500).json({ message: "Failed to retrieve submissions." });
    }
};

// Get all submissions for the logged-in student
const getAllMySubmissions = async (req, res) => {
    try {
        const studentId = req.user.id;
        const [submissions] = await db.query(
            `SELECT
                es.id,
                es.exercise_id,
                es.is_correct,
                es.feedback,
                es.submitted_at,
                ex.title AS exercise_title,
                ex.difficulty,
                l.id AS lesson_id,
                l.title AS lesson_title,
                c.id AS course_id,
                c.title AS course_title
             FROM exercise_submissions es
             JOIN exercises ex ON es.exercise_id = ex.id
             JOIN lessons l ON ex.lesson_id = l.id
             JOIN modules m ON l.module_id = m.id
             JOIN courses c ON m.course_id = c.id
             WHERE es.student_id = ?
             ORDER BY es.submitted_at DESC`,
            [studentId]
        );

        res.status(200).json({ submissions });
    } catch (error) {
        console.error("Get all my submissions error:", error);
        res.status(500).json({ message: "Failed to retrieve submission history." });
    }
};

// Instructor/admin: list all exercises for instructor's courses
const getInstructorExercises = async (req, res) => {
    try {
        const isAdmin = req.user.role === "admin";
        const [exercises] = await db.query(
            `SELECT
                ex.*,
                l.title AS lesson_title,
                m.title AS module_title,
                c.id AS course_id,
                c.title AS course_title,
                (SELECT COUNT(*) FROM exercise_submissions es WHERE es.exercise_id = ex.id) AS submission_count,
                (SELECT COUNT(*) FROM exercise_submissions es WHERE es.exercise_id = ex.id AND es.is_correct = 1) AS passed_count
             FROM exercises ex
             JOIN lessons l ON ex.lesson_id = l.id
             JOIN modules m ON l.module_id = m.id
             JOIN courses c ON m.course_id = c.id
             ${isAdmin ? "" : "WHERE c.instructor_id = ?"}
             ORDER BY ex.created_at DESC`,
            isAdmin ? [] : [req.user.id]
        );

        res.status(200).json({ exercises });
    } catch (error) {
        console.error("Get instructor exercises error:", error);
        res.status(500).json({ message: "Failed to retrieve exercises." });
    }
};

// Instructor/admin: update an exercise
const updateExercise = async (req, res) => {
    try {
        const exerciseId = Number(req.params.id);
        const { title, instructions, starterCode, expectedOutput, difficulty, marks, hints, testCases } = req.body;

        const [rows] = await db.query(
            `SELECT ex.*, c.instructor_id
             FROM exercises ex
             JOIN lessons l ON ex.lesson_id = l.id
             JOIN modules m ON l.module_id = m.id
             JOIN courses c ON m.course_id = c.id
             WHERE ex.id = ?`,
            [exerciseId]
        );

        if (rows.length === 0) {
            return res.status(404).json({ message: "Exercise not found." });
        }

        const existing = rows[0];
        if (req.user.role !== "admin" && Number(existing.instructor_id) !== Number(req.user.id)) {
            return res.status(403).json({ message: "You cannot edit this exercise." });
        }

        const cleanTitle = title !== undefined ? String(title).trim() : existing.title;
        const cleanInstructions = instructions !== undefined ? String(instructions).trim() : existing.instructions;
        const cleanDifficulty = difficulty || existing.difficulty;

        if (!cleanTitle || !cleanInstructions) {
            return res.status(400).json({ message: "Title and instructions are required." });
        }

        if (!["easy", "medium", "hard"].includes(cleanDifficulty)) {
            return res.status(400).json({ message: "Invalid difficulty." });
        }

        const serializedTests = testCases !== undefined
            ? JSON.stringify(testCases)
            : existing.test_cases;

        await db.query(
            `UPDATE exercises
             SET title = ?, instructions = ?, starter_code = ?,
                 expected_output = ?, difficulty = ?, marks = ?, hints = ?, test_cases = ?
             WHERE id = ?`,
            [
                cleanTitle,
                cleanInstructions,
                starterCode !== undefined ? starterCode : existing.starter_code,
                expectedOutput !== undefined ? expectedOutput : existing.expected_output,
                cleanDifficulty,
                marks !== undefined ? (Number(marks) > 0 ? Number(marks) : existing.marks) : existing.marks,
                hints !== undefined ? (hints ? String(hints).trim() : null) : existing.hints,
                serializedTests,
                exerciseId
            ]
        );

        res.status(200).json({ message: "Exercise updated successfully." });
    } catch (error) {
        console.error("Update exercise error:", error);
        res.status(500).json({ message: "Failed to update exercise." });
    }
};

// Instructor/admin: delete an exercise
const deleteExercise = async (req, res) => {
    try {
        const exerciseId = Number(req.params.id);
        const [rows] = await db.query(
            `SELECT ex.id, c.instructor_id
             FROM exercises ex
             JOIN lessons l ON ex.lesson_id = l.id
             JOIN modules m ON l.module_id = m.id
             JOIN courses c ON m.course_id = c.id
             WHERE ex.id = ?`,
            [exerciseId]
        );

        if (rows.length === 0) {
            return res.status(404).json({ message: "Exercise not found." });
        }

        if (req.user.role !== "admin" && Number(rows[0].instructor_id) !== Number(req.user.id)) {
            return res.status(403).json({ message: "You cannot delete this exercise." });
        }

        await db.query("DELETE FROM exercises WHERE id = ?", [exerciseId]);
        res.status(200).json({ message: "Exercise deleted successfully." });
    } catch (error) {
        console.error("Delete exercise error:", error);
        res.status(500).json({ message: "Failed to delete exercise." });
    }
};

// Instructor/admin: review student submissions for an exercise
const getExerciseSubmissionsForInstructor = async (req, res) => {
    try {
        const exerciseId = Number(req.params.id);
        const [rows] = await db.query(
            `SELECT ex.id, ex.title, c.instructor_id
             FROM exercises ex
             JOIN lessons l ON ex.lesson_id = l.id
             JOIN modules m ON l.module_id = m.id
             JOIN courses c ON m.course_id = c.id
             WHERE ex.id = ?`,
            [exerciseId]
        );

        if (rows.length === 0) {
            return res.status(404).json({ message: "Exercise not found." });
        }

        if (req.user.role !== "admin" && Number(rows[0].instructor_id) !== Number(req.user.id)) {
            return res.status(403).json({ message: "Access denied." });
        }

        const [submissions] = await db.query(
            `SELECT
                es.id,
                es.student_id,
                es.submitted_code,
                es.is_correct,
                es.feedback,
                es.submitted_at,
                u.name AS student_name,
                u.email AS student_email
             FROM exercise_submissions es
             JOIN users u ON es.student_id = u.id
             WHERE es.exercise_id = ?
             ORDER BY es.submitted_at DESC`,
            [exerciseId]
        );

        res.status(200).json({ exercise: rows[0], submissions });
    } catch (error) {
        console.error("Get exercise submissions error:", error);
        res.status(500).json({ message: "Failed to retrieve submissions." });
    }
};

module.exports = {
    createExercise,
    getExercisesByLesson,
    submitExercise,
    getMyExerciseSubmissions,
    getAllMySubmissions,
    getInstructorExercises,
    updateExercise,
    deleteExercise,
    getExerciseSubmissionsForInstructor
};
