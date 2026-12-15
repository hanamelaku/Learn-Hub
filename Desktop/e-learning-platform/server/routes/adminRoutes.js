const express = require("express");
const router = express.Router();

const {
    getPlatformStats,
    getUsers,
    createUser,
    updateUserRole,
    deleteUser,
    getAllCourses,
    getAllCertificates,
    updateCertificateStatus,
    getAllReviews,
    deleteReviewAdmin
} = require("../controllers/adminController");

const { authenticateToken } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

router.use(authenticateToken, authorizeRoles("admin"));

router.get("/stats", getPlatformStats);
router.get("/users", getUsers);
router.post("/users", createUser);
router.patch("/users/:id/role", updateUserRole);
router.delete("/users/:id", deleteUser);
router.get("/courses", getAllCourses);
router.get("/certificates", getAllCertificates);
router.patch("/certificates/:id/status", updateCertificateStatus);
router.get("/reviews", getAllReviews);
router.delete("/reviews/:id", deleteReviewAdmin);

module.exports = router;
