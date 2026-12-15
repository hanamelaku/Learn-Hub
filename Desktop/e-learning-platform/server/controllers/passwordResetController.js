const crypto = require("crypto");
const db = require("../config/db");
const { validatePasswordStrength, hashPassword } = require("../utils/passwordPolicy");
const {
    isEmailServiceConfigured,
    verifySmtpConnection,
    sendPasswordResetOtpEmail
} = require("../utils/emailService");

const OTP_EXPIRES_MINUTES = 5;
const OTP_MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_SECONDS = 60;
const AUTH_TOKEN_EXPIRES_MINUTES = 10;
const GENERIC_REQUEST_MESSAGE =
    "If an account exists with this email address, a verification code will be sent.";

// Track 60-second resend cooldown per email uniformly (prevents email enumeration via cooldown timing)
const emailCooldowns = new Map();

const getHmacSecret = () => {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error("JWT_SECRET is not configured on the server.");
    }
    return secret;
};

const computeHmacHex = (value) =>
    crypto.createHmac("sha256", getHmacSecret()).update(String(value)).digest("hex");

const createSaltedOtpHash = (userId, otp) => {
    const salt = crypto.randomBytes(8).toString("hex");
    const hmac = computeHmacHex(`${userId}:password_reset_otp:${salt}:${otp}`);
    return `${salt}:${hmac}`;
};

const verifySaltedOtpHash = (userId, candidateOtp, storedValue) => {
    const parts = String(storedValue || "").split(":");
    if (parts.length !== 2) return false;
    const [salt, storedHmac] = parts;
    const expectedHmac = computeHmacHex(`${userId}:password_reset_otp:${salt}:${candidateOtp}`);
    const a = Buffer.from(storedHmac, "hex");
    const b = Buffer.from(expectedHmac, "hex");
    if (a.length !== b.length || a.length === 0) return false;
    return crypto.timingSafeEqual(a, b);
};

const hashResetAuthToken = (token) =>
    computeHmacHex(`password_reset_auth:${String(token || "")}`);

// STEP 1 & 2: Request Password Reset -> Send 6-digit OTP via Email (never exposes OTP/tokens)
const requestPasswordReset = async (req, res) => {
    try {
        const rawEmail = req.body?.email;
        const cleanEmail = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";

        if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            return res.status(400).json({
                message: "Please enter a valid registered email address."
            });
        }

        if (!isEmailServiceConfigured()) {
            return res.status(503).json({
                message:
                    "Email verification service is not configured on the server. Please configure SMTP settings in server/.env."
            });
        }

        const now = Date.now();
        const lastSentMs = emailCooldowns.get(cleanEmail) || 0;
        const elapsedSec = Math.floor((now - lastSentMs) / 1000);
        if (lastSentMs > 0 && elapsedSec < RESEND_COOLDOWN_SECONDS) {
            const retryAfterSeconds = RESEND_COOLDOWN_SECONDS - elapsedSec;
            res.setHeader("Retry-After", String(retryAfterSeconds));
            return res.status(429).json({
                message: `Please wait ${retryAfterSeconds} seconds before requesting another verification code.`,
                retryAfterSeconds
            });
        }

        const [users] = await db.query(
            "SELECT id, name, email FROM users WHERE email = ? LIMIT 1",
            [cleanEmail]
        );

        // Always verify SMTP works before returning generic 200 for unregistered emails so broken SMTP is never masked
        if (users.length === 0) {
            try {
                await verifySmtpConnection();
            } catch (smtpErr) {
                const err = new Error(smtpErr.userMessage || smtpErr.message);
                err.statusCode = smtpErr.statusCode || 502;
                err.logDetail = smtpErr.message;
                err.diagnostics = smtpErr.diagnostics;
                throw err;
            }
            emailCooldowns.set(cleanEmail, Date.now());
            return res.status(200).json({
                message: GENERIC_REQUEST_MESSAGE,
                emailAccepted: true,
                expiresInSeconds: OTP_EXPIRES_MINUTES * 60,
                resendCooldownSeconds: RESEND_COOLDOWN_SECONDS
            });
        }

        const user = users[0];
        const otp = crypto.randomInt(100000, 1000000).toString();
        const tokenHash = createSaltedOtpHash(user.id, otp);

        const connection = await db.getConnection();
        try {
            await connection.beginTransaction();

            // Invalidate all outstanding unconsumed OTPs and reset authorizations for this user
            await connection.query(
                `UPDATE password_reset_tokens
                 SET used_at = NOW()
                 WHERE user_id = ? AND used_at IS NULL`,
                [user.id]
            );

            await connection.query(
                `INSERT INTO password_reset_tokens
                 (user_id, purpose, token_hash, expires_at, attempts, max_attempts)
                 VALUES (?, 'password_reset_otp', ?, DATE_ADD(NOW(), INTERVAL ? MINUTE), 0, ?)`,
                [user.id, tokenHash, OTP_EXPIRES_MINUTES, OTP_MAX_ATTEMPTS]
            );

            const mailResult = await sendPasswordResetOtpEmail({
                to: user.email,
                name: user.name,
                otp,
                expiresMinutes: OTP_EXPIRES_MINUTES
            });

            if (!mailResult?.messageId || !Array.isArray(mailResult.accepted) || mailResult.accepted.length === 0) {
                const err = new Error("SMTP server did not accept the verification email for delivery.");
                err.statusCode = 502;
                throw err;
            }

            await connection.commit();
            emailCooldowns.set(cleanEmail, Date.now());
        } catch (innerErr) {
            await connection.rollback();
            throw innerErr;
        } finally {
            connection.release();
        }

        return res.status(200).json({
            message: GENERIC_REQUEST_MESSAGE,
            emailAccepted: true,
            expiresInSeconds: OTP_EXPIRES_MINUTES * 60,
            resendCooldownSeconds: RESEND_COOLDOWN_SECONDS
        });
    } catch (error) {
        const status = error.statusCode || 500;
        console.error("Password reset request error:", error.logDetail || error.message);
        return res.status(status).json({
            message:
                status === 503 || status === 502
                    ? error.message
                    : "Unable to process password reset request right now.",
            ...(process.env.NODE_ENV !== "production" && error.diagnostics
                ? { diagnostics: error.diagnostics }
                : {})
        });
    }
};

