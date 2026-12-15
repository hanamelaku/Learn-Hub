import api from "./api";
import { downloadAuthenticatedPdf } from "../utils/pdfDownload";

const getMyCertificates = async () => {
    const response = await api.get("/certificates/mine");
    return response.data;
};

const requestCertificate = async (courseId) => {
    const response = await api.post(`/certificates/issue/${courseId}`);
    return response.data;
};

const downloadCertificate = async (certificateId, certificateCode) => {
    const safeCode = String(certificateCode || certificateId || "certificate").replace(/[^A-Za-z0-9_-]/g, "");
    return downloadAuthenticatedPdf(
        `/certificates/${certificateId}/download`,
        `LearnHub-Certificate-${safeCode}.pdf`
    );
};

const verifyCertificate = async (code) => {
    const response = await api.get(`/certificates/verify/${encodeURIComponent(code)}`);
    return response.data;
};

const certificateService = {
    getMyCertificates,
    requestCertificate,
    downloadCertificate,
    verifyCertificate
};

export default certificateService;
