
const db = require("../config/db");
const { renderLessonPdfBuffer } = require("../utils/lessonPdfGenerator");

const createLesson = async (req, res) => {
    try {
        const { moduleId, title, content, duration } = req.body;

        if (!moduleId || !title || !title.trim()) {
            return res.status(400).json({
                message: "Module ID and lesson title are required."
            });
        }

        const [modules] = await db.execute(
            `SELECT m.id, c.instructor_id
             FROM modules m
             JOIN courses c ON m.course_id = c.id
             WHERE m.id = ?`,
            [moduleId]
        );

        if (modules.length === 0) {
            return res.status(404).json({
                message: "Module not found."
            });
        }

        if (
            req.user.role !== "admin" &&
            Number(req.user.id) !== Number(modules[0].instructor_id)
        ) {
            return res.status(403).json({
                message: "You cannot add lessons to this module."
            });
        }

        const [existingLessons] = await db.execute(
            "SELECT COUNT(*) AS total FROM lessons WHERE module_id = ?",
            [moduleId]
        );
        const lessonOrder = existingLessons[0].total + 1;

        const lessonDuration = duration || 5;

        const [result] = await db.execute(
            `INSERT INTO lessons
             (module_id, title, content, lesson_order, duration_minutes)
             VALUES (?, ?, ?, ?, ?)`,
            [
                moduleId,
                title.trim(),
                content || null,
                lessonOrder,
                lessonDuration
            ]
        );

        return res.status(201).json({
            message: "Lesson created successfully.",
            lesson: {
                id: result.insertId,
                moduleId,
                title: title.trim(),
                content: content || null,
                lessonOrder,
                duration: lessonDuration
            }
        });

    } catch (error) {
        console.error("Create lesson error:", error);

        return res.status(500).json({
            message: "Server error while creating lesson."
        });
    }
};


const getModuleLessons = async (req, res) => {
    try {
        const moduleId = Number(req.params.moduleId);

        if (!Number.isInteger(moduleId) || moduleId <= 0) {
            return res.status(400).json({
                message: "Invalid module ID."
            });
        }

        const [lessons] = await db.execute(
            `SELECT id, module_id, title, content,
                    lesson_order, duration_minutes
             FROM lessons
             WHERE module_id = ?
             ORDER BY lesson_order ASC`,
            [moduleId]
        );

        return res.status(200).json({ lessons });

    } catch (error) {
        console.error("Get lessons error:", error);

        return res.status(500).json({
            message: "Unable to retrieve lessons."
        });
    }
};


// Update a lesson
const updateLesson = async (req, res) => {
    try {
        const lessonId = Number(req.params.id);
        const { title, content, duration, lessonOrder } = req.body;

        if (!Number.isInteger(lessonId) || lessonId <= 0) {
            return res.status(400).json({ message: "Invalid lesson ID." });
        }

        const [rows] = await db.execute(
            `SELECT l.*, c.instructor_id
             FROM lessons l
             JOIN modules m ON l.module_id = m.id
             JOIN courses c ON m.course_id = c.id
             WHERE l.id = ?`,
            [lessonId]
        );

        if (rows.length === 0) {
            return res.status(404).json({ message: "Lesson not found." });
        }

        const existing = rows[0];
        if (req.user.role !== "admin" && Number(req.user.id) !== Number(existing.instructor_id)) {
            return res.status(403).json({ message: "You cannot edit this lesson." });
        }

        const cleanTitle = title !== undefined ? String(title).trim() : existing.title;
        if (!cleanTitle) {
            return res.status(400).json({ message: "Lesson title cannot be empty." });
        }

        const cleanContent = content !== undefined ? (content || null) : existing.content;
        const cleanDuration = duration !== undefined ? Number(duration) : existing.duration_minutes;
        const cleanOrder = lessonOrder !== undefined ? Number(lessonOrder) : existing.lesson_order;

        await db.execute(
            `UPDATE lessons
             SET title = ?, content = ?, duration_minutes = ?, lesson_order = ?
             WHERE id = ?`,
            [cleanTitle, cleanContent, cleanDuration, cleanOrder, lessonId]
        );

        return res.status(200).json({ message: "Lesson updated successfully." });
    } catch (error) {
        console.error("Update lesson error:", error);
        return res.status(500).json({ message: "Unable to update lesson." });
    }
};

// Delete a lesson
const deleteLesson = async (req, res) => {
    try {
        const lessonId = Number(req.params.id);
        if (!Number.isInteger(lessonId) || lessonId <= 0) {
            return res.status(400).json({ message: "Invalid lesson ID." });
        }

        const [rows] = await db.execute(
            `SELECT l.id, c.instructor_id
             FROM lessons l
             JOIN modules m ON l.module_id = m.id
             JOIN courses c ON m.course_id = c.id
             WHERE l.id = ?`,
            [lessonId]
        );

        if (rows.length === 0) {
            return res.status(404).json({ message: "Lesson not found." });
        }

        if (req.user.role !== "admin" && Number(req.user.id) !== Number(rows[0].instructor_id)) {
            return res.status(403).json({ message: "You cannot delete this lesson." });
        }

        await db.execute("DELETE FROM lessons WHERE id = ?", [lessonId]);
        return res.status(200).json({ message: "Lesson deleted successfully." });
    } catch (error) {
        console.error("Delete lesson error:", error);
        return res.status(500).json({ message: "Unable to delete lesson." });
    }
};

// Download a lesson study guide as a real A4 PDF
const downloadLessonMaterialPdf = async (req, res) => {
    try {
        const lessonId = Number(req.params.id);
        if (!Number.isInteger(lessonId) || lessonId <= 0) {
            return res.status(400).json({ message: "Invalid lesson ID." });
        }

        const [rows] = await db.execute(
            `SELECT
                l.id,
                l.title,
                l.content,
                l.duration_minutes,
                m.title AS module_title,
                c.id AS course_id,
                c.title AS course_title,
                c.instructor_id
             FROM lessons l
             JOIN modules m ON l.module_id = m.id
             JOIN courses c ON m.course_id = c.id
             WHERE l.id = ?`,
            [lessonId]
        );

        if (rows.length === 0) {
            return res.status(404).json({ message: "Lesson not found." });
        }

        const lesson = rows[0];
        const isInstructorOwner =
            req.user.role === "instructor" &&
            Number(lesson.instructor_id) === Number(req.user.id);

        if (req.user.role !== "admin" && !isInstructorOwner) {
            const [enrollments] = await db.execute(
                "SELECT id FROM enrollments WHERE student_id = ? AND course_id = ? LIMIT 1",
                [req.user.id, lesson.course_id]
            );
            if (enrollments.length === 0) {
                return res.status(403).json({
                    message: "You must be enrolled in this course to download its lesson study materials."
                });
            }
        }

        const pdfBuffer = await renderLessonPdfBuffer(lesson);
        const safeTitle = String(lesson.title || "lesson")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "")
            .slice(0, 48) || `lesson-${lesson.id}`;
        const filename = `LearnHub-${safeTitle}.pdf`;

        res.status(200);
        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
        res.setHeader("Content-Length", String(pdfBuffer.length));
        res.setHeader("Cache-Control", "private, no-store");
        res.setHeader("X-Content-Type-Options", "nosniff");
        return res.end(pdfBuffer);
    } catch (error) {
        console.error("Download lesson PDF error:", error);
        if (!res.headersSent) {
            return res.status(500).json({ message: "Unable to generate lesson PDF material." });
        }
    }
};

module.exports = {
    createLesson,
    getModuleLessons,
    updateLesson,
    deleteLesson,
    downloadLessonMaterialPdf
};
