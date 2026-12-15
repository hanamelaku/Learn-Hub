const jwt = require("jsonwebtoken");
const db = require("../config/db");

const validateTokenSession = async (decoded) => {
    if (!decoded || !decoded.id) return false;
    const [rows] = await db.execute(
        "SELECT id, token_version FROM users WHERE id = ?",
        [decoded.id]
    );
    if (rows.length === 0) return false;

    const currentVersion = Number(rows[0].token_version ?? 1);
    if (decoded.tv !== undefined) {
        return Number(decoded.tv) === currentVersion;
    }
    // Tokens issued before token_version existed remain valid until a password reset bumps version > 1
    return currentVersion <= 1;
};

const authenticateToken = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                message: "Access denied. Please log in."
            });
        }

        const token = authHeader.split(" ")[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const sessionValid = await validateTokenSession(decoded);
        if (!sessionValid) {
            return res.status(401).json({
                message: "Your session is no longer valid. Please log in again."
            });
        }

        req.user = decoded;
        return next();
    } catch (error) {
        if (error.name === "TokenExpiredError") {
            return res.status(401).json({
                message: "Your session has expired. Please log in again."
            });
        }

        return res.status(401).json({
            message: "Invalid authentication token."
        });
    }
};

const optionalAuthenticateToken = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return next();
        }
        const token = authHeader.split(" ")[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (await validateTokenSession(decoded)) {
            req.user = decoded;
        }
    } catch {
        // Ignore invalid/expired optional token on public routes
    }
    return next();
};

module.exports = { authenticateToken, optionalAuthenticateToken };
