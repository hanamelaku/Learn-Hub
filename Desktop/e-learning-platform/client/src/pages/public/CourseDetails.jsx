import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import {
    Clock,
    User,
    BookOpen,
    CheckCircle2,
    GraduationCap,
    ChevronDown,
    ChevronRight,
    Award,
    Code2,
    Star,
    Layers3,
    FileText
} from "lucide-react";

import courseService from "../../services/courseService";
import enrollmentService from "../../services/enrollmentService";
import learningService from "../../services/learningService";
import reviewService from "../../services/reviewService";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import CourseReviews from "../../components/courses/CourseReviews";
import { Badge, Button, ErrorBanner } from "../../components/ui";
import { resolveCourseThumbnail } from "../../utils/courseThumbnail";

const CourseDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user, isAuthenticated } = useAuth();
    const toast = useToast();

    const [course, setCourse] = useState(null);
    const [modules, setModules] = useState([]);
    const [lessonsByModule, setLessonsByModule] = useState({});
    const [expandedModules, setExpandedModules] = useState({});
    const [showObjectives, setShowObjectives] = useState(false);
    const [showOverview, setShowOverview] = useState(false);
    const [reviewSummary, setReviewSummary] = useState({ average_rating: 0, total_reviews: 0 });
    const [isEnrolled, setIsEnrolled] = useState(false);

    const [loading, setLoading] = useState(true);
    const [enrolling, setEnrolling] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    useEffect(() => {
        const fetchCourse = async () => {
            try {
                setLoading(true);
                setError("");

                const [data, moduleData, reviewData] = await Promise.all([
                    courseService.getCourseById(id),
                    learningService.getModules(id).catch(() => ({ modules: [] })),
                    reviewService.getCourseReviews(id).catch(() => ({ summary: { average_rating: 0, total_reviews: 0 } }))
                ]);

                setCourse(data.course);
                setReviewSummary(reviewData.summary || { average_rating: 0, total_reviews: 0 });

                const mods = moduleData.modules || [];
                setModules(mods);
                setExpandedModules(Object.fromEntries(mods.map((m, idx) => [m.id, idx === 0])));

                const lessonEntries = await Promise.all(
                    mods.map(async (m) => {
                        const res = await learningService.getLessons(m.id).catch(() => ({ lessons: [] }));
                        return [m.id, res.lessons || []];
                    })
                );
                setLessonsByModule(Object.fromEntries(lessonEntries));

                if (isAuthenticated && user?.role === "student") {
                    const myEnrollments = await enrollmentService.getMyEnrollments().catch(() => ({ enrollments: [] }));
                    const enrolled = (myEnrollments.enrollments || []).some(
                        (e) => Number(e.course_id) === Number(id)
                    );
                    setIsEnrolled(enrolled);
                }
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    "Unable to retrieve course information."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchCourse();
    }, [id, isAuthenticated, user?.role]);

    const handleEnroll = async () => {
        if (!isAuthenticated) {
            navigate("/login", { state: { from: `/courses/${id}` } });
            return;
        }

        if (user?.role !== "student") {
            setError("Only student accounts can enroll in courses.");
            return;
        }

        try {
            setEnrolling(true);
            setError("");
            setMessage("");

            const data = await enrollmentService.enrollCourse(Number(id));
            setIsEnrolled(true);
            setMessage(data.message);
            toast.success("Enrolled successfully! Ready to start learning.");
        } catch (err) {
            if (err.response?.status === 409) {
                setIsEnrolled(true);
                setMessage("You are already enrolled in this course.");
            } else {
                setError(err.response?.data?.message || "Enrollment failed. Please try again.");
            }
        } finally {
            setEnrolling(false);
        }
    };

    if (loading) {
        return (
            <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                <div className="animate-pulse space-y-6">
                    <div className="h-48 rounded-xl bg-slate-200" />
                    <div className="grid gap-8 lg:grid-cols-3">
                        <div className="h-72 rounded-xl bg-slate-200 lg:col-span-2" />
                        <div className="h-72 rounded-xl bg-slate-200" />
                    </div>
                </div>
            </div>
        );
    }

    if (error && !course) {
        return (
            <div className="mx-auto max-w-xl px-4 py-16 text-center">
                <div className="rounded-xl border border-slate-200 bg-white p-8">
                    <BookOpen size={36} className="mx-auto text-slate-400" />
                    <h1 className="mt-4 text-xl font-bold text-slate-900">Course Unavailable</h1>
                    <p className="mt-2 text-sm text-rose-600">{error}</p>
                    <Link
                        to="/courses"
                        className="mt-5 inline-flex rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#132E52]"
                    >
                        Back to Explore Courses
                    </Link>
                </div>
            </div>
        );
    }

    if (!course) return null;

    const objectives = course.objectives
        ? course.objectives.split("\n").map((item) => item.trim()).filter(Boolean)
        : [];
    const totalLessons = Object.values(lessonsByModule).reduce((sum, arr) => sum + arr.length, 0);
    const shortIntro =
        course.short_summary ||
        course.description ||
        "Structured programming lessons with hands-on exercises and quizzes.";

    return (
        <div className="min-h-screen bg-slate-50">
            {/* Compact Course Banner */}
            <section className="lh-hero-surface border-b border-white/10 px-3.5 py-5 text-white sm:px-6 sm:py-8 lg:px-8">
                <div className="mx-auto max-w-7xl">
                    <nav aria-label="Breadcrumb" className="mb-2.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400 sm:mb-3.5 sm:text-xs">
                        <Link to="/" className="hover:text-[#FACC15]">Home</Link>
                        <ChevronRight size={12} />
                        <Link to="/courses" className="hover:text-[#FACC15]">Courses</Link>
                        <ChevronRight size={12} />
                        <span className="truncate text-slate-200">{course.category_name || "General"}</span>
                    </nav>

                    <div className="grid gap-6 lg:grid-cols-12">
                        <div className="lg:col-span-8">
                            <div className="mb-2.5 flex flex-wrap items-center gap-2">
                                <span className="rounded-md bg-[#FACC15] px-2.5 py-0.5 text-[11px] font-bold text-[#07172D] sm:text-xs">
                                    {course.category_name || "General"}
                                </span>
                                <span className="rounded-md border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-white sm:text-xs">
                                    {course.difficulty || "Beginner"}
                                </span>
                            </div>

                            <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-4xl">
                                {course.title}
                            </h1>

                            <p className="mt-2.5 line-clamp-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:mt-3.5 sm:text-base sm:leading-7">
                                {shortIntro}
                            </p>

                            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-300 sm:mt-6 sm:gap-x-6 sm:text-sm">
                                <span className="inline-flex items-center gap-1.5">
                                    <User size={15} className="text-[#FACC15]" />
                                    <strong className="text-white">{course.instructor_name || "Faculty"}</strong>
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    <Clock size={15} className="text-[#FACC15]" />
                                    {course.duration_minutes || 0} min
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    <Layers3 size={15} className="text-[#FACC15]" />
                                    {modules.length} modules · {totalLessons} lessons
                                </span>
                                {Number(reviewSummary.total_reviews) > 0 && (
                                    <span className="inline-flex items-center gap-1 text-[#FACC15]">
                                        <Star size={14} fill="currentColor" />
                                        <strong>{Number(reviewSummary.average_rating).toFixed(1)}</strong>
                                        <span className="text-slate-300">({reviewSummary.total_reviews})</span>
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Main Content + Enrollment Card (Enrollment card prioritized first on mobile) */}
            <div className="mx-auto grid max-w-7xl gap-5 px-3.5 py-5 sm:gap-8 sm:px-6 sm:py-10 lg:grid-cols-12 lg:px-8">
                {/* Left Column */}
                <div className="order-last space-y-4 sm:space-y-6 lg:order-first lg:col-span-8">
                    {/* Expandable: What You'll Learn */}
                    {objectives.length > 0 && (
                        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
                            <button
                                type="button"
                                onClick={() => setShowObjectives((prev) => !prev)}
                                aria-expanded={showObjectives}
                                className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-slate-50 sm:px-6 sm:py-4"
                            >
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                                        What You&apos;ll Learn
                                    </h2>
                                    <Badge variant="blue">{objectives.length} goals</Badge>
                                </div>
                                <ChevronDown
                                    size={18}
                                    className={`shrink-0 text-slate-500 transition-transform duration-200 ${
                                        showObjectives ? "rotate-180" : ""
                                    }`}
                                />
                            </button>

                            {showObjectives && (
                                <div className="grid gap-2.5 border-t border-slate-100 px-4 py-4 sm:grid-cols-2 sm:gap-3 sm:px-6">
                                    {objectives.map((objective, idx) => (
                                        <div key={idx} className="flex items-start gap-2.5">
                                            <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-600" />
                                            <p className="text-xs leading-5 text-slate-700 sm:text-sm sm:leading-6">
                                                {objective.replace(/^[-•]\s*/, "")}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>
                    )}

                    {/* Expandable: Detailed Description & Prerequisites */}
                    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
                        <button
                            type="button"
                            onClick={() => setShowOverview((prev) => !prev)}
                            aria-expanded={showOverview}
                            className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-slate-50 sm:px-6 sm:py-4"
                        >
                            <div className="min-w-0">
                                <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                                    Course Overview &amp; Prerequisites
                                </h2>
                                <p className="mt-0.5 text-xs text-slate-500">
                                    {showOverview ? "Tap to collapse details" : "Tap to read full description and requirements"}
                                </p>
                            </div>
                            <ChevronDown
                                size={18}
                                className={`shrink-0 text-slate-500 transition-transform duration-200 ${
                                    showOverview ? "rotate-180" : ""
                                }`}
                            />
                        </button>

                        {showOverview && (
                            <div className="border-t border-slate-100 px-4 py-4 sm:px-6">
                                {course.short_summary && (
                                    <p className="text-xs font-medium text-slate-700 sm:text-sm">
                                        {course.short_summary}
                                    </p>
                                )}
                                <p className="mt-2.5 whitespace-pre-line text-xs leading-6 text-slate-600 sm:text-sm sm:leading-7">
                                    {course.description || "Detailed course information is provided across the modules below."}
                                </p>
                                <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3.5 sm:p-4">
                                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-700 sm:text-xs">
                                        Prerequisites &amp; Format
                                    </h3>
                                    <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                                        {course.prerequisites ||
                                            ((course.difficulty || "beginner") === "beginner"
                                                ? "No prior programming experience required. Practice directly inside the browser."
                                                : `Recommended for learners at the ${course.difficulty} level with basic familiarity in programming concepts.`)}
                                    </p>
                                </div>
                            </div>
                        )}
                    </section>

                    {/* Curriculum Accordion */}
                    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 sm:mb-5">
                            <div>
                                <h2 className="text-base font-bold text-slate-900 sm:text-xl">Course Curriculum</h2>
                                <p className="mt-0.5 text-xs text-slate-500">
                                    {modules.length} modules · {totalLessons} lessons
                                </p>
                            </div>
                            {modules.length > 0 && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        const allOpen = modules.every((m) => expandedModules[m.id]);
                                        setExpandedModules(
                                            Object.fromEntries(modules.map((m) => [m.id, !allOpen]))
                                        );
                                    }}
                                    className="text-xs font-bold text-blue-700 hover:text-violet-700"
                                >
                                    {modules.every((m) => expandedModules[m.id]) ? "Collapse all" : "Expand all"}
                                </button>
                            )}
                        </div>

                        {modules.length === 0 ? (
                            <p className="text-sm text-slate-500">
                                Curriculum modules will appear here as the instructor publishes lessons.
                            </p>
                        ) : (
                            <div className="divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200">
                                {modules.map((mod, idx) => {
                                    const modLessons = lessonsByModule[mod.id] || [];
                                    const open = Boolean(expandedModules[mod.id]);
                                    return (
                                        <div key={mod.id} className="bg-white">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setExpandedModules((prev) => ({ ...prev, [mod.id]: !prev[mod.id] }))
                                                }
                                                className="flex w-full items-center justify-between gap-2.5 bg-slate-50 px-3.5 py-3 text-left hover:bg-slate-100 sm:px-4 sm:py-3.5"
                                            >
                                                <div className="flex min-w-0 items-center gap-2">
                                                    {open ? <ChevronDown size={16} className="shrink-0 text-slate-500" /> : <ChevronRight size={16} className="shrink-0 text-slate-500" />}
                                                    <span className="truncate text-xs font-bold text-slate-900 sm:text-sm">
                                                        Module {idx + 1}: {mod.title}
                                                    </span>
                                                </div>
                                                <Badge variant="neutral" className="shrink-0 text-[11px]">
                                                    {modLessons.length} {modLessons.length === 1 ? "lesson" : "lessons"}
                                                </Badge>
                                            </button>

                                            {open && (
                                                <div className="divide-y divide-slate-100 px-3.5 py-1.5 sm:px-4 sm:py-2">
                                                    {mod.description && (
                                                        <p className="py-2 text-xs text-slate-500">{mod.description}</p>
                                                    )}
                                                    {modLessons.length === 0 ? (
                                                        <p className="py-3 text-xs text-slate-400">No lessons in this module yet.</p>
                                                    ) : (
                                                        modLessons.map((lesson, lIdx) => (
                                                            <div key={lesson.id} className="flex items-center justify-between gap-3 py-2 text-xs sm:py-2.5 sm:text-sm">
                                                                <span className="inline-flex min-w-0 items-center gap-2 text-slate-700">
                                                                    <FileText size={14} className="shrink-0 text-slate-400" />
                                                                    <span className="truncate">{lIdx + 1}. {lesson.title}</span>
                                                                </span>
                                                                <span className="shrink-0 text-[11px] text-slate-400 sm:text-xs">
                                                                    {lesson.duration_minutes || 5} min
                                                                </span>
                                                            </div>
                                                        ))
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </section>

                    {/* Reviews */}
                    <CourseReviews courseId={id} />
                </div>

                {/* Right Enrollment Sidebar (Appears right after hero on phones) */}
                <aside className="order-first lg:order-last lg:col-span-4">
                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm lg:sticky lg:top-22">
                        <div className="aspect-[16/9] bg-slate-100 sm:aspect-video">
                            {resolveCourseThumbnail(course.thumbnail_url) ? (
                                <img
                                    src={resolveCourseThumbnail(course.thumbnail_url)}
                                    alt={course.title}
                                    className="h-full w-full object-cover object-center"
                                />
                            ) : (
                                <div className="lh-hero-surface flex h-full flex-col items-center justify-center text-white">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FACC15] text-[#07172D]">
                                        <GraduationCap size={26} />
                                    </div>
                                    <span className="mt-2.5 text-xs font-semibold text-slate-200">{course.category_name || "LearnHub Course"}</span>
                                </div>
                            )}
                        </div>

                        <div className="p-4 sm:p-6">
                            {error && (
                                <div className="mb-3 sm:mb-4">
                                    <ErrorBanner message={error} />
                                </div>
                            )}

                            {message && (
                                <div className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800 sm:mb-4 sm:text-sm">
                                    {message}
                                </div>
                            )}

                            {isEnrolled || message ? (
                                <Link
                                    to={`/student/courses/${id}/learn`}
                                    className="inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700"
                                >
                                    Continue Learning
                                </Link>
                            ) : (
                                <Button
                                    variant="primary"
                                    size="lg"
                                    loading={enrolling}
                                    onClick={handleEnroll}
                                    className="min-h-[44px] w-full"
                                >
                                    {isAuthenticated ? "Enroll in This Course" : "Log In to Enroll"}
                                </Button>
                            )}

                            <p className="mt-2.5 text-center text-xs text-slate-500">
                                {isAuthenticated && user?.role !== "student"
                                    ? "Switch to a student account to enroll."
                                    : "Full access to lessons, exercises, quizzes, and certificate."}
                            </p>

                            <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-slate-200 pt-4 text-xs text-slate-600 sm:mt-5 sm:grid-cols-1 sm:gap-3 sm:pt-5 sm:text-sm">
                                <div className="flex items-center gap-2 sm:gap-3">
                                    <Clock size={15} className="shrink-0 text-blue-700" />
                                    <span>{course.duration_minutes || 0} min total</span>
                                </div>
                                <div className="flex items-center gap-2 sm:gap-3">
                                    <Layers3 size={15} className="shrink-0 text-blue-700" />
                                    <span>{modules.length} mod · {totalLessons} lessons</span>
                                </div>
                                <div className="flex items-center gap-2 sm:gap-3">
                                    <Code2 size={15} className="shrink-0 text-violet-700" />
                                    <span>Live code editor</span>
                                </div>
                                <div className="flex items-center gap-2 sm:gap-3">
                                    <Award size={15} className="shrink-0 text-violet-700" />
                                    <span>PDF certificate</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </aside>
            </div>
        </div>
    );
};

export default CourseDetails;
