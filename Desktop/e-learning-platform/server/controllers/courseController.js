const db = require("../config/db");

const getCourses = async (req, res) => {
    try {
        const [courses] = await db.execute(`
            SELECT
                c.id,
                c.category_id,
                c.title,
                c.slug,
                c.short_summary,
                c.description,
                c.difficulty,
                c.thumbnail_url,
                c.objectives,
                c.prerequisites,
                c.duration_minutes,
                c.created_at,
                cat.name AS category_name,
                cat.slug AS category_slug,
                u.name AS instructor_name,
                (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) AS enrollment_count,
                (SELECT COUNT(*) FROM modules m WHERE m.course_id = c.id) AS module_count,
                (SELECT COUNT(*) FROM lessons l JOIN modules m ON l.module_id = m.id WHERE m.course_id = c.id) AS lesson_count,
                (SELECT COALESCE(AVG(r.rating), 0) FROM course_reviews r WHERE r.course_id = c.id) AS average_rating,
                (SELECT COUNT(*) FROM course_reviews r WHERE r.course_id = c.id) AS review_count
            FROM courses c
            LEFT JOIN categories cat ON c.category_id = cat.id
            JOIN users u ON c.instructor_id = u.id
            WHERE c.is_published = TRUE
            ORDER BY c.created_at DESC
        `);

        return res.status(200).json({ courses });

    } catch (error) {
        console.error("Get courses error:", error);
        return res.status(500).json({
            message: "Unable to retrieve courses."
        });
    }
};

const getPlatformSummary = async (req, res) => {
    try {
        const [[counts]] = await db.query(`
            SELECT
                (SELECT COUNT(*) FROM courses WHERE is_published = TRUE) AS publishedCourses,
                (SELECT COUNT(*) FROM categories WHERE is_active = 1) AS totalCategories,
                (SELECT COUNT(*) FROM lessons l JOIN modules m ON l.module_id = m.id JOIN courses c ON m.course_id = c.id WHERE c.is_published = TRUE) AS totalLessons,
                (SELECT COUNT(*) FROM quizzes q JOIN courses c ON q.course_id = c.id WHERE c.is_published = TRUE AND q.is_published = TRUE) AS totalQuizzes,
                (SELECT COUNT(*) FROM exercises ex JOIN lessons l ON ex.lesson_id = l.id JOIN modules m ON l.module_id = m.id JOIN courses c ON m.course_id = c.id WHERE c.is_published = TRUE) AS totalExercises
        `);

        return res.status(200).json({
            summary: {
                publishedCourses: Number(counts.publishedCourses || 0),
                totalCategories: Number(counts.totalCategories || 0),
                totalLessons: Number(counts.totalLessons || 0),
                totalQuizzes: Number(counts.totalQuizzes || 0),
                totalExercises: Number(counts.totalExercises || 0)
            }
        });
    } catch (error) {
        console.error("Platform summary error:", error);
        return res.status(500).json({ message: "Unable to load platform summary." });
    }
};

const getCourseById = async (req, res) => {
    try {
        const courseId = Number(req.params.id);

        if (!Number.isInteger(courseId) || courseId <= 0) {
            return res.status(400).json({
                message: "Invalid course ID."
            });
        }

        const [courses] = await db.execute(`
            SELECT
                c.*,
                cat.name AS category_name,
                cat.slug AS category_slug,
                u.name AS instructor_name,
                u.bio AS instructor_bio,
                (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) AS enrollment_count,
                (SELECT COUNT(*) FROM modules m WHERE m.course_id = c.id) AS module_count,
                (SELECT COUNT(*) FROM lessons l JOIN modules m ON l.module_id = m.id WHERE m.course_id = c.id) AS lesson_count
            FROM courses c
            LEFT JOIN categories cat ON c.category_id = cat.id
            JOIN users u ON c.instructor_id = u.id
            WHERE c.id = ?
        `, [courseId]);

        if (courses.length === 0) {
            return res.status(404).json({
                message: "Course not found."
            });
        }

        const course = courses[0];

//unpublished
        if (
            !course.is_published &&
            (!req.user ||
                (req.user.role !== "admin" &&
                 req.user.id !== course.instructor_id))
        ) {
            return res.status(404).json({
                message: "Course not found."
            });
        }

        return res.status(200).json({ course });

    } catch (error) {
        console.error("Get course error:", error);
        return res.status(500).json({
            message: "Unable to retrieve course."
        });
    }
};


