import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import {
    Award,
    LoaderCircle,
    ExternalLink,
    Download,
    GraduationCap,
    FileCheck2
} from "lucide-react";
import certificateService from "../../services/certificateService";
import { useToast } from "../../context/ToastContext";
import { PageHeader, Badge, Button, EmptyState, ErrorBanner } from "../../components/ui";

const Certificates = () => {
    const toast = useToast();
    const [certificates, setCertificates] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [downloading, setDownloading] = useState(null);

    const loadCertificates = async () => {
        try {
            const data = await certificateService.getMyCertificates();
            setCertificates(data.certificates || []);
        } catch (err) {
            setError(err.response?.data?.message || "Unable to load certificates.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadCertificates();
    }, []);

    const handleDownloadPdf = async (certificate) => {
        try {
            setDownloading(certificate.id);
            setError("");
            await certificateService.downloadCertificate(
                certificate.id,
                certificate.certificate_code
            );
            toast.success("Certificate PDF downloaded.");
        } catch (err) {
            setError(err.message || err.response?.data?.message || "Unable to download certificate PDF.");
        } finally {
            setDownloading(null);
        }
    };

    if (loading) {
        return (
            <div className="flex min-h-[50vh] items-center justify-center gap-2 text-sm text-slate-600">
                <LoaderCircle className="animate-spin text-[#0B1F3A]" size={24} />
                Loading certificates...
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#F8FAFC] pb-14">
            <PageHeader
                eyebrow="Achievements & Credentials"
                title="My Certificates"
                subtitle="Certificates are generated automatically as official A4 PDF documents as soon as you complete all requirements of a course."
            />

            <div className="mx-auto max-w-6xl space-y-5 px-3.5 sm:space-y-6 sm:px-6 lg:px-8">
                {error && <ErrorBanner message={error} />}

                {certificates.length === 0 ? (
                    <EmptyState
                        icon={Award}
                        title="No certificates earned yet"
                        description="Complete all lessons, practical coding exercises, and required quizzes in an enrolled course and your official PDF certificate will appear here automatically."
                        action={
                            <Link
                                to="/student/my-courses"
                                className="inline-flex rounded-lg bg-[#FACC15] px-5 py-2.5 text-sm font-bold text-[#07172D] hover:bg-[#FDE047]"
                            >
                                Go to My Courses
                            </Link>
                        }
                    />
                ) : (
                    <div className="grid gap-6 lg:grid-cols-2">
                        {certificates.map((certificate) => {
                            const verifyUrl = `${window.location.origin}/verify-certificate?code=${encodeURIComponent(
                                certificate.certificate_code
                            )}`;
                            const isValid = certificate.status === "valid";

                            return (
                                <article
                                    key={certificate.id}
                                    className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs"
                                >
                                    {/* Landscape Certificate Preview Frame */}
                                    <div className="border-b border-slate-200 bg-slate-100/70 p-4 sm:p-5">
                                        <div className="overflow-hidden rounded-lg border-2 border-[#07172D] bg-[#FAFBFD] shadow-xs">
                                            <div className="flex items-center justify-between border-b-2 border-[#EAB308] bg-[#07172D] px-3.5 py-2.5 text-white sm:px-5 sm:py-3">
                                                <div className="flex items-center gap-2">
                                                    <GraduationCap size={18} className="text-[#FACC15]" />
                                                    <span className="font-display text-xs font-extrabold uppercase tracking-wider">
                                                        LearnHub Platform
                                                    </span>
                                                </div>
                                                <Badge
                                                    variant={isValid ? "success" : "danger"}
                                                    className="capitalize"
                                                >
                                                    {certificate.status}
                                                </Badge>
                                            </div>

                                            <div className="px-5 py-6 text-center">
                                                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                                                    Certificate of Completion
                                                </p>
                                                <p className="mt-2.5 text-xs text-slate-500">This certifies that</p>
                                                <h2 className="mt-1 font-display text-xl font-extrabold text-[#07172D]">
                                                    {certificate.student_name || "LearnHub Student"}
                                                </h2>
                                                <div className="mx-auto my-2 h-0.5 w-28 bg-[#EAB308]" />
                                                <p className="text-xs text-slate-500">
                                                    successfully completed all course requirements for
                                                </p>
                                                <h3 className="mt-1.5 text-base font-bold text-[#0B1F3A]">
                                                    {certificate.course_title}
                                                </h3>
                                            </div>

                                            <div className="flex items-end justify-between border-t border-slate-200 bg-white px-5 py-3.5">
                                                <div className="space-y-1 text-xs text-slate-600">
                                                    <p>
                                                        Issued:{" "}
                                                        <strong className="text-[#07172D]">
                                                            {certificate.issued_at
                                                                ? new Date(certificate.issued_at).toLocaleDateString()
                                                                : "Unavailable"}
                                                        </strong>
                                                    </p>
                                                    <p>
                                                        ID:{" "}
                                                        <span className="font-mono font-bold text-[#07172D]">
                                                            {certificate.certificate_code}
                                                        </span>
                                                    </p>
                                                    <p className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                                                        <FileCheck2 size={12} className="text-emerald-600" />
                                                        Landscape A4 PDF Ready
                                                    </p>
                                                </div>
                                                <QRCodeSVG value={verifyUrl} size={58} />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Download & Verification Actions */}
                                    <div className="flex flex-wrap items-center justify-between gap-3 bg-white px-5 py-4">
                                        <Button
                                            variant="primary"
                                            size="sm"
                                            loading={downloading === certificate.id}
                                            disabled={!isValid}
                                            onClick={() => handleDownloadPdf(certificate)}
                                        >
                                            <Download size={15} />
                                            {isValid ? "Download PDF Certificate" : "Certificate Revoked"}
                                        </Button>

                                        <Link
                                            to={`/verify-certificate?code=${encodeURIComponent(
                                                certificate.certificate_code
                                            )}`}
                                            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0B1F3A] hover:text-[#1D4ED8]"
                                        >
                                            Open Verification Page
                                            <ExternalLink size={14} />
                                        </Link>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Certificates;
