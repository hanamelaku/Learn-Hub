
const express = require("express");
const router = express.Router();

const {
    getCategories,
    createCategory,
    updateCategory,
    deleteCategory
} = require("../controllers/categoryController");

const { authenticateToken } =
    require("../middleware/authMiddleware");

const { authorizeRoles } =
    require("../middleware/roleMiddleware");


// Anyone can view categories
router.get("/", getCategories);


// Only authenticated administrators can manage categories
router.post(
    "/",
    authenticateToken,
    authorizeRoles("admin"),
    createCategory
);

router.put(
    "/:id",
    authenticateToken,
    authorizeRoles("admin"),
    updateCategory
);

router.delete(
    "/:id",
    authenticateToken,
    authorizeRoles("admin"),
    deleteCategory
);


module.exports = router;
