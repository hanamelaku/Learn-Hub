const db = require("../config/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");
const { validatePasswordStrength, hashPassword } = require("../utils/passwordPolicy");

const PLACEHOLDER_GOOGLE_CLIENT_IDS = new Set([
    "",
    "your_google_oauth_web_client_id.apps.googleusercontent.com"
]);

const getConfiguredGoogleClientId = () => {
    const raw = (process.env.GOOGLE_CLIENT_ID || "")
        .trim()
        .replace(/^['"]|['"]$/g, "");
    if (!raw || PLACEHOLDER_GOOGLE_CLIENT_IDS.has(raw)) {
        return null;
    }
    return raw;
};

const signAuthToken = (user) =>
    jwt.sign(
        {
            id: user.id,
            role: user.role,
            tv: Number(user.token_version ?? 1)
        },
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRES_IN || "1d"
        }
    );

const formatUserPayload = (user) => ({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    auth_provider: user.auth_provider || "local",
    profile_image_url: user.profile_image_url || null
});

const verifyGoogleIdToken = async (credential) => {
    const clientId = getConfiguredGoogleClientId();
    if (!clientId) {
        const err = new Error(
            "Google authentication is not configured on the server. Set GOOGLE_CLIENT_ID in server/.env."
        );
        err.statusCode = 503;
        throw err;
    }

    const client = new OAuth2Client(clientId);
    const ticket = await client.verifyIdToken({
        idToken: credential,
        audience: clientId
    });
    const payload = ticket.getPayload();

    if (!payload || !payload.sub || !payload.email) {
        const err = new Error("Invalid Google authentication payload.");
        err.statusCode = 401;
        throw err;
    }

    if (payload.email_verified !== true) {
        const err = new Error("Google account email address is not verified.");
        err.statusCode = 401;
        throw err;
    }

    return {
        googleId: payload.sub,
        email: payload.email.trim().toLowerCase(),
        name: (payload.name || payload.email.split("@")[0] || "LearnHub Student").trim().slice(0, 100),
        picture: payload.picture ? String(payload.picture).slice(0, 500) : null
    };
};

// Shared processor for verified Google identity (used by HTTP handlers and tests)
const authenticateVerifiedGoogleProfile = async (googleProfile) => {
    const { googleId, email, name, picture } = googleProfile;

    // 1. Check by verified Google subject ID first
    const [byGoogleId] = await db.execute(
        `SELECT id, name, email, role, google_id, auth_provider, profile_image_url, token_version
         FROM users
         WHERE google_id = ?`,
        [googleId]
    );

    if (byGoogleId.length > 0) {
        const user = byGoogleId[0];
        if (!user.profile_image_url && picture) {
            await db.execute("UPDATE users SET profile_image_url = ? WHERE id = ?", [picture, user.id]);
            user.profile_image_url = picture;
        }
        return {
            status: 200,
            body: {
                message: "Signed in with Google successfully!",
                isNewUser: false,
                token: signAuthToken(user),
                user: formatUserPayload(user)
            }
        };
    }

    // 2. Check for duplicate email address
    const [byEmail] = await db.execute(
        `SELECT id, name, email, password, role, google_id, auth_provider, profile_image_url
         FROM users
         WHERE email = ?`,
        [email]
    );

    if (byEmail.length > 0) {
        const existing = byEmail[0];

        if (existing.google_id && existing.google_id !== googleId) {
            return {
                status: 409,
                body: {
                    code: "GOOGLE_ACCOUNT_MISMATCH",
                    message: "This email is already linked to a different Google account."
                }
            };
        }

        // Require verified ownership of the existing local account before linking
        return {
            status: 409,
            body: {
                code: "ACCOUNT_LINK_REQUIRED",
                email: existing.email,
                message:
                    "An account with this email already exists. Enter your existing password once to verify and link Google Sign-In securely."
            }
        };
    }

    // 3. Create new student user with Google identity (never assigns instructor/admin)
    const [result] = await db.execute(
        `INSERT INTO users (name, email, google_id, auth_provider, password, role, profile_image_url)
         VALUES (?, ?, ?, 'google', NULL, 'student', ?)`,
        [name, email, googleId, picture]
    );

    const newUser = {
        id: result.insertId,
        name,
        email,
        role: "student",
        auth_provider: "google",
        profile_image_url: picture,
        token_version: 1
    };

    return {
        status: 201,
        body: {
            message: "Student account created with Google successfully!",
            isNewUser: true,
            token: signAuthToken(newUser),
            user: formatUserPayload(newUser)
        }
    };
};

// Shared processor for verified linking of an existing local account to Google
const linkVerifiedGoogleProfileToLocalUser = async (googleProfile, password) => {
    const { googleId, email, picture } = googleProfile;

    if (!password) {
        return {
            status: 400,
            body: { message: "Your current account password is required to link Google Sign-In." }
        };
    }

    const [users] = await db.execute(
        `SELECT id, name, email, password, role, google_id, auth_provider, profile_image_url, token_version
         FROM users
         WHERE email = ?`,
        [email]
    );

    if (users.length === 0) {
        return {
            status: 404,
            body: { message: "No existing account was found for that email address." }
        };
    }

    const user = users[0];

    if (user.google_id && user.google_id !== googleId) {
        return {
            status: 409,
            body: { message: "This account is already linked to another Google account." }
        };
    }

    if (!user.password) {
        return {
            status: 400,
            body: { message: "This account does not have a local password to verify." }
        };
    }

    const isPasswordCorrect = await bcrypt.compare(password, user.password);
    if (!isPasswordCorrect) {
        return {
            status: 401,
            body: { message: "Incorrect password. Account linking was rejected." }
        };
    }

    const nextPicture = user.profile_image_url || picture;
    await db.execute(
        `UPDATE users
         SET google_id = ?, auth_provider = 'both', profile_image_url = COALESCE(profile_image_url, ?)
         WHERE id = ?`,
        [googleId, picture, user.id]
    );

    const linkedUser = {
        ...user,
        google_id: googleId,
        auth_provider: "both",
        profile_image_url: nextPicture
    };

    return {
        status: 200,
        body: {
            message: "Google Sign-In linked securely to your existing account!",
            token: signAuthToken(linkedUser),
            user: formatUserPayload(linkedUser)
        }
    };
};

// Public Google OAuth status check (exposes public client ID only, never secrets)
const getGoogleAuthConfig = (req, res) => {
    const clientId = getConfiguredGoogleClientId();
    return res.status(200).json({
        configured: Boolean(clientId),
        clientId
    });
};

// POST /api/auth/google
const googleAuth = async (req, res) => {
    try {
        const { credential } = req.body;
        if (!credential || typeof credential !== "string") {
            return res.status(400).json({
                message: "A valid Google ID token credential is required."
            });
        }

        const googleProfile = await verifyGoogleIdToken(credential);
        const outcome = await authenticateVerifiedGoogleProfile(googleProfile);
        return res.status(outcome.status).json(outcome.body);
    } catch (error) {
        const status = error.statusCode || 401;
        console.error("Google auth error:", error.message);
        return res.status(status).json({
            message:
                status === 503
                    ? error.message
                    : "Google authentication could not be verified. Please try again."
        });
    }
};

// POST /api/auth/google/link
const linkGoogleAccount = async (req, res) => {
    try {
        const { credential, password } = req.body;
        if (!credential || typeof credential !== "string" || !password) {
            return res.status(400).json({
                message: "Google credential and account password are required."
            });
        }

        const googleProfile = await verifyGoogleIdToken(credential);
        const outcome = await linkVerifiedGoogleProfileToLocalUser(googleProfile, password);
        return res.status(outcome.status).json(outcome.body);
    } catch (error) {
        const status = error.statusCode || 401;
        console.error("Google link error:", error.message);
        return res.status(status).json({
            message:
                status === 503
                    ? error.message
                    : "Unable to verify Google account linking."
        });
    }
};

// Register
const register = async (req, res) => {
    try {
        const { name, email, password } = req.body;
        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Name, email, and password are required."
            });
        }

        const cleanName = name.trim();
        const cleanEmail = email.trim().toLowerCase();

        if (!cleanName) {
            return res.status(400).json({
                message: "Name cannot be empty."
            });
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(cleanEmail)) {
            return res.status(400).json({
                message: "Please enter a valid email address."
            });
        }

        const pwdCheck = validatePasswordStrength(password);
        if (!pwdCheck.valid) {
            return res.status(400).json({
                message: pwdCheck.message,
                errors: pwdCheck.failedRules
            });
        }

        const [existingUsers] = await db.execute(
            "SELECT id, auth_provider FROM users WHERE email = ?",
            [cleanEmail]
        );

        if (existingUsers.length > 0) {
            return res.status(409).json({
                message:
                    existingUsers[0].auth_provider === "google"
                        ? "This email is already registered with Google. Please sign in using Continue with Google."
                        : "This email is already registered."
            });
        }

        const hashedPassword = await hashPassword(password);

        const [result] = await db.execute(
            `INSERT INTO users (name, email, auth_provider, password, role)
             VALUES (?, ?, 'local', ?, ?)`,
            [cleanName, cleanEmail, hashedPassword, "student"]
        );

        return res.status(201).json({
            message: "Student registered successfully!",
            user: {
                id: result.insertId,
                name: cleanName,
                email: cleanEmail,
                role: "student",
                auth_provider: "local"
            }
        });
    } catch (error) {
        console.error("Registration error:", error.message);

        return res.status(500).json({
            message: "An error occurred during registration."
        });
    }
};

// Login
const login = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required."
            });
        }

        const cleanEmail = email.trim().toLowerCase();
        const [users] = await db.execute(
            `SELECT id, name, email, password, role, auth_provider, profile_image_url, token_version
             FROM users
             WHERE email = ?`,
            [cleanEmail]
        );

        if (users.length === 0) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const user = users[0];

        if (!user.password) {
            return res.status(401).json({
                message:
                    "This account uses Google Sign-In. Please click 'Continue with Google' or set a password via Forgot Password."
            });
        }

        const isPasswordCorrect = await bcrypt.compare(password, user.password);

        if (!isPasswordCorrect) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        return res.status(200).json({
            message: "Login successful!",
            token: signAuthToken(user),
            user: formatUserPayload(user)
        });
    } catch (error) {
        console.error("Login error:", error.message);

        return res.status(500).json({
            message: "An error occurred during login."
        });
    }
};

module.exports = {
    register,
    login,
    googleAuth,
    linkGoogleAccount,
    getGoogleAuthConfig,
    authenticateVerifiedGoogleProfile,
    linkVerifiedGoogleProfileToLocalUser
};
