
const db = require("../config/db");

const toSlug = (text) =>
    String(text || "")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");

//GET: Retrieve all categories
const getCategories = async (req, res) => {
    try {
        const [categories] = await db.execute(
            `SELECT
                cat.id,
                cat.name,
                cat.slug,
                cat.description,
                cat.image_url,
                cat.is_active,
                cat.created_at,
                (SELECT COUNT(*) FROM courses c WHERE c.category_id = cat.id AND c.is_published = TRUE) AS course_count
             FROM categories cat
             WHERE cat.is_active = 1
             ORDER BY cat.name ASC`
        );

        return res.status(200).json({
            message: "Categories retrieved successfully.",
            categories: categories
        });

    } catch (error) {
        console.error("Get categories error:", error);

        return res.status(500).json({
            message: "Server error while retrieving categories."
        });
    }
};


// POST: Create a new category
const createCategory = async (req, res) => {
    try {
        const { name, description, slug, imageUrl, isActive } = req.body;

        if (!name || typeof name !== "string" || !name.trim()) {
            return res.status(400).json({
                message: "Category name is required."
            });
        }

        const cleanName = name.trim();
        const cleanSlug = toSlug(slug || cleanName);
        const cleanDescription =
            typeof description === "string" && description.trim()
                ? description.trim()
                : null;
        const cleanImageUrl =
            typeof imageUrl === "string" && imageUrl.trim()
                ? imageUrl.trim()
                : null;
        const activeFlag = isActive === undefined ? 1 : (isActive ? 1 : 0);

        const [existingCategory] = await db.execute(
            "SELECT id FROM categories WHERE name = ? OR slug = ?",
            [cleanName, cleanSlug]
        );

        if (existingCategory.length > 0) {
            return res.status(409).json({
                message: "This category already exists."
            });
        }

        const [result] = await db.execute(
            `INSERT INTO categories (name, slug, description, image_url, is_active)
             VALUES (?, ?, ?, ?, ?)`,
            [cleanName, cleanSlug, cleanDescription, cleanImageUrl, activeFlag]
        );

        return res.status(201).json({
            message: "Category created successfully.",
            category: {
                id: result.insertId,
                name: cleanName,
                slug: cleanSlug,
                description: cleanDescription,
                image_url: cleanImageUrl,
                is_active: activeFlag
            }
        });

    } catch (error) {
        console.error("Create category error:", error);

        return res.status(500).json({
            message: "Server error while creating category."
        });
    }
};


// PUT: Update a category
const updateCategory = async (req, res) => {
    try {
        const categoryId = Number(req.params.id);
        const { name, description, slug, imageUrl, isActive } = req.body;

        if (!Number.isInteger(categoryId) || categoryId <= 0) {
            return res.status(400).json({ message: "Invalid category ID." });
        }

        if (!name || typeof name !== "string" || !name.trim()) {
            return res.status(400).json({ message: "Category name is required." });
        }

        const cleanName = name.trim();
        const cleanSlug = toSlug(slug || cleanName);
        const cleanDescription =
            typeof description === "string" && description.trim()
                ? description.trim()
                : null;

        const [existing] = await db.execute(
            "SELECT id FROM categories WHERE (name = ? OR slug = ?) AND id <> ?",
            [cleanName, cleanSlug, categoryId]
        );
        if (existing.length > 0) {
            return res.status(409).json({
                message: "Another category with this name already exists."
            });
        }

        const [result] = await db.execute(
            `UPDATE categories
             SET name = ?,
                 slug = ?,
                 description = ?,
                 image_url = COALESCE(?, image_url),
                 is_active = COALESCE(?, is_active)
             WHERE id = ?`,
            [
                cleanName,
                cleanSlug,
                cleanDescription,
                typeof imageUrl === "string" && imageUrl.trim() ? imageUrl.trim() : null,
                isActive === undefined ? null : (isActive ? 1 : 0),
                categoryId
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Category not found." });
        }

        return res.status(200).json({
            message: "Category updated successfully.",
            category: {
                id: categoryId,
                name: cleanName,
                slug: cleanSlug,
                description: cleanDescription
            }
        });
    } catch (error) {
        console.error("Update category error:", error);
        return res.status(500).json({
            message: "Server error while updating category."
        });
    }
};

// DELETE: Delete a category (unlinks courses safely)
const deleteCategory = async (req, res) => {
    const connection = await db.getConnection();
    try {
        const categoryId = Number(req.params.id);

        if (!Number.isInteger(categoryId) || categoryId <= 0) {
            return res.status(400).json({ message: "Invalid category ID." });
        }

        await connection.beginTransaction();
        await connection.execute(
            "UPDATE courses SET category_id = NULL WHERE category_id = ?",
            [categoryId]
        );
        const [result] = await connection.execute(
            "DELETE FROM categories WHERE id = ?",
            [categoryId]
        );
        await connection.commit();

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Category not found." });
        }

        return res.status(200).json({
            message: "Category deleted successfully."
        });
    } catch (error) {
        await connection.rollback();
        console.error("Delete category error:", error);
        return res.status(500).json({
            message: "Server error while deleting category."
        });
    } finally {
        connection.release();
    }
};

module.exports = {
    getCategories,
    createCategory,
    updateCategory,
    deleteCategory
};
