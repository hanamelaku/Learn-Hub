import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    UserRound,
    LockKeyhole,
    Save,
    LoaderCircle,
    Mail,
    BookOpen,
    Award,
    CheckCircle2
} from "lucide-react";
import profileService from "../../services/profileService";
import dashboardService from "../../services/dashboardService";
import certificateService from "../../services/certificateService";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import PasswordField from "../../components/auth/PasswordField";
import PasswordStrengthChecklist from "../../components/auth/PasswordStrengthChecklist";
import { evaluatePasswordPolicy } from "../../utils/passwordPolicy";
import { PageHeader, Button, Input, Textarea, Badge, ErrorBanner } from "../../components/ui";

const Profile = () => {
    const { user, updateUser } = useAuth();
    const toast = useToast();

    const [profile, setProfile] = useState({
        name: "",
        email: "",
        role: "",
        bio: "",
        profile_image_url: ""
    });

    const [passwords, setPasswords] = useState({
        currentPassword: "",
        newPassword: "",
        confirmPassword: ""
    });

    const [studentSummary, setStudentSummary] = useState(null);
    const [certificates, setCertificates] = useState([]);

    const [loading, setLoading] = useState(true);
    const [savingProfile, setSavingProfile] = useState(false);
    const [savingPassword, setSavingPassword] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        const loadProfile = async () => {
            try {
                const data = await profileService.getProfile();
                setProfile(data.user);

                if (user?.role === "student") {
                    const [dash, certs] = await Promise.all([
                        dashboardService.getStudentDashboard().catch(() => null),
                        certificateService.getMyCertificates().catch(() => ({ certificates: [] }))
                    ]);
                    setStudentSummary(dash);
                    setCertificates(certs.certificates || []);
                }
            } catch (err) {
                setError(err.response?.data?.message || "Unable to load your profile.");
            } finally {
                setLoading(false);
            }
        };

        loadProfile();
    }, [user?.role]);

    const updateField = (event) => {
        setProfile((previous) => ({
            ...previous,
            [event.target.name]: event.target.value
        }));
    };

    const saveProfile = async (event) => {
        event.preventDefault();
        try {
            setSavingProfile(true);
            setError("");

            await profileService.updateProfile({
                name: profile.name,
                bio: profile.bio,
                profile_image_url: profile.profile_image_url
            });

            updateUser({
                name: profile.name,
                profile_image_url: profile.profile_image_url
            });

            toast.success("Profile updated successfully.");
        } catch (err) {
            setError(err.response?.data?.message || "Unable to update your profile.");
        } finally {
            setSavingProfile(false);
        }
    };

    const updatePasswordField = (event) => {
        setPasswords((previous) => ({
            ...previous,
            [event.target.name]: event.target.value
        }));
    };

    const passwordPolicy = evaluatePasswordPolicy(
        passwords.newPassword,
        passwords.confirmPassword
    );
    const requiresCurrentPassword = profile.has_password !== 0;
    const canSubmitPassword =
        (!requiresCurrentPassword || Boolean(passwords.currentPassword)) &&
        passwordPolicy.isValid &&
        passwordPolicy.passwordsMatch;

    const savePassword = async (event) => {
        event.preventDefault();
        setError("");

        if (requiresCurrentPassword && !passwords.currentPassword) {
            setError("Current password is required.");
            return;
        }
        if (!passwordPolicy.isValid) {
            setError(passwordPolicy.validationError);
            return;
        }
        if (!passwordPolicy.passwordsMatch) {
            setError("New passwords do not match.");
            return;
        }

        try {
            setSavingPassword(true);
            const data = await profileService.changePassword(passwords);
            toast.success(data.message || "Password updated successfully.");
            setProfile((prev) => ({ ...prev, has_password: 1 }));
            setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
        } catch (err) {
            setError(err.response?.data?.message || "Unable to change your password.");
        } finally {
            setSavingPassword(false);
        }
    };

    if (loading) {
        return (
            <div className="flex min-h-[50vh] items-center justify-center gap-2 text-sm text-slate-600">
                <LoaderCircle className="animate-spin text-[#0B1F3A]" size={24} />
                Loading profile...
            </div>
        );
    }

    const courses = studentSummary?.courses || [];
    const completedCourses = courses.filter((c) => c.status === "completed" || c.percentage === 100);

    return (
        <div className="min-h-screen bg-slate-50 pb-14">
            <PageHeader
                eyebrow="Account Settings"
                title="My Profile"
                subtitle="Manage your personal information, password security, and learning overview."
            />

            <div className="mx-auto max-w-6xl space-y-5 px-3.5 sm:space-y-6 sm:px-6 lg:px-8">
                {error && <ErrorBanner message={error} />}

                {/* Student Learning Achievements Summary */}
                {user?.role === "student" && studentSummary && (
                    <div className="grid gap-4 sm:grid-cols-4">
                        <div className="rounded-xl border border-slate-200 bg-white p-4">
                            <p className="text-xs font-semibold uppercase text-slate-500">Enrolled Courses</p>
                            <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
                                {studentSummary.statistics?.enrolledCourses || 0}
                            </p>
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-white p-4">
                            <p className="text-xs font-semibold uppercase text-slate-500">Completed Courses</p>
                            <p className="mt-1.5 text-2xl font-extrabold text-emerald-600">
                                {completedCourses.length}
                            </p>
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-white p-4">
                            <p className="text-xs font-semibold uppercase text-slate-500">Exercises Passed</p>
                            <p className="mt-1.5 text-2xl font-extrabold text-[#0B1F3A]">
                                {studentSummary.statistics?.completedExercises || 0}
                            </p>
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-white p-4">
                            <p className="text-xs font-semibold uppercase text-slate-500">Certificates Earned</p>
                            <p className="mt-1.5 text-2xl font-extrabold text-amber-600">
                                {certificates.length}
                            </p>
                        </div>
                    </div>
                )}

                <div className="grid gap-6 lg:grid-cols-2">
                    <form
                        onSubmit={saveProfile}
                        className="rounded-xl border border-slate-200 bg-white p-6"
                    >
                        <div className="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4">
                            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0B1F3A] text-[#FACC15]">
                                <UserRound size={20} />
                            </div>
                            <div>
                                <h2 className="font-bold text-slate-900">Personal Information</h2>
                                <p className="text-xs text-slate-500">Update your display name and biography</p>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <Input
                                id="profile-name"
                                label="Full name"
                                name="name"
                                value={profile.name || ""}
                                onChange={updateField}
                                required
                            />

                            <div>
                                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                                    Email address &amp; Role
                                </label>
                                <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-600">
                                    <span className="inline-flex items-center gap-2 truncate">
                                        <Mail size={15} className="text-slate-400" />
                                        {profile.email}
                                    </span>
                                    <Badge variant="primary" className="capitalize">
                                        {profile.role}
                                    </Badge>
                                </div>
                            </div>

                            <Textarea
                                id="profile-bio"
                                label="About me"
                                name="bio"
                                value={profile.bio || ""}
                                onChange={updateField}
                                rows={4}
                                placeholder="Tell us about your learning goals or background..."
                            />

                            <Input
                                id="profile-img"
                                label="Profile image URL"
                                name="profile_image_url"
                                value={profile.profile_image_url || ""}
                                onChange={updateField}
                                placeholder="https://example.com/photo.jpg"
                            />

                            <Button type="submit" loading={savingProfile} className="w-full">
                                <Save size={16} /> Save Profile
                            </Button>
                        </div>
                    </form>

                    <form
                        onSubmit={savePassword}
                        className="rounded-xl border border-slate-200 bg-white p-6"
                    >
                        <div className="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4">
                            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                                <LockKeyhole size={20} />
                            </div>
                            <div>
                                <h2 className="font-bold text-slate-900">
                                    {profile.has_password === 0 ? "Set Account Password" : "Change Password"}
                                </h2>
                                <p className="text-xs text-slate-500">
                                    {profile.has_password === 0
                                        ? "Add a local password alongside Google Sign-In"
                                        : "Keep your LearnHub account secure"}
                                </p>
                            </div>
                        </div>

                        <div className="space-y-4">
                            {profile.has_password !== 0 && (
                                <PasswordField
                                    id="pwd-current"
                                    label="Current password"
                                    name="currentPassword"
                                    value={passwords.currentPassword}
                                    onChange={updatePasswordField}
                                    autoComplete="current-password"
                                    required
                                />
                            )}
                            <PasswordField
                                id="pwd-new"
                                label="New password"
                                name="newPassword"
                                value={passwords.newPassword}
                                onChange={updatePasswordField}
                                autoComplete="new-password"
                                required
                            />
                            <PasswordField
                                id="pwd-confirm"
                                label="Confirm new password"
                                name="confirmPassword"
                                value={passwords.confirmPassword}
                                onChange={updatePasswordField}
                                autoComplete="new-password"
                                error={
                                    passwords.confirmPassword && !passwordPolicy.passwordsMatch
                                        ? "New passwords do not match."
                                        : ""
                                }
                                required
                            />

                            <PasswordStrengthChecklist
                                password={passwords.newPassword}
                                confirmPassword={passwords.confirmPassword}
                            />

                            <Button
                                type="submit"
                                variant="secondary"
                                loading={savingPassword}
                                disabled={!canSubmitPassword}
                                className="w-full"
                            >
                                <LockKeyhole size={16} /> Update Password
                            </Button>
                        </div>
                    </form>
                </div>

                {/* Enrolled Courses & Earned Certificates for Students */}
                {user?.role === "student" && (courses.length > 0 || certificates.length > 0) && (
                    <div className="grid gap-6 lg:grid-cols-2">
                        <section className="rounded-xl border border-slate-200 bg-white p-6">
                            <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
                                <BookOpen size={18} className="text-[#0B1F3A]" />
                                Enrolled Courses ({courses.length})
                            </h3>
                            <div className="divide-y divide-slate-100">
                                {courses.map((c) => (
                                    <div key={c.enrollment_id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                                        <span className="truncate text-sm font-semibold text-slate-800">{c.title}</span>
                                        <div className="flex items-center gap-2">
                                            <Badge variant={c.percentage === 100 ? "success" : "neutral"}>
                                                {c.percentage}%
                                            </Badge>
                                            <Link to={`/student/courses/${c.id}/learn`} className="text-xs font-bold text-[#1D4ED8] hover:text-[#0B1F3A]">
                                                Open
                                            </Link>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>

                        <section className="rounded-xl border border-slate-200 bg-white p-6">
                            <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
                                <Award size={18} className="text-amber-600" />
                                Earned Certificates ({certificates.length})
                            </h3>
                            {certificates.length === 0 ? (
                                <p className="text-sm text-slate-500">Complete a course to earn your first certificate.</p>
                            ) : (
                                <div className="divide-y divide-slate-100">
                                    {certificates.map((cert) => (
                                        <div key={cert.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                                            <div>
                                                <p className="text-sm font-semibold text-slate-800">{cert.course_title}</p>
                                                <p className="font-mono text-xs text-slate-500">{cert.certificate_code}</p>
                                            </div>
                                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                                                <CheckCircle2 size={14} /> Valid
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Profile;
