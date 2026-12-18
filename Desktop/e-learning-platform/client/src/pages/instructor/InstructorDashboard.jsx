import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    BookOpen,
    PlusCircle,
    Users,
    Eye,
    ArrowRight,
    Code2,
    ClipboardList,
    FileText,
    CheckCircle2,
    CircleX
} from "lucide-react";
import instructorService from "../../services/instructorService";
import { useAuth } from "../../context/AuthContext";
import { PageHeader, StatCard, Badge, EmptyState, ErrorBanner } from "../../components/ui";

const InstructorDashboard = () => {
    const { user } = useAuth();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadDashboard = async () => {
        try {
            setLoading(true);
            setError("");
            const res = await instructorService.getDashboard();
            setData(res);
        } catch (err) {
            setError(err.response?.data?.message || "Unable to load your dashboard.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadDashboard();
    }, []);

    const courses = data?.courses || [];
    const enrollments = data?.enrollments || [];
    const recentSubmissions = data?.recentSubmissions || [];
    const s = data?.statistics || {};

    return (
        <div className="min-h-screen bg-slate-50 pb-14">
            <PageHeader
                eyebrow="Instructor Studio"
                title={`Welcome, ${user?.name?.split(" ")[0] || "Instructor"}`}
                subtitle="Manage your courses, build structured curricula, evaluate exercises, and monitor student performance."
                actions={
                    <Link
                        to="/instructor/courses/new"
                        className="inline-flex items-center gap-2 rounded-lg bg-[#FACC15] px-4 py-2.5 text-sm font-bold text-[#07172D] transition hover:bg-[#FDE047]"
                    >
                        <PlusCircle size={16} /> Create Course
                    </Link>
                }
            />

            <div className="mx-auto max-w-7xl space-y-5 px-3.5 sm:space-y-8 sm:px-6 lg:px-8">
                {error && <ErrorBanner message={error} onRetry={loadDashboard} />}

                {/* Teaching Statistics */}
                <section className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3 xl:grid-cols-6">
                    <StatCard
                        label="Total Courses"
                        value={loading ? "—" : (s.totalCourses ?? 0)}
                        helper={`${s.draftCourses ?? 0} drafts`}
                        icon={BookOpen}
                        tone="blue"
                    />
                    <StatCard
                        label="Published"
                        value={loading ? "—" : (s.publishedCourses ?? 0)}
                        icon={Eye}
                        tone="emerald"
                    />
                    <StatCard
                        label="Students"
                        value={loading ? "—" : (s.totalStudents ?? 0)}
                        helper={`${s.totalEnrollments ?? 0} enrollments`}
                        icon={Users}
                        tone="slate"
                    />
                    <StatCard
                        label="Total Lessons"
                        value={loading ? "—" : (s.totalLessons ?? 0)}
                        icon={FileText}
                        tone="blue"
                    />
                    <StatCard
                        label="Code Submissions"
                        value={loading ? "—" : (s.totalSubmissions ?? 0)}
                        icon={Code2}
                        tone="amber"
                    />
                    <StatCard
                        label="Quiz Attempts"
                        value={loading ? "—" : (s.totalQuizAttempts ?? 0)}
                        icon={ClipboardList}
                        tone="slate"
                    />
                </section>

                <div className="grid gap-6 lg:grid-cols-2">
                    {/* Course Performance */}
                    <section className="rounded-xl border border-slate-200 bg-white p-5">
                        <div className="mb-4 flex items-center justify-between">
                            <div>
                                <h2 className="text-base font-bold text-slate-900">Your Courses</h2>
                                <p className="text-xs text-slate-500">Curriculum and enrollment summary</p>
                            </div>
                            <Link to="/instructor/courses" className="inline-flex items-center gap-1 text-xs font-bold text-[#0B1F3A] hover:text-[#1D4ED8]">
                                Manage All <ArrowRight size={14} />
                            </Link>
                        </div>

                        {loading ? (
                            <p className="py-6 text-sm text-slate-500">Loading courses...</p>
                        ) : courses.length > 0 ? (
                            <div className="divide-y divide-slate-100">
                                {courses.slice(0, 5).map((course) => (
                                    <div key={course.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2">
                                                <p className="truncate text-sm font-semibold text-slate-900">{course.title}</p>
                                                <Badge variant={course.is_published ? "success" : "warning"}>
                                                    {course.is_published ? "Published" : "Draft"}
                                                </Badge>
                                            </div>
                                            <p className="mt-1 text-xs text-slate-500">
                                                {course.module_count || 0} modules · {course.lesson_count || 0} lessons · {course.student_count || 0} students
                                            </p>
                                        </div>
                                        <Link
                                            to={`/instructor/courses/${course.id}/content`}
                                            className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#0B1F3A]/40 hover:text-[#0B1F3A]"
                                        >
                                            Curriculum
                                        </Link>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <EmptyState
                                icon={BookOpen}
                                title="No courses yet"
                                description="Create your first course and start adding modules and lessons."
                                action={
                                    <Link
                                        to="/instructor/courses/new"
                                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#FACC15] px-4 py-2 text-xs font-bold text-[#07172D] hover:bg-[#FDE047]"
                                    >
                                        <PlusCircle size={15} /> Create Course
                                    </Link>
                                }
                            />
                        )}
                    </section>

                    {/* Recent Exercise Submissions */}
                    <section className="rounded-xl border border-slate-200 bg-white p-5">
                        <div className="mb-4 flex items-center justify-between">
                            <div>
                                <h2 className="text-base font-bold text-slate-900">Recent Student Activity</h2>
                                <p className="text-xs text-slate-500">Latest coding exercise evaluations</p>
                            </div>
                            <Link to="/instructor/students" className="inline-flex items-center gap-1 text-xs font-bold text-[#0B1F3A] hover:text-[#1D4ED8]">
                                View Students <ArrowRight size={14} />
                            </Link>
                        </div>

                        {loading ? (
                            <p className="py-6 text-sm text-slate-500">Loading activity...</p>
                        ) : recentSubmissions.length === 0 ? (
                            <div className="py-8 text-center text-sm text-slate-500">
                                No exercise submissions yet.{" "}
                                {enrollments.length > 0 && `${enrollments.length} active enrollment(s).`}
                            </div>
                        ) : (
                            <div className="divide-y divide-slate-100">
                                {recentSubmissions.slice(0, 5).map((sub) => (
                                    <div key={sub.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-semibold text-slate-900">
                                                {sub.student_name} — {sub.exercise_title}
                                            </p>
                                            <p className="truncate text-xs text-slate-500">
                                                {sub.course_title} · {new Date(sub.submitted_at).toLocaleString()}
                                            </p>
                                        </div>
                                        <Badge variant={sub.is_correct ? "success" : "warning"}>
                                            {sub.is_correct ? (
                                                <>
                                                    <CheckCircle2 size={12} /> Passed
                                                </>
                                            ) : (
                                                <>
                                                    <CircleX size={12} /> Needs work
                                                </>
                                            )}
                                        </Badge>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                </div>

                {/* Quick Actions */}
                <section className="grid gap-4 sm:grid-cols-3">
                    <Link
                        to="/instructor/courses/new"
                        className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-[#0B1F3A]/40 hover:shadow-xs"
                    >
                        <h3 className="font-bold text-slate-900">Create a Course</h3>
                        <p className="mt-1 text-xs text-slate-500">Define course details, objectives, and structure.</p>
                    </Link>
                    <Link
                        to="/instructor/exercises/create"
                        className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-[#0B1F3A]/40 hover:shadow-xs"
                    >
                        <h3 className="font-bold text-slate-900">Manage Practical Exercises</h3>
                        <p className="mt-1 text-xs text-slate-500">Create coding tasks and review student submissions.</p>
                    </Link>
                    <Link
                        to="/instructor/quizzes"
                        className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-[#0B1F3A]/40 hover:shadow-xs"
                    >
                        <h3 className="font-bold text-slate-900">Manage Quizzes</h3>
                        <p className="mt-1 text-xs text-slate-500">Author questions and review quiz performance.</p>
                    </Link>
                </section>
            </div>
        </div>
    );
};

export default InstructorDashboard;
