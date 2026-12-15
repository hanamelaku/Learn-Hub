const express = require("express");
const router = express.Router();

const {
    register,
    login,
    googleAuth,
    linkGoogleAccount,
    getGoogleAuthConfig
} = require("../controllers/authController");

router.post("/register", register);
router.post("/login", login);
router.get("/google/config", getGoogleAuthConfig);
router.post("/google", googleAuth);
router.post("/google/link", linkGoogleAccount);

module.exports = router;
