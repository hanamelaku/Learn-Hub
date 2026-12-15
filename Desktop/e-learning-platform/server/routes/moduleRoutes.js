
const express = require("express");
const router = express.Router();

const {
    createModule,
    getCourseModules,
    updateModule,
    deleteModule
} = require("../controllers/moduleController");

const { authenticateToken } =
    require("../middleware/authMiddleware");

const { authorizeRoles } =
    require("../middleware/roleMiddleware");

// Create a module
router.post(
    "/",
    authenticateToken,
    authorizeRoles("instructor", "admin"),
    createModule
);

// Get modules of a course
router.get(
    "/course/:courseId",
    getCourseModules
);

// Update a module
router.put(
    "/:id",
    authenticateToken,
    authorizeRoles("instructor", "admin"),
    updateModule
);

// Delete a module
router.delete(
    "/:id",
    authenticateToken,
    authorizeRoles("instructor", "admin"),
    deleteModule
);

module.exports = router;