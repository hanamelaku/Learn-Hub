const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");
const nodemailer = require("nodemailer");

const SERVER_ENV_PATH = path.resolve(__dirname, "../.env");
let lastEnvMtimeMs = 0;
let lastParsedEnv = {};

// Sync keys modified in server/.env after process startup without clobbering explicit external env overrides
const syncServerEnvIfUpdated = () => {
    try {
        if (!fs.existsSync(SERVER_ENV_PATH)) return;
        const stat = fs.statSync(SERVER_ENV_PATH);
        if (stat.mtimeMs <= lastEnvMtimeMs) return;

        const parsed = dotenv.parse(fs.readFileSync(SERVER_ENV_PATH, "utf8"));
        const isFirstLoad = lastEnvMtimeMs === 0;
        lastEnvMtimeMs = stat.mtimeMs;

        for (const [key, val] of Object.entries(parsed)) {
            if (!key.startsWith("SMTP_")) continue;
            const currentVal = process.env[key];
            const prevFileVal = lastParsedEnv[key];

            if (isFirstLoad) {
                if (currentVal === undefined) {
                    process.env[key] = val;
                }
            } else if (currentVal === undefined || currentVal === prevFileVal) {
                process.env[key] = val;
            }
        }
        lastParsedEnv = parsed;
    } catch {
        // Ignore transient read issues while .env is being saved
    }
};

const PLACEHOLDER_VALUES = new Set([
    "",
    "your_smtp_host",
    "your_smtp_user",
    "your_smtp_pass",
    "your_smtp_email@example.com",
    "your_smtp_app_password",
    "your-email@gmail.com",
    "your-app-password"
]);

