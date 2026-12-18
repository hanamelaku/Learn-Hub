import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    BookOpen,
    CheckCircle2,
    Award,
    ClipboardList,
    ArrowRight,
    Clock,
    PlayCircle,
    Code2,
    Compass
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import dashboardService from "../../services/dashboardService";
import {
    PageHeader,
    StatCard,
    ProgressBar,
    Badge,
    EmptyState,
    ErrorBanner,
    ExpandablePanel,
    WorkspaceToggleButton
} from "../../components/ui";

const StudentDashboard = () => {
    const { user } = useAuth();
    const [dashboard, setDashboard] = useState(null);
    const [loading, setLoading] = useState(true);
    const [expandedCard, setExpandedCard] = useState(null);
    const [error, setError] = useState("");

    const fetchDashboard = async () => {
        try {
            setLoading(true);
            setError("");
            const data = await dashboardService.getStudentDashboard();
            setDashboard(data);
        } catch (err) {
            setError(err.response?.data?.message || "Unable to load your dashboard.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDashboard();
    }, []);

    const statistics = dashboard?.statistics || {
        enrolledCourses: 0,
        completedLessons: 0,
        certificates: 0,
        quizAttempts: 0,
        completedExercises: 0
    };

    const courses = dashboard?.courses || [];
    const recentLessons = dashboard?.recentLessons || [];
    const recentSubmissions = dashboard?.recentSubmissions || [];
    const recentQuizzes = dashboard?.recentQuizzes || [];
    const completedCoursesCount = courses.filter((c) => c.status === "completed" || c.percentage === 100).length;
    const lastVisitedLesson = recentLessons[0];

    return (
        <div className="min-h-screen bg-slate-50 pb-14">
            <PageHeader
                eyebrow="Student Dashboard"
                title={`Welcome back, ${user?.name?.split(" ")[0] || "Student"}`}
                subtitle="Pick up where you left off, track your course completion, and review assessment results."
                actions={
                    <>
                        {lastVisitedLesson && (
                            <Link
                                to={`/student/courses/${lastVisitedLesson.course_id}/learn?lessonId=${lastVisitedLesson.lesson_id}`}
                                className="inline-flex items-center gap-2 rounded-lg bg-[#FACC15] px-4 py-2.5 text-sm font-bold text-[#07172D] transition hover:bg-[#FDE047]"
                            >
                                <PlayCircle size={16} />
                                Resume: {lastVisitedLesson.lesson_title}
                            </Link>
                        )}
                        <Link
                            to="/courses"
                            className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/12"
                        >
                            <Compass size={16} />
                            Explore Courses
                        </Link>
                    </>
                }
            />

            <div className="mx-auto flex max-w-7xl flex-col gap-5 px-3.5 sm:gap-8 sm:px-6 lg:px-8">
                {error && <ErrorBanner message={error} onRetry={fetchDashboard} />}

                {/* Key Metrics */}
                <section className="order-2 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:order-1 lg:grid-cols-5">
                    <StatCard
                        label="Enrolled Courses"
                        value={loading ? "—" : statistics.enrolledCourses}
                        helper={`${completedCoursesCount} completed`}
                        icon={BookOpen}
                        tone="blue"
                    />
                    <StatCard
                        label="Lessons Completed"
                        value={loading ? "—" : statistics.completedLessons}
                        icon={CheckCircle2}
                        tone="emerald"
                    />
                    <StatCard
                        label="Exercises Passed"
                        value={loading ? "—" : (statistics.completedExercises || 0)}
                        icon={Code2}
                        tone="slate"
                    />
                    <StatCard
                        label="Quiz Attempts"
                        value={loading ? "—" : statistics.quizAttempts}
                        icon={ClipboardList}
                        tone="amber"
                    />
                    <StatCard
                        label="Certificates"
                        value={loading ? "—" : statistics.certificates}
                        icon={Award}
                        tone="blue"
                        className="col-span-2 sm:col-span-1"
                    />
                </section>

                {/* Continue Learning (Prioritized) */}
                {expandedCard !== "lessons" && expandedCard !== "assessments" && (
                <section className={`order-1 lg:order-2 ${expandedCard === "courses" ? "rounded-xl border border-[#0B1F3A]/30 bg-white p-4 shadow-md ring-1 ring-[#FACC15]/40 sm:p-5" : ""}`}>
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="text-lg font-bold text-slate-900">Continue Learning</h2>
                            <p className="text-xs text-slate-500">Your active courses and lesson progress</p>
                        </div>
                        <div className="flex items-center gap-2.5">
                            <Link
                                to="/student/my-courses"
                                className="inline-flex items-center gap-1 text-sm font-bold text-[#0B1F3A] hover:text-[#1D4ED8]"
                            >
                                All My Courses <ArrowRight size={15} />
                            </Link>
                            <WorkspaceToggleButton
                                isExpanded={expandedCard === "courses"}
                                onToggle={() => setExpandedCard((prev) => (prev === "courses" ? null : "courses"))}
                                showLabel={true}
                                label={expandedCard === "courses" ? "Minimize Continue Learning" : "Expand Continue Learning"}
                            />
                        </div>
                    </div>

                    {loading ? (
                        <div className="grid gap-4 md:grid-cols-2">
                            {[1, 2].map((i) => (
                                <div key={i} className="h-44 animate-pulse rounded-xl border border-slate-200 bg-white" />
                            ))}
                        </div>
                    ) : courses.length > 0 ? (
                        <div className={`grid gap-3.5 sm:gap-4 ${expandedCard === "courses" ? "md:grid-cols-2 lg:grid-cols-3" : "md:grid-cols-2"}`}>
                            {(expandedCard === "courses" ? courses : courses.slice(0, 4)).map((course) => {
                                const resumeUrl = course.last_accessed_lesson_id
                                    ? `/student/courses/${course.id}/learn?lessonId=${course.last_accessed_lesson_id}`
                                    : `/student/courses/${course.id}/learn`;
                                const isDone = course.status === "completed" || course.percentage === 100;

                                return (
                                    <article
                                        key={course.enrollment_id}
                                        className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3.5 transition hover:border-slate-300 sm:p-5"
                                    >
                                        <div>
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="min-w-0">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <Badge variant="neutral" className="capitalize">
                                                            {course.difficulty || "Beginner"}
                                                        </Badge>
                                                        {isDone && <Badge variant="success">Completed</Badge>}
                                                    </div>
                                                    <h3 className="mt-2 truncate text-base font-bold text-slate-900">
                                                        {course.title}
                                                    </h3>
                                                </div>
                                            </div>

                                            <div className="mt-4">
                                                <ProgressBar
                                                    value={course.percentage}
                                                    label={`${course.completed_lessons} of ${course.total_lessons} lessons`}
                                                    tone={isDone ? "success" : "primary"}
                                                />
                                            </div>
                                        </div>

                                        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5">
                                            <Link
                                                to={`/courses/${course.id}`}
                                                className="text-xs font-medium text-slate-500 hover:text-slate-800"
                                            >
                                                Course Overview
                                            </Link>
                                            <Link
                                                to={resumeUrl}
                                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#132E52]"
                                            >
                                                {course.last_accessed_lesson_id ? "Continue Lesson" : "Start Course"}
                                                <ArrowRight size={14} />
                                            </Link>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    ) : !error ? (
                        <EmptyState
                            icon={BookOpen}
                            title="You haven't enrolled in any courses yet"
                            description="Explore the catalog to find a programming course and begin practicing."
                            action={
                                <Link
                                    to="/courses"
                                    className="inline-flex items-center gap-2 rounded-lg bg-[#FACC15] px-5 py-2.5 text-sm font-bold text-[#07172D] hover:bg-[#FDE047]"
                                >
                                    Browse Courses <ArrowRight size={16} />
                                </Link>
                            }
                        />
                    ) : null}
                </section>
                )}

                {/* Recently Accessed & Quiz/Exercise Activity */}
                {expandedCard !== "courses" && (
                <div className={`order-3 grid gap-5 sm:gap-6 ${expandedCard === "lessons" || expandedCard === "assessments" ? "grid-cols-1" : "lg:grid-cols-2"}`}>
                    {expandedCard !== "assessments" && (
                    <ExpandablePanel
                        isExpanded={expandedCard === "lessons"}
                        onToggle={() => setExpandedCard((prev) => (prev === "lessons" ? null : "lessons"))}
                        title="Recently Accessed Lessons"
                        subtitle="Jump right back into your recent reading"
                        bodyClassName="p-5"
                        showExpandLabel={true}
                    >

                        {loading ? (
                            <p className="py-6 text-sm text-slate-500">Loading recent lessons...</p>
                        ) : recentLessons.length > 0 ? (
                            <div className="divide-y divide-slate-100">
                                {recentLessons.map((lesson) => (
                                    <div key={lesson.lesson_id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                                        <div className="flex min-w-0 items-center gap-3">
                                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0B1F3A] text-[#FACC15]">
                                                <PlayCircle size={18} />
                                            </div>
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-semibold text-slate-900">
                                                    {lesson.lesson_title}
                                                </p>
                                                <p className="truncate text-xs text-slate-500">
                                                    {lesson.course_title}
                                                </p>
                                            </div>
                                        </div>
                                        <Link
                                            to={`/student/courses/${lesson.course_id}/learn?lessonId=${lesson.lesson_id}`}
                                            className="shrink-0 text-xs font-bold text-[#1D4ED8] hover:text-[#0B1F3A]"
                                        >
                                            Resume
                                        </Link>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="py-8 text-center text-sm text-slate-500">
                                <Clock size={24} className="mx-auto mb-2 text-slate-300" />
                                Lessons you visit will appear here for quick access.
                            </div>
                        )}
                    </ExpandablePanel>
                    )}

                    {expandedCard !== "lessons" && (
                    <ExpandablePanel
                        isExpanded={expandedCard === "assessments"}
                        onToggle={() => setExpandedCard((prev) => (prev === "assessments" ? null : "assessments"))}
                        title="Recent Assessments"
                        subtitle="Latest quiz results and exercise checks"
                        bodyClassName="p-5"
                        showExpandLabel={true}
                        headerActions={
                            <Link
                                to="/student/assessments"
                                className="text-xs font-bold text-[#1D4ED8] hover:text-[#0B1F3A]"
                            >
                                View History
                            </Link>
                        }
                    >

                        {loading ? (
                            <p className="py-6 text-sm text-slate-500">Loading assessments...</p>
                        ) : recentQuizzes.length === 0 && recentSubmissions.length === 0 ? (
                            <div className="py-8 text-center text-sm text-slate-500">
                                <ClipboardList size={24} className="mx-auto mb-2 text-slate-300" />
                                Complete exercises or quizzes to track your scores here.
                            </div>
                        ) : (
                            <div className="divide-y divide-slate-100">
                                {(expandedCard === "assessments" ? recentQuizzes : recentQuizzes.slice(0, 3)).map((q) => (
                                    <div key={`q-${q.attempt_id}`} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-semibold text-slate-900">{q.quiz_title}</p>
                                            <p className="truncate text-xs text-slate-500">Quiz · {q.course_title}</p>
                                        </div>
                                        <Badge variant={q.passed ? "success" : "warning"}>
                                            {q.total_points > 0 ? `${Math.round((q.score / q.total_points) * 100)}%` : "0%"} · {q.passed ? "Passed" : "Retry"}
                                        </Badge>
                                    </div>
                                ))}
                                {(expandedCard === "assessments" ? recentSubmissions : recentSubmissions.slice(0, 3)).map((s) => (
                                    <div key={`s-${s.id}`} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-semibold text-slate-900">{s.exercise_title}</p>
                                            <p className="truncate text-xs text-slate-500">Exercise · {s.course_title}</p>
                                        </div>
                                        <Badge variant={s.is_correct ? "success" : "warning"}>
                                            {s.is_correct ? "Passed" : "Needs work"}
                                        </Badge>
                                    </div>
                                ))}
                            </div>
                        )}
                    </ExpandablePanel>
                    )}
                </div>
                )}
            </div>
        </div>
    );
};

export default StudentDashboard;