// STEP 3 & 4: Verify 6-digit OTP -> Issue short-lived single-use reset authorization
const verifyPasswordResetOtp = async (req, res) => {
    let connection;
    try {
        const rawEmail = req.body?.email;
        const rawOtp = req.body?.otp;

        const cleanEmail = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
        const cleanOtp = typeof rawOtp === "string" ? rawOtp.replace(/\s+/g, "") : "";

        if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            return res.status(400).json({
                message: "A valid email address is required."
            });
        }

        if (!/^\d{6}$/.test(cleanOtp)) {
            return res.status(400).json({
                message: "Please enter a valid 6-digit verification code."
            });
        }

        const [users] = await db.query(
            "SELECT id FROM users WHERE email = ? LIMIT 1",
            [cleanEmail]
        );

        if (users.length === 0) {
            return res.status(400).json({
                message: "Invalid or expired verification code."
            });
        }

        const userId = users[0].id;
        connection = await db.getConnection();
        await connection.beginTransaction();

        const [otpRows] = await connection.query(
            `SELECT
                id,
                token_hash,
                attempts,
                max_attempts,
                CASE WHEN expires_at <= NOW() THEN 1 ELSE 0 END AS is_expired
             FROM password_reset_tokens
             WHERE user_id = ?
               AND purpose = 'password_reset_otp'
               AND used_at IS NULL
             ORDER BY id DESC
             LIMIT 1
             FOR UPDATE`,
            [userId]
        );

        if (otpRows.length === 0) {
            await connection.rollback();
            return res.status(400).json({
                message: "Invalid or expired verification code."
            });
        }

        const otpRecord = otpRows[0];

        if (Number(otpRecord.is_expired) === 1) {
            await connection.query(
                "UPDATE password_reset_tokens SET used_at = NOW() WHERE id = ?",
                [otpRecord.id]
            );
            await connection.commit();
            return res.status(400).json({
                message: "Your verification code has expired. Please request a new code."
            });
        }

        const maxAttempts = Number(otpRecord.max_attempts || OTP_MAX_ATTEMPTS);
        const currentAttempts = Number(otpRecord.attempts || 0);

        if (currentAttempts >= maxAttempts) {
            await connection.query(
                "UPDATE password_reset_tokens SET used_at = NOW() WHERE id = ?",
                [otpRecord.id]
            );
            await connection.commit();
            return res.status(400).json({
                message: "Maximum verification attempts exceeded. Please request a new verification code.",
                remainingAttempts: 0
            });
        }

        const isMatch = verifySaltedOtpHash(userId, cleanOtp, otpRecord.token_hash);
        if (!isMatch) {
            const nextAttempts = currentAttempts + 1;
            const exhausted = nextAttempts >= maxAttempts;
            const remainingAttempts = Math.max(0, maxAttempts - nextAttempts);

            await connection.query(
                `UPDATE password_reset_tokens
                 SET attempts = ?,
                     used_at = ${exhausted ? "NOW()" : "NULL"}
                 WHERE id = ?`,
                [nextAttempts, otpRecord.id]
            );
            await connection.commit();

            return res.status(400).json({
                message: exhausted
                    ? "Maximum incorrect attempts reached. Please request a new verification code."
                    : `Invalid verification code. ${remainingAttempts} attempt${
                          remainingAttempts === 1 ? "" : "s"
                      } remaining.`,
                remainingAttempts
            });
        }

        // Invalidate the verified OTP & any stale unconsumed reset authorizations
        await connection.query(
            `UPDATE password_reset_tokens
             SET used_at = NOW(),
                 verified_at = CASE WHEN id = ? THEN NOW() ELSE verified_at END
             WHERE user_id = ? AND used_at IS NULL`,
            [otpRecord.id, userId]
        );

        // Issue single-use CSPRNG authorization bound strictly to this user
        const resetToken = crypto.randomBytes(32).toString("hex");
        const authHash = hashResetAuthToken(resetToken);

        await connection.query(
            `INSERT INTO password_reset_tokens
             (user_id, purpose, token_hash, expires_at, verified_at)
             VALUES (?, 'password_reset_auth', ?, DATE_ADD(NOW(), INTERVAL ? MINUTE), NOW())`,
            [userId, authHash, AUTH_TOKEN_EXPIRES_MINUTES]
        );

        await connection.commit();

        return res.status(200).json({
            message: "Verification code confirmed. You may now set your new password.",
            resetToken,
            expiresInSeconds: AUTH_TOKEN_EXPIRES_MINUTES * 60
        });
    } catch (error) {
        if (connection) {
            await connection.rollback();
        }
        console.error("OTP verification error:", error.message);
        return res.status(500).json({
            message: "Unable to verify code right now."
        });
    } finally {
        if (connection) {
            connection.release();
        }
    }
};

