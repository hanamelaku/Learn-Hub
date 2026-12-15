import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { CheckCircle2, ShieldAlert } from "lucide-react";
import passwordResetService from "../../services/passwordResetService";
import PasswordField from "../../components/auth/PasswordField";
import PasswordStrengthChecklist from "../../components/auth/PasswordStrengthChecklist";
import { evaluatePasswordPolicy } from "../../utils/passwordPolicy";
import { BrandMark, Button, ErrorBanner } from "../../components/ui";

const ResetPassword = () => {
    const location = useLocation();
    // Only accept a verified single-use authorization handed in-memory after OTP confirmation
    const verifiedResetToken =
        typeof location.state?.resetToken === "string" ? location.state.resetToken : "";

    const [formData, setFormData] = useState({
        newPassword: "",
        confirmPassword: ""
    });

    const [successMessage, setSuccessMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        setFormData((prev) => ({
            ...prev,
            [e.target.name]: e.target.value
        }));
    };

    const policy = evaluatePasswordPolicy(formData.newPassword);
    const passwordsMatch =
        Boolean(formData.confirmPassword) && formData.newPassword === formData.confirmPassword;
    const canSubmit = Boolean(verifiedResetToken) && policy.valid && passwordsMatch && !loading;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!verifiedResetToken) {
            setError("Email OTP verification is required before resetting your password.");
            return;
        }

        if (!policy.valid) {
            setError("Please satisfy all password requirements before continuing.");
            return;
        }

        if (formData.newPassword !== formData.confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        try {
            setLoading(true);
            const result = await passwordResetService.resetPassword(
                verifiedResetToken,
                formData.newPassword,
                formData.confirmPassword
            );
            setSuccessMessage(
                result.message ||
                    "Your password has been reset successfully. You can now log in using your new password."
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                    "Failed to reset password. Please verify your email again."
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
                    <h1 className="text-2xl font-extrabold text-[#0B1F3A]">
                        Set New Password
                    </h1>
                </div>

                {!verifiedResetToken && !successMessage ? (
                    <div className="space-y-5 text-center">
                        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                            <div className="mb-2 flex justify-center text-amber-700">
                                <ShieldAlert className="h-6 w-6" />
                            </div>
                            For your security, please verify your registered email address with a
                            6-digit OTP code before creating a new password.
                        </div>

                        <Link
                            to="/forgot-password"
                            className="inline-flex w-full items-center justify-center rounded-lg bg-[#0B1F3A] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#132E52]"
                        >
                            Verify Email with OTP
                        </Link>
                    </div>
                ) : successMessage ? (
                    <div className="space-y-5 text-center">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                            <CheckCircle2 className="h-6 w-6" />
                        </div>
                        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-900">
                            {successMessage}
                        </div>

                        <Link
                            to="/login"
                            className="inline-flex w-full items-center justify-center rounded-lg bg-[#0B1F3A] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#132E52]"
                        >
                            Go to Login
                        </Link>
                    </div>
                ) : (
                    <>
                        {error && <ErrorBanner message={error} className="mb-5" />}

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <PasswordField
                                id="newPassword"
                                name="newPassword"
                                label="New Password"
                                value={formData.newPassword}
                                onChange={handleChange}
                                placeholder="Enter new password"
                                required
                                autoComplete="new-password"
                            />

                            <PasswordStrengthChecklist
                                password={formData.newPassword}
                                confirmPassword={formData.confirmPassword}
                                showMatchRule
                            />

                            <PasswordField
                                id="confirmPassword"
                                name="confirmPassword"
                                label="Confirm New Password"
                                value={formData.confirmPassword}
                                onChange={handleChange}
                                placeholder="Re-enter new password"
                                required
                                autoComplete="new-password"
                            />

                            <Button
                                type="submit"
                                loading={loading}
                                disabled={!canSubmit}
                                size="lg"
                                className="w-full"
                            >
                                Reset Password
                            </Button>
                        </form>
                    </>
                )}

                <p className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
                    <Link to="/login" className="font-bold text-[#0B1F3A] hover:text-[#1D4ED8]">
                        Back to Login
                    </Link>
                </p>
            </div>
        </div>
    );
};

export default ResetPassword;
