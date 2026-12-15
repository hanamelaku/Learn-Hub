const express = require("express");
const router = express.Router();

const {
    createLesson,
    getModuleLessons,
    updateLesson,
    deleteLesson,
    downloadLessonMaterialPdf
} = require("../controllers/lessonController");

const { authenticateToken } =
    require("../middleware/authMiddleware");

const { authorizeRoles } =
    require("../middleware/roleMiddleware");

router.post(
    "/",
    authenticateToken,
    authorizeRoles("instructor", "admin"),
    createLesson
);

router.get("/module/:moduleId", getModuleLessons);

router.get(
    "/:id/download-pdf",
    authenticateToken,
    authorizeRoles("student", "instructor", "admin"),
    downloadLessonMaterialPdf
);

router.put(
    "/:id",
    authenticateToken,
    authorizeRoles("instructor", "admin"),
    updateLesson
);

router.delete(
    "/:id",
    authenticateToken,
    authorizeRoles("instructor", "admin"),
    deleteLesson
);

module.exports = router;
