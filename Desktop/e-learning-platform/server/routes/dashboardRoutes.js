
const express = require("express");
const router = express.Router();

const {
    getStudentDashboard,
    getInstructorDashboard
} = require("../controllers/dashboardController");

const { authenticateToken } =
    require("../middleware/authMiddleware");

const { authorizeRoles } =
    require("../middleware/roleMiddleware");

router.get(
    "/student",
    authenticateToken,
    authorizeRoles("student"),
    getStudentDashboard
);

router.get(
    "/instructor",
    authenticateToken,
    authorizeRoles("instructor", "admin"),
    getInstructorDashboard
);

module.exports = router;
