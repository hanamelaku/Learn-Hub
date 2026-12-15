const fs = require("fs");
const mysql = require("mysql2/promise");

const parseBool = (value) => String(value || "").trim().toLowerCase();

const buildSslConfig = () => {
    const host = String(process.env.DB_HOST || "").trim().toLowerCase();
    const port = Number(process.env.DB_PORT || 3306);
    const dbSslFlag = parseBool(process.env.DB_SSL);

    if (dbSslFlag === "false" || dbSslFlag === "0") {
        return undefined;
    }

    const requiresTidbTls =
        dbSslFlag === "true" ||
        dbSslFlag === "1" ||
        port === 4000 ||
        host.includes("tidbcloud.com");

    if (!requiresTidbTls) {
        return undefined;
    }

    const sslConfig = {
        minVersion: "TLSv1.2",
        rejectUnauthorized: parseBool(process.env.DB_SSL_REJECT_UNAUTHORIZED) !== "false"
    };

    if (process.env.DB_SSL_CA) {
        sslConfig.ca = process.env.DB_SSL_CA.replace(/\\n/g, "\n");
    } else if (process.env.DB_SSL_CA_PATH && fs.existsSync(process.env.DB_SSL_CA_PATH)) {
        sslConfig.ca = fs.readFileSync(process.env.DB_SSL_CA_PATH, "utf8");
    }

    return sslConfig;
};

const dbConfig = {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: buildSslConfig(),

    waitForConnections: true,
    connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 10),
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0
};

const db = mysql.createPool(dbConfig);

module.exports = db;
