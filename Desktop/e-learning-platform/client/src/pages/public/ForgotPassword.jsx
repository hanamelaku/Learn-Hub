import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    ArrowLeft,
    CheckCircle2,
    Clock,
    KeyRound,
    Mail,
    RefreshCw,
    ShieldCheck
} from "lucide-react";
import passwordResetService from "../../services/passwordResetService";
import PasswordField from "../../components/auth/PasswordField";
import PasswordStrengthChecklist from "../../components/auth/PasswordStrengthChecklist";
import { evaluatePasswordPolicy } from "../../utils/passwordPolicy";
import { BrandMark, Button, ErrorBanner, Input } from "../../components/ui";

const formatCountdown = (seconds) => {
    const safe = Math.max(0, Number(seconds) || 0);
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

const ForgotPassword = () => {
    const [step, setStep] = useState("email"); // "email" | "otp" | "reset" | "done"
    const [email, setEmail] = useState("");
    const [verifiedEmail, setVerifiedEmail] = useState("");
    const [otp, setOtp] = useState("");
    const [resetToken, setResetToken] = useState("");

    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [infoMessage, setInfoMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const [expirySeconds, setExpirySeconds] = useState(0);
    const [resendCooldown, setResendCooldown] = useState(0);

    useEffect(() => {
        if (expirySeconds <= 0 && resendCooldown <= 0) return;
        const timer = setInterval(() => {
            setExpirySeconds((prev) => (prev > 0 ? prev - 1 : 0));
            setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
        }, 1000);
        return () => clearInterval(timer);
    }, [expirySeconds, resendCooldown]);

    const policy = evaluatePasswordPolicy(newPassword);
    const passwordsMatch = Boolean(confirmPassword) && newPassword === confirmPassword;
    const canSubmitNewPassword = policy.valid && passwordsMatch && !loading;

    const handleRequestOtp = async (e) => {
        e.preventDefault();
        setError("");
        setInfoMessage("");

        const cleanEmail = email.trim().toLowerCase();
        if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            setError("Please enter a valid registered email address.");
            return;
        }

        try {
            setLoading(true);
            const result = await passwordResetService.requestPasswordReset(cleanEmail);
            if (result?.emailAccepted !== true) {
                setError(
                    result?.message ||
                        "Email server did not confirm acceptance of your verification request."
                );
                return;
            }
            setVerifiedEmail(cleanEmail);
            setOtp("");
            setResetToken("");
            setInfoMessage(
                result.message ||
                    "If an account exists with this email address, a verification code will be sent."
            );
            setExpirySeconds(result.expiresInSeconds || 300);
            setResendCooldown(result.resendCooldownSeconds || 60);
            setStep("otp");
        } catch (err) {
            const retryAfter = err.response?.data?.retryAfterSeconds;
            if (err.response?.status === 429 && retryAfter) {
                setResendCooldown(Number(retryAfter));
            }
            setError(
                err.response?.data?.message ||
                    "Failed to send verification code. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    const handleResendOtp = async () => {
        if (resendCooldown > 0 || loading) return;
        setError("");
        setInfoMessage("");

        try {
            setLoading(true);
            const result = await passwordResetService.requestPasswordReset(verifiedEmail);
            setOtp("");
            setInfoMessage(
                result.message ||
                    "If an account exists with this email address, a verification code will be sent."
            );
            setExpirySeconds(result.expiresInSeconds || 300);
            setResendCooldown(result.resendCooldownSeconds || 60);
        } catch (err) {
            const retryAfter = err.response?.data?.retryAfterSeconds;
            if (err.response?.status === 429 && retryAfter) {
                setResendCooldown(Number(retryAfter));
            }
            setError(
                err.response?.data?.message ||
                    "Unable to resend verification code right now."
            );
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOtp = async (e) => {
        e.preventDefault();
        setError("");

        const cleanOtp = otp.replace(/\D/g, "");
        if (cleanOtp.length !== 6) {
            setError("Please enter the 6-digit verification code sent to your email.");
            return;
        }

        if (expirySeconds === 0) {
            setError("Your verification code has expired. Please request a new code.");
            return;
        }

        try {
            setLoading(true);
            const result = await passwordResetService.verifyPasswordResetOtp(
                verifiedEmail,
                cleanOtp
            );
            if (!result?.resetToken) {
                setError("Verification succeeded without a valid reset authorization. Please try again.");
                return;
            }
            setResetToken(result.resetToken);
            setNewPassword("");
            setConfirmPassword("");
            setInfoMessage(
                result.message || "Verification code confirmed. You may now set your new password."
            );
            setStep("reset");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                    "Invalid or expired verification code. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    const handleResetPassword = async (e) => {
        e.preventDefault();
        setError("");

        if (!policy.valid) {
            setError("Please satisfy all password requirements before resetting your password.");
            return;
        }

        if (newPassword !== confirmPassword) {
            setError("New password and confirmation do not match.");
            return;
        }

        try {
            setLoading(true);
            await passwordResetService.resetPassword(
                resetToken,
                newPassword,
                confirmPassword
            );
            setResetToken("");
            setNewPassword("");
            setConfirmPassword("");
            setStep("done");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                    "Failed to reset password. Your reset session may have expired."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-[#F8FAFC] px-4 py-12">
            <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-7 shadow-sm sm:p-8">
                <div className="mb-6 text-center">
                    <Link to="/" className="mb-4 inline-flex items-center gap-2.5">
                        <BrandMark />
                    </Link>

                    {step === "email" && (
                        <>
                            <h1 className="text-2xl font-extrabold text-[#0B1F3A]">
                                Reset Your Password
                            </h1>
                            <p className="mt-1 text-sm text-slate-600">
                                Enter your registered email address to receive a 6-digit verification code.
                            </p>
                        </>
                    )}

                    {step === "otp" && (
                        <>
                            <h1 className="text-2xl font-extrabold text-[#0B1F3A]">
                                Verify Your Email
                            </h1>
                            <p className="mt-1 text-sm text-slate-600">
                                Check the inbox (and Spam/Junk folder) for{" "}
                                <span className="font-semibold text-[#0B1F3A]">{verifiedEmail}</span>{" "}
                                and enter the 6-digit verification code if your email is registered.
                            </p>
                        </>
                    )}

                    {step === "reset" && (
                        <>
                            <h1 className="text-2xl font-extrabold text-[#0B1F3A]">
                                Set New Password
                            </h1>
                            <p className="mt-1 text-sm text-slate-600">
                                Your email is verified. Choose a strong new password for your account.
                            </p>
                        </>
                    )}

                    {step === "done" && (
                        <>
                            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                                <CheckCircle2 className="h-6 w-6" />
                            </div>
                            <h1 className="text-2xl font-extrabold text-[#0B1F3A]">
                                Password Reset Complete
                            </h1>
                        </>
                    )}
                </div>

                {/* Progress Indicator */}
                {step !== "done" && (
                    <div className="mb-6 flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold">
                        <span className={step === "email" ? "text-[#0B1F3A]" : "text-emerald-700"}>
                            1. Email
                        </span>
                        <span className="text-slate-300">/</span>
                        <span
                            className={
                                step === "otp"
                                    ? "text-[#0B1F3A]"
                                    : step === "reset"
                                      ? "text-emerald-700"
                                      : "text-slate-400"
                            }
                        >
                            2. Verify OTP
                        </span>
                        <span className="text-slate-300">/</span>
                        <span className={step === "reset" ? "text-[#0B1F3A]" : "text-slate-400"}>
                            3. New Password
                        </span>
                    </div>
                )}

                {error && <ErrorBanner message={error} className="mb-5" />}

                {step === "email" && (
                    <form onSubmit={handleRequestOtp} className="space-y-4">
                        <Input
                            id="forgot-email"
                            type="email"
                            name="email"
                            label="Registered Email Address"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="student@example.com"
                            icon={Mail}
                            required
                            autoFocus
                        />

                        <Button type="submit" loading={loading} size="lg" className="w-full">
                            Send Verification Code
                        </Button>
                    </form>
                )}

                {step === "otp" && (
                    <form onSubmit={handleVerifyOtp} className="space-y-4">
                        {infoMessage && (
                            <div className="rounded-lg border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs leading-relaxed text-sky-900">
                                {infoMessage}
                            </div>
                        )}

                        <div>
                            <label
                                htmlFor="otp-code"
                                className="mb-1.5 block text-sm font-semibold text-[#0B1F3A]"
                            >
                                6-Digit Verification Code
                            </label>
                            <div className="relative">
                                <ShieldCheck className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                <input
                                    id="otp-code"
                                    type="text"
                                    inputMode="numeric"
                                    pattern="[0-9]*"
                                    maxLength={6}
                                    autoComplete="one-time-code"
                                    value={otp}
                                    onChange={(e) =>
                                        setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                                    }
                                    placeholder="000000"
                                    className="w-full rounded-lg border border-slate-300 bg-white py-3 pl-10 pr-4 text-center font-mono text-xl font-bold tracking-[0.45em] text-[#0B1F3A] placeholder:tracking-[0.35em] placeholder:text-slate-300 focus:border-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/15"
                                    required
                                    autoFocus
                                />
                            </div>
                        </div>

                        <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
                            <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                                <Clock className="h-3.5 w-3.5 text-[#0B1F3A]" />
                                {expirySeconds > 0 ? (
                                    <>
                                        Code expires in{" "}
                                        <span className="font-bold text-[#0B1F3A]">
                                            {formatCountdown(expirySeconds)}
                                        </span>
                                    </>
                                ) : (
                                    <span className="font-semibold text-red-600">
                                        Code expired — please resend
                                    </span>
                                )}
                            </span>

                            <button
                                type="button"
                                onClick={handleResendOtp}
                                disabled={resendCooldown > 0 || loading}
                                className={`inline-flex items-center gap-1 font-bold transition ${
                                    resendCooldown > 0 || loading
                                        ? "cursor-not-allowed text-slate-400"
                                        : "text-[#0B1F3A] hover:text-[#1D4ED8]"
                                }`}
                            >
                                <RefreshCw className="h-3 w-3" />
                                {resendCooldown > 0
                                    ? `Resend (${resendCooldown}s)`
                                    : "Resend Code"}
                            </button>
                        </div>

                        <Button
                            type="submit"
                            loading={loading}
                            disabled={otp.length !== 6 || expirySeconds === 0}
                            size="lg"
                            className="w-full"
                        >
                            Verify Code
                        </Button>

                        <button
                            type="button"
                            onClick={() => {
                                setError("");
                                setInfoMessage("");
                                setOtp("");
                                setStep("email");
                            }}
                            className="inline-flex w-full items-center justify-center gap-1.5 py-1 text-xs font-semibold text-slate-500 hover:text-[#0B1F3A]"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            Use a different email address
                        </button>
                    </form>
                )}

                {step === "reset" && (
                    <form onSubmit={handleResetPassword} className="space-y-4">
                        {infoMessage && (
                            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
                                {infoMessage}
                            </div>
                        )}

                        <PasswordField
                            id="reset-new-password"
                            name="newPassword"
                            label="New Password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder="Enter strong new password"
                            required
                            autoComplete="new-password"
                            autoFocus
                        />

                        <PasswordStrengthChecklist
                            password={newPassword}
                            confirmPassword={confirmPassword}
                            showMatchRule
                        />

                        <PasswordField
                            id="reset-confirm-password"
                            name="confirmPassword"
                            label="Confirm New Password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Re-enter your new password"
                            required
                            autoComplete="new-password"
                        />

                        <Button
                            type="submit"
                            loading={loading}
                            disabled={!canSubmitNewPassword}
                            size="lg"
                            className="w-full"
                        >
                            <KeyRound className="h-4 w-4" />
                            Reset Password
                        </Button>
                    </form>
                )}

                {step === "done" && (
                    <div className="space-y-5 text-center">
                        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium leading-relaxed text-emerald-900">
                            Your password has been reset successfully. You can now log in using your new password.
                        </div>

                        <Link
                            to="/login"
                            className="inline-flex w-full items-center justify-center rounded-lg bg-[#0B1F3A] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#132E52]"
                        >
                            Go to Login
                        </Link>
                    </div>
                )}

                {step !== "done" && (
                    <p className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
                        Remember your password?{" "}
                        <Link to="/login" className="font-bold text-[#0B1F3A] hover:text-[#1D4ED8]">
                            Back to Login
                        </Link>
                    </p>
                )}
            </div>
        </div>
    );
};

export default ForgotPassword;
