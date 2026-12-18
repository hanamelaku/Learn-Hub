import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    BookOpen,
    Tags,
    ArrowRight,
    RefreshCw,
    Users,
    GraduationCap,
    FileText,
    Award,
    ClipboardList,
    Code2,
    MessageSquare
} from "lucide-react";

import adminService from "../../services/adminService";
import { PageHeader, StatCard, Badge, Button, ErrorBanner } from "../../components/ui";

const AdminDashboard = () => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadDashboard = async () => {
        try {
            setLoading(true);
            setError("");
            const res = await adminService.getPlatformStats();
            setData(res);
        } catch (err) {
            setError(err.response?.data?.message || "We couldn't load the dashboard information.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadDashboard();
    }, []);

    const s = data?.stats || {};
    const recentEnrollments = data?.recentEnrollments || [];
    const recentCertificates = data?.recentCertificates || [];

    return (
        <div className="min-h-screen bg-slate-50 pb-14">
            <PageHeader
                eyebrow="Administration"
                title="Platform Overview"
                subtitle="Live operational metrics across users, courses, enrollments, assessments, and certificates."
                actions={
                    <Button variant="outline" onClick={loadDashboard} disabled={loading}>
                        <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
                        Refresh
                    </Button>
                }
            />

            <div className="mx-auto max-w-7xl space-y-5 px-3.5 sm:space-y-8 sm:px-6 lg:px-8">
                {error && <ErrorBanner message={error} onRetry={loadDashboard} />}

                {/* Platform KPI Grid */}
                <section className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
                    <StatCard
                        label="Total Students"
                        value={loading ? "—" : (s.totalStudents ?? 0)}
                        helper={`${s.totalUsers ?? 0} total platform users`}
                        icon={Users}
                        tone="blue"
                    />
                    <StatCard
                        label="Total Instructors"
                        value={loading ? "—" : (s.totalInstructors ?? 0)}
                        helper="Course & content creators"
                        icon={GraduationCap}
                        tone="slate"
                    />
                    <StatCard
                        label="Total Courses"
                        value={loading ? "—" : (s.totalCourses ?? 0)}
                        helper={`${s.publishedCourses ?? 0} published · ${s.draftCourses ?? 0} drafts`}
                        icon={BookOpen}
                        tone="emerald"
                    />
                    <StatCard
                        label="Total Lessons"
                        value={loading ? "—" : (s.totalLessons ?? 0)}
                        helper={`Across ${s.totalModules ?? 0} modules`}
                        icon={FileText}
                        tone="blue"
                    />
                    <StatCard
                        label="Enrollments"
                        value={loading ? "—" : (s.totalEnrollments ?? 0)}
                        helper={`${s.completedEnrollments ?? 0} completed`}
                        icon={ClipboardList}
                        tone="slate"
                    />
                    <StatCard
                        label="Valid Certificates"
                        value={loading ? "—" : (s.totalCertificates ?? 0)}
                        helper="Issued credentials"
                        icon={Award}
                        tone="amber"
                    />
                    <StatCard
                        label="Code Submissions"
                        value={loading ? "—" : (s.totalSubmissions ?? 0)}
                        helper={`${s.totalExercises ?? 0} exercises · ${s.totalQuizzes ?? 0} quizzes`}
                        icon={Code2}
                        tone="emerald"
                    />
                    <StatCard
                        label="Categories"
                        value={loading ? "—" : (s.totalCategories ?? 0)}
                        helper={`${s.totalReviews ?? 0} course reviews`}
                        icon={Tags}
                        tone="blue"
                    />
                </section>

                {/* Recent Activity */}
                <section className="grid gap-6 lg:grid-cols-2">
                    <div className="rounded-xl border border-slate-200 bg-white p-6">
                        <h2 className="mb-4 text-base font-bold text-slate-900">Recent Enrollments</h2>
                        {recentEnrollments.length === 0 ? (
                            <p className="py-4 text-sm text-slate-500">No enrollments yet.</p>
                        ) : (
                            <div className="divide-y divide-slate-100">
                                {recentEnrollments.map((enr) => (
                                    <div key={enr.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-semibold text-slate-900">{enr.student_name}</p>
                                            <p className="truncate text-xs text-slate-500">{enr.course_title}</p>
                                        </div>
                                        <Badge variant={enr.status === "completed" ? "success" : "primary"} className="capitalize">
                                            {enr.status}
                                        </Badge>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-6">
                        <h2 className="mb-4 text-base font-bold text-slate-900">Recent Certificates Issued</h2>
                        {recentCertificates.length === 0 ? (
                            <p className="py-4 text-sm text-slate-500">No certificates issued yet.</p>
                        ) : (
                            <div className="divide-y divide-slate-100">
                                {recentCertificates.map((cert) => (
                                    <div key={cert.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-semibold text-slate-900">{cert.student_name}</p>
                                            <p className="truncate text-xs text-slate-500">
                                                {cert.course_title} · <span className="font-mono">{cert.certificate_code}</span>
                                            </p>
                                        </div>
                                        <Badge variant={cert.status === "valid" ? "success" : "danger"} className="capitalize">
                                            {cert.status}
                                        </Badge>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </section>

                {/* Management Shortcuts */}
                <section>
                    <h2 className="mb-4 text-base font-bold text-slate-900">Platform Management</h2>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {[
                            { to: "/admin/users", title: "Users & Roles", desc: "Search users, create instructors, and update roles", icon: Users },
                            { to: "/admin/courses", title: "Courses", desc: "Monitor published and draft courses across instructors", icon: BookOpen },
                            { to: "/admin/categories", title: "Categories", desc: "Create, edit, and organize learning categories", icon: Tags },
                            { to: "/admin/certificates", title: "Certificates", desc: "Inspect issued certificates and revoke if required", icon: Award },
                            { to: "/admin/reviews", title: "Reviews", desc: "Monitor and moderate student course feedback", icon: MessageSquare }
                        ].map((action) => {
                            const Icon = action.icon;
                            return (
                                <Link
                                    key={action.to}
                                    to={action.to}
                                    className="group flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5 transition hover:border-[#0B1F3A]/40 hover:shadow-xs"
                                >
                                    <div className="flex items-center gap-3.5">
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0B1F3A] text-[#FACC15]">
                                            <Icon size={19} />
                                        </div>
                                        <div>
                                            <h3 className="text-sm font-bold text-slate-900">{action.title}</h3>
                                            <p className="mt-0.5 text-xs text-slate-500">{action.desc}</p>
                                        </div>
                                    </div>
                                    <ArrowRight size={16} className="text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#0B1F3A]" />
                                </Link>
                            );
                        })}
                    </div>
                </section>
            </div>
        </div>
    );
};

export default AdminDashboard;