// Get courses belonging to the logged-in instructor
const getMyCourses = async (req, res) => {
    try {
        const [courses] = await db.execute(`
            SELECT
                c.*,
                cat.name AS category_name,
                (SELECT COUNT(*) FROM modules m WHERE m.course_id = c.id) AS module_count,
                (SELECT COUNT(*) FROM lessons l JOIN modules m ON l.module_id = m.id WHERE m.course_id = c.id) AS lesson_count,
                (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id) AS student_count
            FROM courses c
            LEFT JOIN categories cat ON c.category_id = cat.id
            WHERE c.instructor_id = ?
            ORDER BY c.created_at DESC
        `, [req.user.id]);

        return res.status(200).json({ courses });

    } catch (error) {
        console.error("Get my courses error:", error);
        return res.status(500).json({
            message: "Unable to retrieve your courses."
        });
    }
};


// Create a course
const createCourse = async (req, res) => {
    try {
        const {
            title,
            description,
            categoryId,
            difficulty,
            thumbnailUrl,
            objectives,
            shortSummary,
            prerequisites,
            durationMinutes,
            instructorId
        } = req.body;

        if (
            typeof title !== "string" ||
            !title.trim()
        ) {
            return res.status(400).json({
                message: "Course title is required."
            });
        }

        const allowedDifficulties = [
            "beginner",
            "intermediate",
            "advanced"
        ];

        const cleanDifficulty = difficulty || "beginner";

        if (!allowedDifficulties.includes(cleanDifficulty)) {
            return res.status(400).json({
                message: "Invalid course difficulty."
            });
        }

        let assignedInstructorId = req.user.id;

        if (req.user.role === "admin") {
            if (!Number.isInteger(Number(instructorId)) ||
                Number(instructorId) <= 0) {
                return res.status(400).json({
                    message: "A valid instructor ID is required."
                });
            }

            assignedInstructorId = Number(instructorId);
        }

        const [instructors] = await db.execute(
            "SELECT id FROM users WHERE id = ? AND role = 'instructor'",
            [assignedInstructorId]
        );

        if (instructors.length === 0) {
            return res.status(400).json({
                message: "Selected instructor does not exist."
            });
        }

        // Validate category when supplied
        let cleanCategoryId = null;

        if (categoryId !== undefined && categoryId !== null && categoryId !== "") {
            if (!Number.isInteger(Number(categoryId)) || Number(categoryId) <= 0) {
                return res.status(400).json({
                    message: "Invalid category ID."
                });
            }

            cleanCategoryId = Number(categoryId);

            const [categories] = await db.execute(
                "SELECT id FROM categories WHERE id = ?",
                [cleanCategoryId]
            );

            if (categories.length === 0) {
                return res.status(400).json({
                    message: "Selected category does not exist."
                });
            }
        }

        const cleanDuration = durationMinutes === undefined
            ? 0
            : Number(durationMinutes);

        if (!Number.isInteger(cleanDuration) || cleanDuration < 0) {
            return res.status(400).json({
                message: "Duration must be a non-negative whole number."
            });
        }

        const cleanSlugBase = title
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "") || "course";
        const [slugConflicts] = await db.execute(
            "SELECT id FROM courses WHERE slug = ?",
            [cleanSlugBase]
        );
        const generatedSlug =
            slugConflicts.length > 0 ? `${cleanSlugBase}-${Date.now()}` : cleanSlugBase;

        const [result] = await db.execute(`
            INSERT INTO courses
            (category_id, instructor_id, title, slug, short_summary, description,
             difficulty, thumbnail_url, objectives, prerequisites, duration_minutes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
            cleanCategoryId,
            assignedInstructorId,
            title.trim(),
            generatedSlug,
            shortSummary ? String(shortSummary).trim() : null,
            description || null,
            cleanDifficulty,
            thumbnailUrl || null,
            objectives || null,
            prerequisites ? String(prerequisites).trim() : null,
            cleanDuration
        ]);

        return res.status(201).json({
            message: "Course created successfully.",
            courseId: result.insertId
        });

    } catch (error) {
        console.error("Create course error:", error);
        return res.status(500).json({
            message: "Unable to create course."
        });
    }
};


// Update a course
const updateCourse = async (req, res) => {
    try {
        const courseId = Number(req.params.id);

        if (!Number.isInteger(courseId) || courseId <= 0) {
            return res.status(400).json({
                message: "Invalid course ID."
            });
        }

        const [courses] = await db.execute(
            "SELECT * FROM courses WHERE id = ?",
            [courseId]
        );

        if (courses.length === 0) {
            return res.status(404).json({
                message: "Course not found."
            });
        }

        const course = courses[0];

        if (
            req.user.role !== "admin" &&
            req.user.id !== course.instructor_id
        ) {
            return res.status(403).json({
                message: "You cannot edit another instructor's course."
            });
        }

        const {
            title,
            description,
            shortSummary,
            prerequisites,
            categoryId,
            difficulty,
            thumbnailUrl,
            objectives,
            durationMinutes
        } = req.body;

        const newTitle = title === undefined ? course.title : title;
        const newDifficulty = difficulty === undefined
            ? course.difficulty
            : difficulty;
        const newCategoryId = categoryId === undefined
            ? course.category_id
            : categoryId === null || categoryId === ""
                ? null
                : Number(categoryId);
        const newDuration = durationMinutes === undefined
            ? course.duration_minutes
            : Number(durationMinutes);

        if (typeof newTitle !== "string" || !newTitle.trim()) {
            return res.status(400).json({
                message: "Course title cannot be empty."
            });
        }

        if (!["beginner", "intermediate", "advanced"].includes(newDifficulty)) {
            return res.status(400).json({
                message: "Invalid course difficulty."
            });
        }

        if (
            newCategoryId !== null &&
            (!Number.isInteger(newCategoryId) || newCategoryId <= 0)
        ) {
            return res.status(400).json({
                message: "Invalid category ID."
            });
        }

        if (!Number.isInteger(newDuration) || newDuration < 0) {
            return res.status(400).json({
                message: "Invalid course duration."
            });
        }

        if (newCategoryId !== null) {
            const [categories] = await db.execute(
                "SELECT id FROM categories WHERE id = ?",
                [newCategoryId]
            );

            if (categories.length === 0) {
                return res.status(400).json({
                    message: "Selected category does not exist."
                });
            }
        }

        await db.execute(`
            UPDATE courses
            SET category_id = ?,
                title = ?,
                short_summary = ?,
                description = ?,
                difficulty = ?,
                thumbnail_url = ?,
                objectives = ?,
                prerequisites = ?,
                duration_minutes = ?
            WHERE id = ?
        `, [
            newCategoryId,
            newTitle.trim(),
            shortSummary === undefined ? course.short_summary : shortSummary,
            description === undefined ? course.description : description,
            newDifficulty,
            thumbnailUrl === undefined ? course.thumbnail_url : thumbnailUrl,
            objectives === undefined ? course.objectives : objectives,
            prerequisites === undefined ? course.prerequisites : prerequisites,
            newDuration,
            courseId
        ]);

        return res.status(200).json({
            message: "Course updated successfully."
        });

    } catch (error) {
        console.error("Update course error:", error);
        return res.status(500).json({
            message: "Unable to update course."
        });
    }
};


// Publish or unpublish a course
const updateCoursePublication = async (req, res) => {
    try {
        const courseId = Number(req.params.id);
        const { isPublished } = req.body;

        if (!Number.isInteger(courseId) || courseId <= 0) {
            return res.status(400).json({
                message: "Invalid course ID."
            });
        }

        if (typeof isPublished !== "boolean") {
            return res.status(400).json({
                message: "isPublished must be true or false."
            });
        }

        const [courses] = await db.execute(
            "SELECT instructor_id FROM courses WHERE id = ?",
            [courseId]
        );

        if (courses.length === 0) {
            return res.status(404).json({
                message: "Course not found."
            });
        }

        if (
            req.user.role !== "admin" &&
            req.user.id !== courses[0].instructor_id
        ) {
            return res.status(403).json({
                message: "You cannot publish another instructor's course."
            });
        }

        await db.execute(
            "UPDATE courses SET is_published = ? WHERE id = ?",
            [isPublished, courseId]
        );

        return res.status(200).json({
            message: isPublished
                ? "Course published successfully."
                : "Course unpublished successfully."
        });

    } catch (error) {
        console.error("Publish course error:", error);
        return res.status(500).json({
            message: "Unable to update course publication."
        });
    }
};


// Delete a course
const deleteCourse = async (req, res) => {
    try {
        const courseId = Number(req.params.id);

        if (!Number.isInteger(courseId) || courseId <= 0) {
            return res.status(400).json({
                message: "Invalid course ID."
            });
        }

        const [courses] = await db.execute(
            "SELECT instructor_id FROM courses WHERE id = ?",
            [courseId]
        );

        if (courses.length === 0) {
            return res.status(404).json({
                message: "Course not found."
            });
        }

        if (
            req.user.role !== "admin" &&
            req.user.id !== courses[0].instructor_id
        ) {
            return res.status(403).json({
                message: "You cannot delete another instructor's course."
            });
        }

        await db.execute(
            "DELETE FROM courses WHERE id = ?",
            [courseId]
        );

        return res.status(200).json({
            message: "Course deleted successfully."
        });

    } catch (error) {
        console.error("Delete course error:", error);
        return res.status(500).json({
            message: "Unable to delete course."
        });
    }
};


const searchCourses = async (req, res) => {
    try {
        const { q, categoryId, difficulty } = req.query;

        let sql = `
            SELECT
                courses.id,
                courses.category_id,
                courses.title,
                courses.slug,
                courses.short_summary,
                courses.description,
                courses.difficulty,
                courses.thumbnail_url,
                courses.duration_minutes,
                courses.created_at,
                categories.name AS category_name,
                categories.slug AS category_slug,
                users.name AS instructor_name,
                (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = courses.id) AS enrollment_count,
                (SELECT COUNT(*) FROM lessons l JOIN modules m ON l.module_id = m.id WHERE m.course_id = courses.id) AS lesson_count,
                (SELECT COALESCE(AVG(r.rating), 0) FROM course_reviews r WHERE r.course_id = courses.id) AS average_rating,
                (SELECT COUNT(*) FROM course_reviews r WHERE r.course_id = courses.id) AS review_count
            FROM courses
            LEFT JOIN categories
                ON courses.category_id = categories.id
            LEFT JOIN users
                ON courses.instructor_id = users.id
            WHERE courses.is_published = TRUE
        `;

        const params = [];

        // Search by course title, description, category, lesson titles, or exercise titles.
        if (q && q.trim() !== "") {
            sql += `
                AND (
                    courses.title LIKE ?
                    OR courses.description LIKE ?
                    OR categories.name LIKE ?
                    OR EXISTS (
                        SELECT 1 FROM modules m
                        JOIN lessons l ON l.module_id = m.id
                        WHERE m.course_id = courses.id
                        AND (l.title LIKE ? OR l.content LIKE ?)
                    )
                    OR EXISTS (
                        SELECT 1 FROM modules m
                        JOIN lessons l ON l.module_id = m.id
                        JOIN exercises ex ON ex.lesson_id = l.id
                        WHERE m.course_id = courses.id
                        AND (ex.title LIKE ? OR ex.instructions LIKE ?)
                    )
                )
            `;

            const searchValue = `%${q.trim()}%`;
            params.push(
                searchValue,
                searchValue,
                searchValue,
                searchValue,
                searchValue,
                searchValue,
                searchValue
            );
        }

        // Filter by category.
        if (categoryId) {
            sql += " AND courses.category_id = ?";
            params.push(categoryId);
        }

        // Filter by difficulty.
        if (difficulty) {
            sql += " AND courses.difficulty = ?";
            params.push(difficulty);
        }

        sql += " ORDER BY courses.created_at DESC";

        const [courses] = await db.query(sql, params);

        res.status(200).json({
            count: courses.length,
            courses
        });

    } catch (error) {
        res.status(500).json({
            message: "Server error.",
            error: error.message
        });
    }
};



// Global search across published courses, lessons, and exercises
const globalSearch = async (req, res) => {
    try {
        const q = String(req.query.q || "").trim();
        if (!q) {
            return res.status(200).json({ courses: [], lessons: [], exercises: [] });
        }

        const pattern = `%${q}%`;

        const [courses] = await db.query(
            `SELECT c.id, c.title, c.description, c.difficulty, cat.name AS category_name, u.name AS instructor_name
             FROM courses c
             LEFT JOIN categories cat ON c.category_id = cat.id
             JOIN users u ON c.instructor_id = u.id
             WHERE c.is_published = TRUE
             AND (c.title LIKE ? OR c.description LIKE ? OR cat.name LIKE ?)
             ORDER BY c.created_at DESC
             LIMIT 10`,
            [pattern, pattern, pattern]
        );

        const [lessons] = await db.query(
            `SELECT l.id, l.title, l.duration_minutes, m.title AS module_title, c.id AS course_id, c.title AS course_title
             FROM lessons l
             JOIN modules m ON l.module_id = m.id
             JOIN courses c ON m.course_id = c.id
             WHERE c.is_published = TRUE
             AND (l.title LIKE ? OR l.content LIKE ?)
             ORDER BY l.id DESC
             LIMIT 10`,
            [pattern, pattern]
        );

        const [exercises] = await db.query(
            `SELECT ex.id, ex.title, ex.difficulty, l.id AS lesson_id, l.title AS lesson_title, c.id AS course_id, c.title AS course_title
             FROM exercises ex
             JOIN lessons l ON ex.lesson_id = l.id
             JOIN modules m ON l.module_id = m.id
             JOIN courses c ON m.course_id = c.id
             WHERE c.is_published = TRUE
             AND (ex.title LIKE ? OR ex.instructions LIKE ?)
             ORDER BY ex.id DESC
             LIMIT 10`,
            [pattern, pattern]
        );

        return res.status(200).json({ courses, lessons, exercises });
    } catch (error) {
        console.error("Global search error:", error);
        return res.status(500).json({ message: "Unable to search content." });
    }
};

module.exports = {
    getCourses,
    getPlatformSummary,
    getCourseById,
    getMyCourses,
    createCourse,
    updateCourse,
    updateCoursePublication,
    deleteCourse,
    searchCourses,
    globalSearch
};
