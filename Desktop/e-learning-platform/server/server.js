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

const normalizeOrigin = (value) => String(value || "").trim().replace(/\/+$/, "");

const parseAllowedOrigins = () => {
    const rawList = [process.env.CLIENT_URL, process.env.CORS_ORIGINS]
        .filter(Boolean)
        .join(",")
        .split(",")
        .map(normalizeOrigin)
        .filter(Boolean);

    if (rawList.length === 0) {
        return ["http://localhost:5173"];
    }
    return Array.from(new Set(rawList));
};

const allowedOrigins = parseAllowedOrigins();

app.use(cors({
    origin: (origin, callback) => {
        // Allow server-to-server / health-check requests that do not carry an Origin header
        if (!origin) {
            return callback(null, true);
        }
        const cleanOrigin = normalizeOrigin(origin);
        if (allowedOrigins.includes(cleanOrigin)) {
            return callback(null, true);
        }
        return callback(null, false);
    },
    credentials: true,
    exposedHeaders: ["Content-Disposition", "Content-Type", "Content-Length"]
}));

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
    db.query("SELECT 1")
        .then(() => {
            console.log("MySQL database pool ready.");
        })
        .catch((dbErr) => {
            console.error("Initial MySQL connection warning:", dbErr.message);
        });
});

module.exports = { app, server };
