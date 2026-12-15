const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

const {
    getSmtpConfig,
    verifySmtpConnection,
    sendSmtpTestEmail
} = require("../utils/emailService");

const main = async () => {
    const cfg = getSmtpConfig();
    if (!cfg.configured) {
        console.error(
            "SMTP is not yet configured in server/.env. Replace the placeholder SMTP_USER and SMTP_PASS values with your Gmail address and 16-character Google App Password."
        );
        process.exit(1);
    }

    console.log(
        `Verifying SMTP connection to ${cfg.host}:${cfg.port} (secure=${cfg.secure}, user=${cfg.user})...`
    );
    await verifySmtpConnection();
    console.log("SMTP handshake & authentication succeeded.");

    const targetEmail = process.argv[2];
    if (targetEmail) {
        const result = await sendSmtpTestEmail(targetEmail);
        console.log("SMTP sendMail() result:", {
            recipient: result.recipient,
            messageId: result.messageId,
            accepted: result.accepted,
            rejected: result.rejected,
            response: result.response
        });
    } else {
        console.log(
            "Connection check passed. Pass a recipient email to send a real test message, e.g.: npm run test:smtp -- your-email@gmail.com"
        );
    }
};

main().catch((err) => {
    console.error("SMTP verification failed:", err.userMessage || err.message);
    if (err.message && err.userMessage && err.message !== err.userMessage) {
        console.error("Diagnostic detail:", err.message);
    }
    process.exit(1);
});
