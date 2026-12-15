import { useCallback, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CheckCircle2, ArrowRight, Link2 } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import GoogleAuthButton from "../../components/auth/GoogleAuthButton";
import PasswordField from "../../components/auth/PasswordField";
import PasswordStrengthChecklist from "../../components/auth/PasswordStrengthChecklist";
import { evaluatePasswordPolicy } from "../../utils/passwordPolicy";
import { BrandMark, Button, Input, ErrorBanner } from "../../components/ui";

const Register = () => {
    const { register, googleLogin, linkGoogleAccount } = useAuth();
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: "",
        confirmPassword: ""
    });

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [googleLoading, setGoogleLoading] = useState(false);

    const [linkPrompt, setLinkPrompt] = useState(null);
    const [linkPassword, setLinkPassword] = useState("");
    const [linking, setLinking] = useState(false);

    const redirectByRole = useCallback(
        (user) => {
            if (user.role === "admin") {
                navigate("/admin/dashboard", { replace: true });
            } else if (user.role === "instructor") {
                navigate("/instructor/dashboard", { replace: true });
            } else {
                navigate("/student/dashboard", { replace: true });
            }
        },
        [navigate]
    );

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const passwordPolicy = evaluatePasswordPolicy(formData.password, formData.confirmPassword);
    const canSubmitEmailForm =
        Boolean(formData.name.trim()) &&
        Boolean(formData.email.trim()) &&
        passwordPolicy.isValid &&
        passwordPolicy.passwordsMatch;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!passwordPolicy.isValid) {
            setError(passwordPolicy.validationError);
            return;
        }

        if (!passwordPolicy.passwordsMatch) {
            setError("Passwords do not match.");
            return;
        }

        try {
            setLoading(true);
            await register({
                name: formData.name,
                email: formData.email,
                password: formData.password
            });

            navigate("/login", {
                state: {
                    message: "Account created successfully! Please log in."
                }
            });
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Registration failed. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleCredential = useCallback(
        async (credential) => {
            setError("");
            setLinkPrompt(null);
            try {
                setGoogleLoading(true);
                const data = await googleLogin(credential);
                redirectByRole(data.user);
            } catch (err) {
                const payload = err.response?.data;
                if (err.response?.status === 409 && payload?.code === "ACCOUNT_LINK_REQUIRED") {
                    setLinkPrompt({
                        credential,
                        email: payload.email
                    });
                    setLinkPassword("");
                } else {
                    setError(payload?.message || "Google registration failed. Please try again.");
                }
            } finally {
                setGoogleLoading(false);
            }
        },
        [googleLogin, redirectByRole]
    );

    const handleLinkSubmit = async (e) => {
        e.preventDefault();
        if (!linkPrompt) return;
        setError("");

        try {
            setLinking(true);
            const data = await linkGoogleAccount(linkPrompt.credential, linkPassword);
            redirectByRole(data.user);
        } catch (err) {
            setError(err.response?.data?.message || "Could not verify password to link Google account.");
        } finally {
            setLinking(false);
        }
    };

    return (
        <div className="flex min-h-[82vh] items-center justify-center bg-[#F8FAFC] px-4 py-10">
            <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg md:grid-cols-12">
                {/* Dark Midnight Navy Brand Panel */}
                <div className="lh-hero-surface flex flex-col justify-between p-8 text-white md:col-span-5">
                    <div>
                        <BrandMark subtitle="Learn Anytime, Anywhere" tone="dark" />
                        <h2 className="mt-8 font-display text-2xl font-extrabold leading-tight">
                            Start Learning.
                            <br />
                            Build Your <span className="text-[#FACC15]">Future.</span>
                        </h2>
                        <p className="mt-3 text-sm leading-relaxed text-slate-300">
                            Create a student account with Google or your email to enroll in courses, practice live code, and earn PDF certificates.
                        </p>
                    </div>

                    <div className="mt-8 space-y-2.5 border-t border-white/10 pt-5 text-xs text-slate-300">
                        <p className="flex items-center gap-2">
                            <CheckCircle2 size={14} className="shrink-0 text-[#FACC15]" />
                            Quick sign-up with Google (student role)
                        </p>
                        <p className="flex items-center gap-2">
                            <CheckCircle2 size={14} className="shrink-0 text-[#FACC15]" />
                            Integrated HTML, CSS &amp; JavaScript sandbox
                        </p>
                        <p className="flex items-center gap-2">
                            <CheckCircle2 size={14} className="shrink-0 text-[#FACC15]" />
                            Automatic A4 PDF certificates with QR validation
                        </p>
                    </div>
                </div>

                {/* Form Panel */}
                <div className="p-7 sm:p-9 md:col-span-7">
                    <div className="mb-6">
                        <h1 className="font-display text-2xl font-extrabold text-[#07172D]">
                            Create your student account
                        </h1>
                        <p className="mt-1 text-sm text-slate-500">
                            Register using Google or fill in your details below.
                        </p>
                    </div>

                    {error && (
                        <div className="mb-4">
                            <ErrorBanner message={error} />
                        </div>
                    )}

                    {linkPrompt ? (
                        <form
                            onSubmit={handleLinkSubmit}
                            className="space-y-4 rounded-xl border border-amber-200 bg-amber-50/70 p-5"
                        >
                            <div className="flex items-start gap-2.5">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0B1F3A] text-[#FACC15]">
                                    <Link2 size={16} />
                                </div>
                                <div>
                                    <h2 className="text-sm font-bold text-[#07172D]">
                                        Account already registered
                                    </h2>
                                    <p className="mt-1 text-xs leading-relaxed text-slate-700">
                                        An account for <strong>{linkPrompt.email}</strong> already exists. Enter your existing password once to link Google Sign-In securely.
                                    </p>
                                </div>
                            </div>

                            <Input
                                id="reg-link-password"
                                label="Current account password"
                                type="password"
                                value={linkPassword}
                                onChange={(e) => setLinkPassword(e.target.value)}
                                placeholder="Enter your existing password"
                                required
                            />

                            <div className="flex flex-wrap gap-2.5">
                                <Button type="submit" loading={linking} className="flex-1">
                                    Verify &amp; Link Google Account
                                </Button>
                                <Button
                                    variant="outline"
                                    onClick={() => {
                                        setLinkPrompt(null);
                                        setLinkPassword("");
                                    }}
                                >
                                    Cancel
                                </Button>
                            </div>
                        </form>
                    ) : (
                        <>
                            <GoogleAuthButton
                                mode="signup"
                                onCredential={handleGoogleCredential}
                                onError={(msg) => setError(msg)}
                                disabled={loading || googleLoading}
                            />

                            {googleLoading && (
                                <p className="mt-2 text-center text-xs font-medium text-slate-500">
                                    Creating your student account with Google...
                                </p>
                            )}

                            <div className="my-5 flex items-center gap-3">
                                <div className="h-px flex-1 bg-slate-200" />
                                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                    or register with email
                                </span>
                                <div className="h-px flex-1 bg-slate-200" />
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-4">
                                <Input
                                    id="reg-name"
                                    label="Full name"
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    placeholder="Enter your full name"
                                    required
                                />

                                <Input
                                    id="reg-email"
                                    label="Email address"
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    placeholder="you@example.com"
                                    required
                                />

                                <PasswordField
                                    id="reg-password"
                                    label="Password"
                                    name="password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    placeholder="Create a strong password"
                                    autoComplete="new-password"
                                    required
                                />

                                <PasswordField
                                    id="reg-confirm"
                                    label="Confirm password"
                                    name="confirmPassword"
                                    value={formData.confirmPassword}
                                    onChange={handleChange}
                                    placeholder="Re-enter your password"
                                    autoComplete="new-password"
                                    error={
                                        formData.confirmPassword && !passwordPolicy.passwordsMatch
                                            ? "Passwords do not match."
                                            : ""
                                    }
                                    required
                                />

                                <PasswordStrengthChecklist
                                    password={formData.password}
                                    confirmPassword={formData.confirmPassword}
                                />

                                <Button
                                    type="submit"
                                    loading={loading}
                                    disabled={googleLoading || !canSubmitEmailForm}
                                    size="lg"
                                    className="w-full"
                                >
                                    Create Account
                                    <ArrowRight size={16} />
                                </Button>
                            </form>
                        </>
                    )}

                    <p className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
                        Already have an account?{" "}
                        <Link
                            to="/login"
                            className="font-bold text-[#0B1F3A] underline decoration-[#FACC15] decoration-2 underline-offset-4 hover:text-[#1D4ED8]"
                        >
                            Log in
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Register;
