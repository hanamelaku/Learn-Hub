
const express = require("express");
const router = express.Router();

const { authenticateToken } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

// Student
router.get(
    "/student",
    authenticateToken,
    authorizeRoles("student"),
    (req, res) => {
        res.json({
            message: "Welcome, student!",
            user: req.user
        });
    }
);

// Instructor
router.get(
    "/instructor",
    authenticateToken,
    authorizeRoles("instructor"),
    (req, res) => {
        res.json({
            message: "Welcome, instructor!",
            user: req.user
        });
    }
);

// Administrator
router.get(
    "/admin",
    authenticateToken,
    authorizeRoles("admin"),
    (req, res) => {
        res.json({
            message: "Welcome, administrator!",
            user: req.user
        });
    }
);

module.exports = router;
