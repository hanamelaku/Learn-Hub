const express = require("express");
const router = express.Router();

const {
    issueCertificate,
    getMyCertificates,
    downloadCertificatePdf,
    verifyCertificate
} = require("../controllers/certificateController");

const { authenticateToken } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

// Student requests a certificate
router.post(
    "/issue/:courseId",
    authenticateToken,
    authorizeRoles("student"),
    issueCertificate
);

// Student retrieves their certificates
router.get(
    "/mine",
    authenticateToken,
    authorizeRoles("student"),
    getMyCertificates
);

// Student or admin downloads certificate PDF
router.get(
    "/:id/download",
    authenticateToken,
    authorizeRoles("student", "admin"),
    downloadCertificatePdf
);

// Anyone can verify a certificate
router.get(
    "/verify/:code",
    verifyCertificate
);

module.exports = router;
