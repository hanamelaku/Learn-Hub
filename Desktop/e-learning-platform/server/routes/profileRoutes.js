
const express = require("express");
const router = express.Router();

const {
    getMyProfile,
    updateMyProfile,
    changePassword
} = require("../controllers/profileController");

const { authenticateToken } = require("../middleware/authMiddleware");

router.get("/me", authenticateToken, getMyProfile);

router.put("/me", authenticateToken, updateMyProfile);

router.patch("/change-password", authenticateToken, changePassword);

module.exports = router;
