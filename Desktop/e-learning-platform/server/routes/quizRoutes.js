const express = require("express");
const router = express.Router();

const {
    createQuiz,
    addQuestion,
    updateQuizPublication,
    getQuizzesByCourse,
    startQuiz,
    getQuiz,
    submitQuiz,
    getQuizHistory,
    getInstructorQuizzes,
    manageQuizDetails,
    updateQuiz,
    deleteQuiz,
    updateQuestion,
    deleteQuestion
} = require("../controllers/quizController");

const { authenticateToken } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

// Instructor or admin quiz management
router.post(
    "/",
    authenticateToken,
    authorizeRoles("instructor", "admin"),
    createQuiz
);

router.get(
    "/instructor/mine",
    authenticateToken,
    authorizeRoles("instructor", "admin"),
    getInstructorQuizzes
);

router.get(
    "/:quizId/manage",
    authenticateToken,
    authorizeRoles("instructor", "admin"),
    manageQuizDetails
);

router.put(
    "/:quizId",
    authenticateToken,
    authorizeRoles("instructor", "admin"),
    updateQuiz
);

router.delete(
    "/:quizId",
    authenticateToken,
    authorizeRoles("instructor", "admin"),
    deleteQuiz
);

router.post(
    "/:quizId/questions",
    authenticateToken,
    authorizeRoles("instructor", "admin"),
    addQuestion
);

router.put(
    "/questions/:questionId",
    authenticateToken,
    authorizeRoles("instructor", "admin"),
    updateQuestion
);

router.delete(
    "/questions/:questionId",
    authenticateToken,
    authorizeRoles("instructor", "admin"),
    deleteQuestion
);

router.patch(
    "/:quizId/publication",
    authenticateToken,
    authorizeRoles("instructor", "admin"),
    updateQuizPublication
);

// Student quiz workflows
router.get(
    "/history/mine",
    authenticateToken,
    authorizeRoles("student"),
    getQuizHistory
);

router.get(
    "/course/:courseId",
    authenticateToken,
    authorizeRoles("student"),
    getQuizzesByCourse
);

router.post(
    "/:quizId/start",
    authenticateToken,
    authorizeRoles("student"),
    startQuiz
);

router.get(
    "/:quizId",
    authenticateToken,
    authorizeRoles("student"),
    getQuiz
);

router.post(
    "/:quizId/submit",
    authenticateToken,
    authorizeRoles("student"),
    submitQuiz
);

module.exports = router;
