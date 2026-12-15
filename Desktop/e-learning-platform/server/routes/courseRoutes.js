
const express = require("express");
const router = express.Router();

// Import course controller functions
const {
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
} = require("../controllers/courseController");

const { authenticateToken, optionalAuthenticateToken } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

// Get all published courses
router.get("/", getCourses);
router.get("/platform-summary", getPlatformSummary);
router.get("/search", searchCourses);
router.get("/global-search", globalSearch);

// Get one course by ID
router.get("/:id", optionalAuthenticateToken, getCourseById);

// Get courses created by the logged-in instructor
router.get(
    "/instructor/my-courses",
    authenticateToken,
    authorizeRoles("instructor", "admin"),
    getMyCourses
);

// Create a new course
router.post(
    "/",
    authenticateToken,
    authorizeRoles("instructor", "admin"),
    createCourse
);

// Update an existing course
router.put(
    "/:id",
    authenticateToken,
    authorizeRoles("instructor", "admin"),
    updateCourse
);

// Publish or unpublish a course
router.patch(
    "/:id/publish",
    authenticateToken,
    authorizeRoles("instructor", "admin"),
    updateCoursePublication
);

// Delete a course
router.delete(
    "/:id",
    authenticateToken,
    authorizeRoles("instructor", "admin"),
    deleteCourse
);

module.exports = router;
