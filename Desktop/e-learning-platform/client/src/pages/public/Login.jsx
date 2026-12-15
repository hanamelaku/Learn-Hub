import { useCallback, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { CheckCircle2, ArrowRight, Eye, EyeOff, Link2 } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import GoogleAuthButton from "../../components/auth/GoogleAuthButton";
import { BrandMark, Button, Input, ErrorBanner } from "../../components/ui";

const Login = () => {
    const { login, googleLogin, linkGoogleAccount } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const [formData, setFormData] = useState({
        email: "",
        password: ""
    });
    const [showPassword, setShowPassword] = useState(false);

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [googleLoading, setGoogleLoading] = useState(false);

    // Secure account-linking state when Google email matches existing local password account
    const [linkPrompt, setLinkPrompt] = useState(null); // { credential, email }
    const [linkPassword, setLinkPassword] = useState("");
    const [linking, setLinking] = useState(false);

    const registrationMessage = location.state?.message;

    const redirectAfterLogin = useCallback(
        (user) => {
            const redirectTo = location.state?.from;
            if (redirectTo) {
                navigate(redirectTo, { replace: true });
                return;
            }

            if (user.role === "admin") {
                navigate("/admin/dashboard", { replace: true });
            } else if (user.role === "instructor") {
                navigate("/instructor/dashboard", { replace: true });
            } else {
                navigate("/student/dashboard", { replace: true });
            }
        },
        [location.state?.from, navigate]
    );

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        try {
            setLoading(true);
            const data = await login(formData);
            redirectAfterLogin(data.user);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Login failed. Please check your credentials."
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
                redirectAfterLogin(data.user);
            } catch (err) {
                const payload = err.response?.data;
                if (err.response?.status === 409 && payload?.code === "ACCOUNT_LINK_REQUIRED") {
                    setLinkPrompt({
                        credential,
                        email: payload.email
                    });
                    setLinkPassword("");
                } else {
                    setError(payload?.message || "Google authentication failed. Please try again.");
                }
            } finally {
                setGoogleLoading(false);
            }
        },
        [googleLogin, redirectAfterLogin]
    );

    const handleLinkSubmit = async (e) => {
        e.preventDefault();
        if (!linkPrompt) return;
        setError("");

        try {
            setLinking(true);
            const data = await linkGoogleAccount(linkPrompt.credential, linkPassword);
            redirectAfterLogin(data.user);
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
                            Welcome Back.
                            <br />
                            Continue Your <span className="text-[#FACC15]">Learning.</span>
                        </h2>
                        <p className="mt-3 text-sm leading-relaxed text-slate-300">
                            Resume your enrolled courses, practice HTML, CSS &amp; JavaScript in the live editor, and earn verifiable PDF certificates.
                        </p>
                    </div>

                    <div className="mt-8 space-y-2.5 border-t border-white/10 pt-5 text-xs text-slate-300">
                        <p className="flex items-center gap-2">
                            <CheckCircle2 size={14} className="shrink-0 text-[#FACC15]" />
                            Sign in with Google or your LearnHub account
                        </p>
                        <p className="flex items-center gap-2">
                            <CheckCircle2 size={14} className="shrink-0 text-[#FACC15]" />
                            Continue right from your last visited lesson
                        </p>
                        <p className="flex items-center gap-2">
                            <CheckCircle2 size={14} className="shrink-0 text-[#FACC15]" />
                            Dedicated student, instructor &amp; admin portals
                        </p>
                    </div>
                </div>

                {/* Form Panel */}
                <div className="p-7 sm:p-9 md:col-span-7">
                    <div className="mb-6">
                        <h1 className="font-display text-2xl font-extrabold text-[#07172D]">
                            Log in to LearnHub
                        </h1>
                        <p className="mt-1 text-sm text-slate-500">
                            Choose Google Sign-In or enter your email and password.
                        </p>
                    </div>

                    {registrationMessage && (
                        <div className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
                            <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
                            <span>{registrationMessage}</span>
                        </div>
                    )}

                    {error && (
                        <div className="mb-4">
                            <ErrorBanner message={error} />
                        </div>
                    )}

                    {/* Verified Account Linking Prompt */}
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
                                        Link Google Sign-In to your existing account
                                    </h2>
                                    <p className="mt-1 text-xs leading-relaxed text-slate-700">
                                        An account for <strong>{linkPrompt.email}</strong> already exists. Confirm your current password once to link Google safely.
                                    </p>
                                </div>
                            </div>

                            <Input
                                id="link-password"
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
                            {/* Option A: Google Auth */}
                            <GoogleAuthButton
                                mode="signin"
                                onCredential={handleGoogleCredential}
                                onError={(msg) => setError(msg)}
                                disabled={loading || googleLoading}
                            />

                            {googleLoading && (
                                <p className="mt-2 text-center text-xs font-medium text-slate-500">
                                    Verifying Google account...
                                </p>
                            )}

                            {/* Clean Divider */}
                            <div className="my-5 flex items-center gap-3">
                                <div className="h-px flex-1 bg-slate-200" />
                                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                    or continue with email
                                </span>
                                <div className="h-px flex-1 bg-slate-200" />
                            </div>

                            {/* Option B: Email & Password */}
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <Input
                                    id="login-email"
                                    label="Email address"
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    placeholder="you@example.com"
                                    required
                                />

                                <div>
                                    <div className="mb-1.5 flex items-center justify-between">
                                        <label
                                            htmlFor="login-password"
                                            className="text-sm font-semibold text-slate-700"
                                        >
                                            Password <span className="text-rose-600">*</span>
                                        </label>
                                        <Link
                                            to="/forgot-password"
                                            className="text-xs font-semibold text-[#1D4ED8] hover:text-[#0B1F3A]"
                                        >
                                            Forgot password?
                                        </Link>
                                    </div>
                                    <div className="relative">
                                        <input
                                            id="login-password"
                                            type={showPassword ? "text" : "password"}
                                            name="password"
                                            value={formData.password}
                                            onChange={handleChange}
                                            placeholder="Enter your password"
                                            required
                                            className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-3.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-[#0B1F3A] focus:ring-3 focus:ring-[#FACC15]/30"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword((prev) => !prev)}
                                            aria-label={showPassword ? "Hide password" : "Show password"}
                                            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                                        >
                                            {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                                        </button>
                                    </div>
                                </div>

                                <Button
                                    type="submit"
                                    loading={loading}
                                    disabled={googleLoading}
                                    size="lg"
                                    className="w-full"
                                >
                                    Log In
                                    <ArrowRight size={16} />
                                </Button>
                            </form>
                        </>
                    )}

                    <p className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
                        New to LearnHub?{" "}
                        <Link
                            to="/register"
                            className="font-bold text-[#0B1F3A] underline decoration-[#FACC15] decoration-2 underline-offset-4 hover:text-[#1D4ED8]"
                        >
                            Create a student account
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Login;
