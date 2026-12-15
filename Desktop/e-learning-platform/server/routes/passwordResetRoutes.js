const express = require("express");
const router = express.Router();

const {
    requestPasswordReset,
    verifyPasswordResetOtp,
    resetPassword
} = require("../controllers/passwordResetController");
const { createRateLimiter } = require("../utils/rateLimiter");

const requestOtpIpLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    maxRequests: 15,
    keyFn: (req) => `req:${req.ip}`,
    message: "Too many password reset requests from your network. Please try again later."
});

const verifyOtpLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    maxRequests: 15,
    keyFn: (req) => `verify:${req.ip}:${String(req.body?.email || "").trim().toLowerCase()}`,
    message: "Too many verification attempts. Please wait before trying again."
});

const resetCompleteLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    maxRequests: 10,
    keyFn: (req) => `reset:${req.ip}`,
    message: "Too many password reset attempts. Please wait before trying again."
});

// Step 1 & 2: Request OTP verification email
router.post("/request", requestOtpIpLimiter, requestPasswordReset);

// Step 3 & 4: Verify 6-digit OTP and issue single-use reset authorization
router.post("/verify-otp", verifyOtpLimiter, verifyPasswordResetOtp);

// Step 5 & 6: Complete password reset using verified single-use authorization
router.post("/reset", resetCompleteLimiter, resetPassword);

module.exports = router;
