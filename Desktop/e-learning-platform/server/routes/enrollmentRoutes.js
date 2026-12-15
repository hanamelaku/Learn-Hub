
const express = require("express");
const router = express.Router();

const {
    enrollCourse,
    getMyEnrollments
} = require("../controllers/enrollmentController");

const { authenticateToken } =
    require("../middleware/authMiddleware");

const { authorizeRoles } =
    require("../middleware/roleMiddleware");

router.post(
    "/",
    authenticateToken,
    authorizeRoles("student"),
    enrollCourse
);

router.get(
    "/mine",
    authenticateToken,
    authorizeRoles("student"),
    getMyEnrollments
);

module.exports = router;
