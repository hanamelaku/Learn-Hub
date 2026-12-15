const express = require("express");
const router = express.Router();

const {
    createExercise,
    getExercisesByLesson,
    submitExercise,
    getMyExerciseSubmissions,
    getAllMySubmissions,
    getInstructorExercises,
    updateExercise,
    deleteExercise,
    getExerciseSubmissionsForInstructor
} = require("../controllers/exerciseController");

const { authenticateToken } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

router.post(
    "/",
    authenticateToken,
    authorizeRoles("instructor", "admin"),
    createExercise
);

router.get(
    "/instructor/mine",
    authenticateToken,
    authorizeRoles("instructor", "admin"),
    getInstructorExercises
);

router.get(
    "/submissions/mine",
    authenticateToken,
    authorizeRoles("student"),
    getAllMySubmissions
);

router.get(
    "/lesson/:lessonId",
    authenticateToken,
    authorizeRoles("student", "instructor", "admin"),
    getExercisesByLesson
);

router.post(
    "/:id/submit",
    authenticateToken,
    authorizeRoles("student"),
    submitExercise
);

router.get(
    "/:id/submissions/mine",
    authenticateToken,
    authorizeRoles("student"),
    getMyExerciseSubmissions
);

router.get(
    "/:id/submissions",
    authenticateToken,
    authorizeRoles("instructor", "admin"),
    getExerciseSubmissionsForInstructor
);

router.put(
    "/:id",
    authenticateToken,
    authorizeRoles("instructor", "admin"),
    updateExercise
);

router.delete(
    "/:id",
    authenticateToken,
    authorizeRoles("instructor", "admin"),
    deleteExercise
);

module.exports = router;