// STEP 5 & 6: Complete Password Reset using verified single-use authorization
const resetPassword = async (req, res) => {
    let connection;
    try {
        const rawResetToken = req.body?.resetToken || req.body?.token;
        const { newPassword, confirmPassword } = req.body || {};

        if (!rawResetToken || typeof rawResetToken !== "string" || rawResetToken.trim().length < 32) {
            return res.status(400).json({
                message: "Email OTP verification is required before resetting your password."
            });
        }

        if (!newPassword || !confirmPassword) {
            return res.status(400).json({
                message: "New password and confirmation are required."
            });
        }

        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                message: "Passwords do not match."
            });
        }

        const pwdCheck = validatePasswordStrength(newPassword);
        if (!pwdCheck.valid) {
            return res.status(400).json({
                message: pwdCheck.message,
                errors: pwdCheck.failedRules
            });
        }

        const authHash = hashResetAuthToken(rawResetToken.trim());

        connection = await db.getConnection();
        await connection.beginTransaction();

        const [authRows] = await connection.query(
            `SELECT
                id,
                user_id,
                CASE WHEN expires_at <= NOW() THEN 1 ELSE 0 END AS is_expired
             FROM password_reset_tokens
             WHERE token_hash = ?
               AND purpose = 'password_reset_auth'
               AND used_at IS NULL
             LIMIT 1
             FOR UPDATE`,
            [authHash]
        );

        if (authRows.length === 0) {
            await connection.rollback();
            return res.status(400).json({
                message: "Invalid or already used reset authorization. Please restart password reset."
            });
        }

        const authRecord = authRows[0];
        if (Number(authRecord.is_expired) === 1) {
            await connection.query(
                "UPDATE password_reset_tokens SET used_at = NOW() WHERE id = ?",
                [authRecord.id]
            );
            await connection.commit();
            return res.status(400).json({
                message: "Your reset authorization has expired. Please verify a new email code."
            });
        }

        const hashedPassword = await hashPassword(newPassword);

        // Update password and bump token_version to invalidate existing active JWT sessions cleanly
        await connection.query(
            `UPDATE users
             SET password = ?,
                 token_version = token_version + 1,
                 auth_provider = CASE
                     WHEN google_id IS NOT NULL THEN 'both'
                     ELSE 'local'
                 END
             WHERE id = ?`,
            [hashedPassword, authRecord.user_id]
        );

        // Consume this authorization AND invalidate all outstanding OTP/auth records for the user
        await connection.query(
            `UPDATE password_reset_tokens
             SET used_at = COALESCE(used_at, NOW())
             WHERE user_id = ? AND used_at IS NULL`,
            [authRecord.user_id]
        );

        await connection.commit();

        return res.status(200).json({
            message: "Your password has been reset successfully. You can now log in using your new password."
        });
    } catch (error) {
        if (connection) {
            await connection.rollback();
        }
        console.error("Password reset completion error:", error.message);
        return res.status(500).json({
            message: "Unable to complete password reset right now."
        });
    } finally {
        if (connection) {
            connection.release();
        }
    }
};

module.exports = {
    requestPasswordReset,
    verifyPasswordResetOtp,
    resetPassword
};
