
const db = require("../config/db");

const createModule = async (req, res) => {
    try {
        const { courseId, title, description } = req.body;

        if (!courseId || !title || !title.trim()) {
            return res.status(400).json({
                message: "Course ID and module title are required."
            });
        }

        const [courses] = await db.execute(
            "SELECT id, instructor_id FROM courses WHERE id = ?",
            [courseId]
        );

        if (courses.length === 0) {
            return res.status(404).json({
                message: "Course not found."
            });
        }

        // Check course ownership
        if (
            req.user.role !== "admin" &&
            req.user.id !== courses[0].instructor_id
        ) {
            return res.status(403).json({
                message: "You cannot add modules to another instructor's course."
            });
        }

        // Automatically determine the module order
        const [existingModules] = await db.execute(
            "SELECT COUNT(*) AS total FROM modules WHERE course_id = ?",
            [courseId]
        );

        const moduleOrder = existingModules[0].total + 1;

        // Insert the module into the database
        const [result] = await db.execute(
            `INSERT INTO modules
            (course_id, title, description, module_order)
            VALUES (?, ?, ?, ?)`,
            [
                courseId,
                title.trim(),
                description || null,
                moduleOrder
            ]
        );

        return res.status(201).json({
            message: "Module created successfully.",
            module: {
                id: result.insertId,
                courseId,
                title: title.trim(),
                description: description || null,
                moduleOrder
            }
        });

    } catch (error) {
        console.error("Create module error:", error);

        return res.status(500).json({
            message: "Server error while creating module."
        });
    }
};

// Get modules belonging to a course
const getCourseModules = async (req, res) => {
    try {
        const courseId = Number(req.params.courseId);

        if (!Number.isInteger(courseId) || courseId <= 0) {
            return res.status(400).json({
                message: "Invalid course ID."
            });
        }

        const [modules] = await db.execute(
            `SELECT id, course_id, title, description, module_order
             FROM modules
             WHERE course_id = ?
             ORDER BY module_order ASC`,
            [courseId]
        );

        return res.status(200).json({ modules });

    } catch (error) {
        console.error("Get modules error:", error);

        return res.status(500).json({
            message: "Unable to retrieve modules."
        });
    }
};

// Update a module
const updateModule = async (req, res) => {
    try {
        const moduleId = Number(req.params.id);
        const { title, description, moduleOrder } = req.body;

        if (!Number.isInteger(moduleId) || moduleId <= 0) {
            return res.status(400).json({ message: "Invalid module ID." });
        }

        const [rows] = await db.execute(
            `SELECT m.*, c.instructor_id
             FROM modules m
             JOIN courses c ON m.course_id = c.id
             WHERE m.id = ?`,
            [moduleId]
        );

        if (rows.length === 0) {
            return res.status(404).json({ message: "Module not found." });
        }

        const existing = rows[0];
        if (req.user.role !== "admin" && Number(req.user.id) !== Number(existing.instructor_id)) {
            return res.status(403).json({ message: "You cannot edit another instructor's module." });
        }

        const cleanTitle = title !== undefined ? String(title).trim() : existing.title;
        if (!cleanTitle) {
            return res.status(400).json({ message: "Module title cannot be empty." });
        }

        const cleanDescription = description !== undefined ? (description || null) : existing.description;
        const cleanOrder = moduleOrder !== undefined ? Number(moduleOrder) : existing.module_order;

        await db.execute(
            `UPDATE modules SET title = ?, description = ?, module_order = ? WHERE id = ?`,
            [cleanTitle, cleanDescription, cleanOrder, moduleId]
        );

        return res.status(200).json({ message: "Module updated successfully." });
    } catch (error) {
        console.error("Update module error:", error);
        return res.status(500).json({ message: "Unable to update module." });
    }
};

// Delete a module
const deleteModule = async (req, res) => {
    try {
        const moduleId = Number(req.params.id);
        if (!Number.isInteger(moduleId) || moduleId <= 0) {
            return res.status(400).json({ message: "Invalid module ID." });
        }

        const [rows] = await db.execute(
            `SELECT m.id, c.instructor_id
             FROM modules m
             JOIN courses c ON m.course_id = c.id
             WHERE m.id = ?`,
            [moduleId]
        );

        if (rows.length === 0) {
            return res.status(404).json({ message: "Module not found." });
        }

        if (req.user.role !== "admin" && Number(req.user.id) !== Number(rows[0].instructor_id)) {
            return res.status(403).json({ message: "You cannot delete another instructor's module." });
        }

        await db.execute("DELETE FROM modules WHERE id = ?", [moduleId]);
        return res.status(200).json({ message: "Module deleted successfully." });
    } catch (error) {
        console.error("Delete module error:", error);
        return res.status(500).json({ message: "Unable to delete module." });
    }
};

module.exports = {
    createModule,
    getCourseModules,
    updateModule,
    deleteModule
};