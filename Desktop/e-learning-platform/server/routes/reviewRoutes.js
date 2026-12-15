
const express = require("express");

const router = express.Router();

// Import controller functions
const {
    addOrUpdateReview,
    getCourseReviews,
    deleteMyReview
} = require("../controllers/reviewController");

// Import middleware
const { authenticateToken } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

// POST: Add or update a review
router.post(
    "/",
    authenticateToken,
    authorizeRoles("student"),
    addOrUpdateReview
);

// GET: Get course reviews
router.get(
    "/course/:courseId",
    getCourseReviews
);

// DELETE: Delete your own review
router.delete(
    "/course/:courseId",
    authenticateToken,
    authorizeRoles("student"),
    deleteMyReview
);

module.exports = router;
