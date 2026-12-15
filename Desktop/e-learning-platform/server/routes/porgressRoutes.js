const express = require("express");
const router = express.Router();

const {
    trackLessonAccess,
    completeLesson,
    getCourseProgress
} = require("../controllers/progressController");

const { authenticateToken } =
    require("../middleware/authMiddleware");

const { authorizeRoles } =
    require("../middleware/roleMiddleware");

router.post(
    "/lesson/:lessonId/access",
    authenticateToken,
    authorizeRoles("student"),
    trackLessonAccess
);

router.patch(
    "/lesson/:lessonId/complete",
    authenticateToken,
    authorizeRoles("student"),
    completeLesson
);

router.get(
    "/course/:courseId",
    authenticateToken,
    authorizeRoles("student"),
    getCourseProgress
);

module.exports = router;
