const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, ".env") });

const express = require("express");
const cors = require("cors");
const db = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const protectedRoutes = require("./routes/protectedRoutes");
const roleRoutes = require("./routes/roleRoutes");
const courseRoutes = require("./routes/courseRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const moduleRoutes = require("./routes/moduleRoutes");
const lessonRoutes = require("./routes/lessonRoutes");
const enrollmentRoutes = require("./routes/enrollmentRoutes");
const progressRoutes = require("./routes/porgressRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const quizRoutes = require("./routes/quizRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const profileRoutes = require("./routes/profileRoutes");
const passwordResetRoutes = require("./routes/passwordResetRoutes");
const exerciseRoutes = require("./routes/exerciseRoutes");
const certificateRoutes = require("./routes/certificateRoutes");
const adminRoutes = require("./routes/adminRoutes");

const app = express();

// Trust the first proxy hop (e.g., Render load balancer) so req.ip & rate limiters work accurately
app.set("trust proxy", 1);

const DEV_LOCAL_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173"
];

const normalizeOrigin = (value) => {
    const cleaned = String(value || "")
        .trim()
        .replace(/^['"]|['"]$/g, "")
        .replace(/\/+$/, "");
    if (!cleaned) return "";
    const withScheme =
        /^https?:\/\//i.test(cleaned)
            ? cleaned
            : /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(cleaned)
              ? `http://${cleaned}`
              : `https://${cleaned}`;
    try {
        return new URL(withScheme).origin;
    } catch {
        return withScheme;
    }
};

const parseAllowedOrigins = () => {
    const envOrigins = [
        process.env.CLIENT_URL,
        process.env.FRONTEND_URL,
        process.env.CORS_ORIGINS
    ]
        .filter(Boolean)
        .join(",")
        .split(/[\s,;]+/)
        .map(normalizeOrigin)
        .filter(Boolean);

    return Array.from(new Set([...DEV_LOCAL_ORIGINS, ...envOrigins]));
};

const allowedOrigins = parseAllowedOrigins();
const vercelProjectSlug = String(process.env.CORS_VERCEL_PROJECT || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "");

const isOriginAllowed = (origin) => {
    const cleanOrigin = normalizeOrigin(origin);
    if (!cleanOrigin) return false;
    if (allowedOrigins.includes(cleanOrigin)) return true;

    if (vercelProjectSlug) {
        const escapedSlug = vercelProjectSlug.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const vercelPreviewPattern = new RegExp(`^https://${escapedSlug}(?:-[a-z0-9-]+)?\\.vercel\\.app$`, "i");
        if (vercelPreviewPattern.test(cleanOrigin)) {
            return true;
        }
    }

    return false;
};

const corsOptions = {
    origin: (origin, callback) => {
        // Allow server-to-server / health-check requests that do not carry an Origin header
        if (!origin) {
            return callback(null, true);
        }
        if (isOriginAllowed(origin)) {
            return callback(null, true);
        }
        console.warn("CORS denied request from origin:", normalizeOrigin(origin));
        return callback(null, false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
    exposedHeaders: ["Content-Disposition", "Content-Type", "Content-Length"],
    optionsSuccessStatus: 204
};

app.use(cors(corsOptions));
// Handle OPTIONS preflight requests cleanly across all routes in Express 5
app.options(/.*/, cors(corsOptions));

app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/protected", protectedRoutes);
app.use("/api/roles", roleRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/modules", moduleRoutes);
app.use("/api/lessons", lessonRoutes);
app.use("/api/enrollments", enrollmentRoutes);
app.use("/api/progress", progressRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/quizzes", quizRoutes);
app.use("/api/exercises", exerciseRoutes);
app.use("/api/certificates", certificateRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/password-reset", passwordResetRoutes);
app.use("/api/admin", adminRoutes);

// Welcome route
app.get("/", (req, res) => {
    res.json({
        message: "E-learning API is running successfully!"
    });
});

app.get("/api/health", async (req, res) => {
    try {
        const [rows] = await db.query("SELECT 1 AS result");

        res.json({
            message: "API and database connected successfully!",
            database: rows[0].result
        });
    } catch (error) {
        console.error("Database error:", error.message);

        res.status(500).json({
            message: "Database connection failed."
        });
    }
});

// Ensure unhandled route/JSON errors still return structured JSON with CORS headers intact
app.use((err, req, res, next) => {
    console.error("Unhandled Express error:", err.message);
    if (res.headersSent) {
        return next(err);
    }
    return res.status(err.status || 500).json({
        message: err.message || "Internal server error."
    });
});

const PORT = Number(process.env.PORT) || 5000;
const HOST = process.env.HOST || "0.0.0.0";

// In Express 5, app.listen passes server bind errors (such as EADDRINUSE) to its callback.
// Always check `err` so failed binds report clearly and never exit silently with code 0.
const server = app.listen(PORT, HOST, (err) => {
    if (err) {
        if (err.code === "EADDRINUSE") {
            console.error(
                `Failed to start server: port ${PORT} is already in use by another process.`
            );
        } else {
            console.error("Failed to start server:", err.message);
        }
        process.exit(1);
    }

    console.log(`Server running on http://${HOST}:${PORT}`);
    console.log("CORS allowed origins:", allowedOrigins.join(", "));
    db.query("SELECT 1")
        .then(() => {
            console.log("MySQL database pool ready.");
        })
        .catch((dbErr) => {
            console.error("Initial MySQL connection warning:", dbErr.message);
        });
});

module.exports = { app, server };
