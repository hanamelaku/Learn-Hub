import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Award, ShieldCheck, ShieldX, ExternalLink, RefreshCw, Download } from "lucide-react";
import adminService from "../../services/adminService";
import certificateService from "../../services/certificateService";
import { useToast } from "../../context/ToastContext";
import { PageHeader, Badge, Button, ErrorBanner } from "../../components/ui";

const AdminCertificates = () => {
    const toast = useToast();
    const [certificates, setCertificates] = useState([]);
    const [loading, setLoading] = useState(true);
    const [downloadingId, setDownloadingId] = useState(null);
    const [error, setError] = useState("");

    const loadCertificates = async () => {
        try {
            setLoading(true);
            setError("");
            const data = await adminService.getAllCertificates();
            setCertificates(data.certificates || []);
        } catch (err) {
            setError(err.response?.data?.message || "Unable to load certificate records.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadCertificates();
    }, []);

    const handleToggleStatus = async (cert) => {
        const nextStatus = cert.status === "valid" ? "revoked" : "valid";
        try {
            setError("");
            const res = await adminService.updateCertificateStatus(cert.id, nextStatus);
            toast.success(res.message || "Certificate status updated.");
            await loadCertificates();
        } catch (err) {
            setError(err.response?.data?.message || "Unable to update status.");
        }
    };

    const handleDownloadPdf = async (cert) => {
        try {
            setDownloadingId(cert.id);
            setError("");
            await certificateService.downloadCertificate(cert.id, cert.certificate_code);
            toast.success("Certificate PDF downloaded.");
        } catch (err) {
            setError(err.message || "Unable to download certificate PDF.");
        } finally {
            setDownloadingId(null);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 pb-14">
            <PageHeader
                eyebrow="Credential Registry"
                title="Certificate Records"
                subtitle="Audit issued completion certificates and revoke or reinstate credential validity."
                actions={
                    <Button variant="outline" onClick={loadCertificates} disabled={loading}>
                        <RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Refresh
                    </Button>
                }
            />

            <div className="mx-auto max-w-7xl space-y-5 px-3.5 sm:px-6 lg:px-8">
                {error && <ErrorBanner message={error} onRetry={loadCertificates} />}

                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
                                    <th className="px-5 py-3.5">Student</th>
                                    <th className="px-5 py-3.5">Course</th>
                                    <th className="px-5 py-3.5">Certificate Code</th>
                                    <th className="px-5 py-3.5">Issued</th>
                                    <th className="px-5 py-3.5">Status</th>
                                    <th className="px-5 py-3.5 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr><td colSpan={6} className="p-8 text-center text-slate-500">Loading certificates...</td></tr>
                                ) : certificates.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="p-10 text-center text-slate-500">
                                            <Award size={28} className="mx-auto mb-2 text-slate-300" />
                                            No certificates have been issued yet.
                                        </td>
                                    </tr>
                                ) : (
                                    certificates.map((cert) => (
                                        <tr key={cert.id} className="border-b border-slate-100 last:border-0">
                                            <td className="px-5 py-4">
                                                <p className="font-bold text-slate-900">{cert.student_name}</p>
                                                <p className="text-xs text-slate-500">{cert.student_email}</p>
                                            </td>
                                            <td className="px-5 py-4 font-medium text-slate-800">{cert.course_title}</td>
                                            <td className="px-5 py-4 font-mono text-xs font-bold text-slate-700">{cert.certificate_code}</td>
                                            <td className="px-5 py-4 text-xs text-slate-500">
                                                {new Date(cert.issued_at).toLocaleDateString()}
                                            </td>
                                            <td className="px-5 py-4">
                                                <Badge variant={cert.status === "valid" ? "success" : "danger"} className="capitalize">
                                                    {cert.status === "valid" ? <ShieldCheck size={12} /> : <ShieldX size={12} />}
                                                    {cert.status}
                                                </Badge>
                                            </td>
                                            <td className="px-5 py-4 text-right">
                                                <div className="inline-flex items-center gap-2">
                                                    {cert.status === "valid" && (
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            loading={downloadingId === cert.id}
                                                            onClick={() => handleDownloadPdf(cert)}
                                                        >
                                                            <Download size={12} /> PDF
                                                        </Button>
                                                    )}
                                                    <Link
                                                        to={`/verify-certificate?code=${encodeURIComponent(cert.certificate_code)}`}
                                                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-[#0B1F3A] hover:bg-amber-50"
                                                    >
                                                        Verify <ExternalLink size={12} />
                                                    </Link>
                                                    <Button
                                                        size="sm"
                                                        variant={cert.status === "valid" ? "danger" : "success"}
                                                        onClick={() => handleToggleStatus(cert)}
                                                    >
                                                        {cert.status === "valid" ? "Revoke" : "Reinstate"}
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminCertificates;