const cleanEnv = (value) =>
    String(value || "")
        .trim()
        .replace(/^['"]|['"]$/g, "");

const isPlaceholderValue = (value) => {
    const normalized = cleanEnv(value).toLowerCase();
    return PLACEHOLDER_VALUES.has(normalized);
};

const getSmtpConfig = () => {
    syncServerEnvIfUpdated();

    const host = cleanEnv(process.env.SMTP_HOST);
    const port = Number(cleanEnv(process.env.SMTP_PORT) || 465);
    const secureRaw = cleanEnv(process.env.SMTP_SECURE).toLowerCase();
    const secure = secureRaw ? secureRaw === "true" : port === 465;
    const user = cleanEnv(process.env.SMTP_USER);
    let pass = cleanEnv(process.env.SMTP_PASS);
    // Google displays 16-char App Passwords in 4-char space-separated groups; normalize safely for Gmail SMTP
    if (host.toLowerCase().includes("gmail.com") && /^[a-z0-9]{4}(?:\s+[a-z0-9]{4}){3}$/i.test(pass)) {
        pass = pass.replace(/\s+/g, "");
    }
    const rawFrom = cleanEnv(process.env.SMTP_FROM);
    const hasPlaceholderFrom =
        !rawFrom ||
        isPlaceholderValue(rawFrom) ||
        rawFrom.toLowerCase().includes("your_smtp_email@example.com") ||
        rawFrom.toLowerCase().includes("your-email@gmail.com") ||
        rawFrom.toLowerCase().includes("your.learnhub.support1@gmail.com");
    const from = !hasPlaceholderFrom
        ? rawFrom
        : user
          ? `LearnHub Support <${user}>`
          : "LearnHub Support <no-reply@learnhub.local>";
    const rejectUnauthorized = cleanEnv(process.env.SMTP_TLS_REJECT_UNAUTHORIZED) !== "false";

    const isLocalHost = host === "localhost" || host === "127.0.0.1";
    const hasValidRemoteAuth =
        Boolean(user && pass) && !isPlaceholderValue(user) && !isPlaceholderValue(pass);
    const configured =
        Boolean(host) &&
        !isPlaceholderValue(host) &&
        Number.isInteger(port) &&
        port > 0 &&
        (hasValidRemoteAuth || isLocalHost);

    return {
        configured,
        isLocalHost,
        host,
        port,
        secure,
        user,
        pass,
        from,
        rejectUnauthorized
    };
};

const isEmailServiceConfigured = () => getSmtpConfig().configured;

const escapeHtml = (str) =>
    String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

const buildPasswordResetOtpEmail = ({ name, otp, expiresMinutes = 5 }) => {
    const safeName = escapeHtml(name || "Learner");
    const safeOtp = escapeHtml(otp);
    const subject = "LearnHub Password Reset Verification Code";

    const text = [
        `Hello ${name || "Learner"},`,
        "",
        "We received a request to reset your LearnHub account password.",
        `Your 6-digit verification code is: ${otp}`,
        "",
        `This code will expire in ${expiresMinutes} minutes and can only be used once.`,
        "",
        "Security Warning: If you did not request a password reset, please ignore this email and do not share this code with anyone. Your current password remains unchanged.",
        "",
        "— LearnHub Interactive E-Learning Platform"
    ].join("\n");

    const html = `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /></head>
<body style="margin:0;padding:0;background:#F8FAFC;font-family:'Segoe UI',Arial,sans-serif;color:#0F172A;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width:560px;background:#FFFFFF;border-radius:14px;overflow:hidden;border:1px solid #E2E8F0;">
          <tr>
            <td style="background:#07172D;padding:24px 28px;border-bottom:4px solid #FACC15;">
              <p style="margin:0;font-size:20px;font-weight:800;color:#FFFFFF;letter-spacing:-0.3px;">
                Learn<span style="color:#FACC15;">Hub</span>
              </p>
              <p style="margin:4px 0 0;font-size:12px;color:#CBD5E1;">
                Interactive E-Learning Platform · Account Security
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <h1 style="margin:0 0 12px;font-size:20px;font-weight:700;color:#07172D;">
                Password Reset Verification Code
              </h1>
              <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#334155;">
                Hello ${safeName},<br/>
                Enter the verification code below on LearnHub to confirm your email ownership before choosing a new password.
              </p>

              <div style="margin:22px 0;padding:18px;background:#0B1F3A;border-radius:10px;text-align:center;">
                <p style="margin:0 0 6px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1.4px;color:#FACC15;">
                  One-Time Verification Code
                </p>
                <p style="margin:0;font-family:'Courier New',monospace;font-size:32px;font-weight:800;letter-spacing:8px;color:#FFFFFF;">
                  ${safeOtp}
                </p>
              </div>

              <p style="margin:0 0 14px;font-size:13px;font-weight:600;color:#0F172A;">
                This verification code expires in ${expiresMinutes} minutes and allows at most 5 attempts.
              </p>

              <div style="margin-top:18px;padding:14px 16px;background:#FEF2F2;border:1px solid #FECACA;border-radius:8px;">
                <p style="margin:0;font-size:12px;line-height:1.5;color:#991B1B;">
                  <strong>Security Notice:</strong> If you did not request a password reset, you can safely ignore this email. Never share this code with anyone — LearnHub staff will never ask for your verification code.
                </p>
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 28px;background:#F8FAFC;border-top:1px solid #E2E8F0;font-size:11px;color:#64748B;text-align:center;">
              LearnHub Interactive E-Learning Platform · Automated Security Notification
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`.trim();

    return { subject, text, html };
};

const createConfiguredTransporter = () => {
    const cfg = getSmtpConfig();
    if (!cfg.configured) {
        const err = new Error(
            "Email service is not configured on the server. Configure SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASS in server/.env."
        );
        err.statusCode = 503;
        throw err;
    }

    const transportOptions = {
        host: cfg.host,
        port: cfg.port,
        secure: cfg.secure
    };

    if (cfg.user && cfg.pass) {
        transportOptions.auth = { user: cfg.user, pass: cfg.pass };
    }

    // Never add requireTLS when using implicit TLS on port 465
    if (cfg.port !== 465 && !cfg.secure && !cfg.isLocalHost) {
        transportOptions.requireTLS = true;
    }

    if (!cfg.rejectUnauthorized) {
        transportOptions.tls = { rejectUnauthorized: false };
    }

    return {
        cfg,
        transporter: nodemailer.createTransport(transportOptions)
    };
};

const formatSmtpDeliveryError = (err) => {
    const rawDetail =
        err?.message ||
        (Array.isArray(err?.errors)
            ? err.errors.map((e) => e?.message || e?.code).filter(Boolean).join("; ")
            : "") ||
        err?.code ||
        "Unknown SMTP error";

    if (err?.statusCode === 503) {
        return {
            statusCode: 503,
            errorType: "CONFIG_MISSING",
            userMessage: err.message,
            logDetail: err.message
        };
    }

    const code = String(err?.code || "").toUpperCase();
    const responseCode = Number(err?.responseCode || 0);
    const diagnostics = {
        smtpCode: code || null,
        responseCode: responseCode || null,
        command: err?.command ? String(err.command) : null,
        smtpResponse: err?.response ? String(err.response).slice(0, 240) : null
    };

    // 1. Sender SMTP authentication failure (SMTP_USER / SMTP_PASS)
    if (code === "EAUTH" || responseCode === 535 || responseCode === 534 || responseCode === 530) {
        return {
            statusCode: 502,
            errorType: "SMTP_AUTH_ERROR",
            diagnostics: { errorType: "SMTP_AUTH_ERROR", ...diagnostics },
            userMessage:
                "Gmail SMTP authentication failed. Verify SMTP_USER and use a valid 16-character Google App Password for SMTP_PASS in server/.env.",
            logDetail: `SMTP auth error (${code || responseCode || "EAUTH"})`
        };
    }

    // 2. Recipient-level rejection (distinct from sender Gmail authentication)
    if (
        code === "EENVELOPE" ||
        (responseCode >= 550 && responseCode <= 553) ||
        (Array.isArray(err?.rejected) && err.rejected.length > 0)
    ) {
        return {
            statusCode: 502,
            errorType: "RECIPIENT_ERROR",
            diagnostics: { errorType: "RECIPIENT_ERROR", ...diagnostics },
            userMessage:
                "The verification email could not be delivered to the recipient address. Please confirm the email address is valid and can receive mail.",
            logDetail: `SMTP recipient error (${code || responseCode})`
        };
    }

    // 3. TLS / STARTTLS certificate negotiation failure
    if (
        code.startsWith("ERR_TLS") ||
        code.startsWith("CERT_") ||
        code === "UNABLE_TO_VERIFY_LEAF_SIGNATURE" ||
        code === "SELF_SIGNED_CERT_IN_CHAIN"
    ) {
        return {
            statusCode: 502,
            errorType: "TLS_ERROR",
            diagnostics: { errorType: "TLS_ERROR", ...diagnostics },
            userMessage:
                "Secure TLS handshake with the SMTP server failed. Check SMTP_PORT and SMTP_SECURE in server/.env.",
            logDetail: `SMTP TLS error (${code}): ${rawDetail}`
        };
    }

    // 4. Network / DNS / Firewall / Timeout error
    if (
        code === "ESOCKET" ||
        code === "ECONNREFUSED" ||
        code === "ENETUNREACH" ||
        code === "ETIMEDOUT" ||
        code === "EHOSTUNREACH" ||
        code === "ENOTFOUND" ||
        code === "EAI_AGAIN" ||
        code === "ECONNRESET" ||
        err?.name === "AggregateError"
    ) {
        return {
            statusCode: 502,
            errorType: "NETWORK_ERROR",
            diagnostics: { errorType: "NETWORK_ERROR", ...diagnostics },
            userMessage:
                "Unable to connect to the configured SMTP mail server. Check internet connectivity, hotspot/Wi-Fi restrictions, or SMTP_PORT settings.",
            logDetail: `SMTP connection error: ${rawDetail}`
        };
    }

    // 5. Other SMTP delivery failures
    return {
        statusCode: 502,
        errorType: "DELIVERY_ERROR",
        diagnostics: { errorType: "DELIVERY_ERROR", ...diagnostics },
        userMessage: "Failed to deliver verification email via SMTP. Please check server email settings and try again.",
        logDetail: `SMTP delivery error (${code || "unknown"}): ${rawDetail}`
    };
};

const verifySmtpConnection = async () => {
    const { cfg, transporter } = createConfiguredTransporter();
    try {
        await transporter.verify();
    } catch (err) {
        const formatted = formatSmtpDeliveryError(err);
        const wrapped = new Error(formatted.logDetail);
        wrapped.statusCode = formatted.statusCode;
        wrapped.userMessage = formatted.userMessage;
        wrapped.diagnostics = formatted.diagnostics;
        throw wrapped;
    }
    return {
        host: cfg.host,
        port: cfg.port,
        secure: cfg.secure,
        from: cfg.from,
        user: cfg.user
    };
};

const sendPasswordResetOtpEmail = async ({ to, name, otp, expiresMinutes = 5 }) => {
    const { cfg, transporter } = createConfiguredTransporter();
    const emailPayload = buildPasswordResetOtpEmail({ name, otp, expiresMinutes });

    try {
        const info = await transporter.sendMail({
            from: cfg.from,
            to,
            subject: emailPayload.subject,
            text: emailPayload.text,
            html: emailPayload.html
        });

        const accepted = Array.isArray(info?.accepted) ? info.accepted.map(String) : [];
        const rejected = Array.isArray(info?.rejected) ? info.rejected.map(String) : [];

        if (!info?.messageId || rejected.length > 0 || accepted.length === 0) {
            const envelopeErr = new Error("SMTP server did not accept the recipient for delivery.");
            envelopeErr.code = "EENVELOPE";
            envelopeErr.rejected = rejected;
            envelopeErr.response = info?.response || "";
            throw envelopeErr;
        }

        return {
            messageId: info.messageId,
            accepted,
            rejected,
            response: info.response || ""
        };
    } catch (err) {
        const formatted = formatSmtpDeliveryError(err);
        const wrapped = new Error(formatted.userMessage);
        wrapped.statusCode = formatted.statusCode;
        wrapped.logDetail = formatted.logDetail;
        wrapped.diagnostics = formatted.diagnostics;
        throw wrapped;
    }
};

const sendSmtpTestEmail = async (to) => {
    const { cfg, transporter } = createConfiguredTransporter();
    const recipient = cleanEnv(to) || cfg.user;
    if (!recipient) {
        throw new Error("A target email address is required to send a test email.");
    }

    try {
        const info = await transporter.sendMail({
            from: cfg.from,
            to: recipient,
            subject: "LearnHub SMTP Configuration Test",
            text: [
                "Hello,",
                "",
                "This is a test email verifying that your LearnHub SMTP configuration is working correctly.",
                "",
                "— LearnHub Security"
            ].join("\n")
        });

        return {
            messageId: info.messageId,
            accepted: Array.isArray(info.accepted) ? info.accepted : [],
            rejected: Array.isArray(info.rejected) ? info.rejected : [],
            response: info.response || "",
            recipient,
            host: cfg.host,
            port: cfg.port
        };
    } catch (err) {
        const formatted = formatSmtpDeliveryError(err);
        const wrapped = new Error(formatted.logDetail);
        wrapped.statusCode = formatted.statusCode;
        wrapped.userMessage = formatted.userMessage;
        throw wrapped;
    }
};

module.exports = {
    getSmtpConfig,
    isEmailServiceConfigured,
    buildPasswordResetOtpEmail,
    formatSmtpDeliveryError,
    verifySmtpConnection,
    sendPasswordResetOtpEmail,
    sendSmtpTestEmail
};
