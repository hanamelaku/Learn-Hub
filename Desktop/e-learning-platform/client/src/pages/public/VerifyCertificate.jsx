import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import {
    Award,
    Search,
    ShieldCheck,
    ShieldX,
    CalendarDays,
    UserRound,
    BookOpen,
    BadgeCheck,
    Building2
} from "lucide-react";
import certificateService from "../../services/certificateService";
import { Button, PageHeader } from "../../components/ui";

const VerifyCertificate = () => {
    const { code: paramCode } = useParams();
    const [searchParams] = useSearchParams();
    const initialCode = paramCode || searchParams.get("code") || "";

    const [code, setCode] = useState(initialCode);
    const [certificate, setCertificate] = useState(null);
    const [isValid, setIsValid] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const runVerification = async (targetCode) => {
        if (!targetCode.trim()) {
            setError("Please enter a certificate code.");
            return;
        }

        setLoading(true);
        setError("");
        setCertificate(null);
        setIsValid(false);

        try {
            const response = await certificateService.verifyCertificate(targetCode.trim());
            if (response.valid && response.certificate) {
                setCertificate(response.certificate);
                setIsValid(true);
            } else if (response.certificate) {
                setCertificate(response.certificate);
                setIsValid(false);
            } else {
                setError(response.message || "We couldn't verify this certificate.");
            }
        } catch (err) {
            const payload = err.response?.data;
            if (payload?.certificate) {
                setCertificate(payload.certificate);
                setIsValid(false);
            } else {
                setError(
                    payload?.message ||
                    "We couldn't find a certificate with that code."
                );
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (initialCode) {
            setCode(initialCode);
            runVerification(initialCode);
        }
    }, [initialCode]);

    const handleVerify = (event) => {
        event.preventDefault();
        runVerification(code);
    };

    return (
        <div className="min-h-[80vh] bg-[#F8FAFC] pb-16">
            <PageHeader
                title="Verify a Certificate"
                subtitle="Check the authenticity of a LearnHub completion certificate."
                breadcrumbs={[{ label: "Home", to: "/" }, { label: "Verify Certificate" }]}
            />

            <div className="mx-auto max-w-3xl px-4 sm:px-6">
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
                    <form onSubmit={handleVerify}>
                        <label
                            htmlFor="certificate-code"
                            className="mb-2 block text-sm font-semibold text-slate-700"
                        >
                            Certificate Verification ID
                        </label>

                        <div className="flex flex-col gap-3 sm:flex-row">
                            <input
                                id="certificate-code"
                                value={code}
                                onChange={(event) => setCode(event.target.value)}
                                placeholder="Example: LH-A1B2C3D4E5F6"
                                className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm outline-none transition focus:border-[#0B1F3A] focus:ring-3 focus:ring-[#FACC15]/30"
                            />
                            <Button type="submit" loading={loading} size="md">
                                <Search size={16} />
                                Verify Credential
                            </Button>
                        </div>
                        <p className="mt-2.5 text-xs text-slate-500">
                            Enter the exact certificate code printed on the PDF document (e.g. LH-XXXXXXXXXXXX).
                        </p>
                    </form>
                </div>

                {error && !certificate && (
                    <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-5">
                        <div className="flex items-start gap-3">
                            <ShieldX className="mt-0.5 shrink-0 text-rose-600" size={22} />
                            <div>
                                <h2 className="font-bold text-rose-900">Certificate not found</h2>
                                <p className="mt-1 text-sm text-rose-800">{error}</p>
                            </div>
                        </div>
                    </div>
                )}

                {certificate && (
                    <div
                        className={`mt-6 overflow-hidden rounded-xl border bg-white shadow-xs ${
                            isValid ? "border-emerald-200" : "border-rose-300"
                        }`}
                    >
                        {isValid ? (
                            <div className="flex items-center gap-3 border-b border-emerald-200 bg-emerald-50 px-6 py-4">
                                <ShieldCheck size={24} className="shrink-0 text-emerald-600" />
                                <div>
                                    <h2 className="font-bold text-emerald-900">
                                        Status: Valid LearnHub Certificate
                                    </h2>
                                    <p className="text-xs text-emerald-800">
                                        This credential is verified and active in the LearnHub certification registry.
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <div className="flex items-center gap-3 border-b border-rose-200 bg-rose-50 px-6 py-4">
                                <ShieldX size={24} className="shrink-0 text-rose-600" />
                                <div>
                                    <h2 className="font-bold text-rose-900">
                                        Status: Revoked Certificate
                                    </h2>
                                    <p className="text-xs text-rose-800">
                                        This certificate has been revoked by an administrator and is no longer valid.
                                    </p>
                                </div>
                            </div>
                        )}

                        <div className="space-y-6 p-6">
                            <div className="flex items-center gap-3 border-b border-slate-100 pb-5">
                                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0B1F3A] text-[#FACC15]">
                                    <BadgeCheck size={26} />
                                </div>
                                <div>
                                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                        Certificate of Completion
                                    </p>
                                    <h3 className="text-xl font-extrabold text-[#07172D]">
                                        {certificate.course_title}
                                    </h3>
                                </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="flex items-start gap-3">
                                    <UserRound className="mt-0.5 text-[#0B1F3A]" size={18} />
                                    <div>
                                        <p className="text-xs text-slate-500">Student Name</p>
                                        <p className="font-semibold text-slate-900">{certificate.student_name}</p>
                                    </div>
                                </div>

                                <div className="flex items-start gap-3">
                                    <BookOpen className="mt-0.5 text-[#0B1F3A]" size={18} />
                                    <div>
                                        <p className="text-xs text-slate-500">Course Title</p>
                                        <p className="font-semibold text-slate-900">{certificate.course_title}</p>
                                    </div>
                                </div>

                                <div className="flex items-start gap-3">
                                    <CalendarDays className="mt-0.5 text-[#0B1F3A]" size={18} />
                                    <div>
                                        <p className="text-xs text-slate-500">Issue Date</p>
                                        <p className="font-semibold text-slate-900">
                                            {certificate.issued_at
                                                ? new Date(certificate.issued_at).toLocaleDateString()
                                                : "Unavailable"}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-start gap-3">
                                    <Award
                                        className={`mt-0.5 ${isValid ? "text-emerald-600" : "text-rose-600"}`}
                                        size={18}
                                    />
                                    <div>
                                        <p className="text-xs text-slate-500">Certificate Status</p>
                                        <p
                                            className={`font-bold capitalize ${
                                                isValid ? "text-emerald-700" : "text-rose-700"
                                            }`}
                                        >
                                            {certificate.status}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-start gap-3 sm:col-span-2">
                                    <Building2 className="mt-0.5 text-[#0B1F3A]" size={18} />
                                    <div>
                                        <p className="text-xs text-slate-500">Issuing Platform</p>
                                        <p className="font-semibold text-slate-900">
                                            {certificate.issuer || "LearnHub Interactive E-Learning Platform"}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
                                <div>
                                    <p className="text-xs font-semibold text-slate-500">Certificate ID</p>
                                    <p className="mt-1 break-all font-mono text-sm font-bold text-[#07172D]">
                                        {certificate.certificate_code}
                                    </p>
                                </div>
                                <QRCodeSVG
                                    value={`${window.location.origin}/verify-certificate?code=${encodeURIComponent(
                                        certificate.certificate_code
                                    )}`}
                                    size={72}
                                />
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default VerifyCertificate;
