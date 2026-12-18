import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Calendar, ArrowRight, Clock } from "lucide-react";

import enrollmentService from "../../services/enrollmentService";
import { resolveCourseThumbnail } from "../../utils/courseThumbnail";
import {
    PageHeader,
    SearchInput,
    ProgressBar,
    Badge,
    EmptyState,
    ErrorBanner,
    CardSkeleton
} from "../../components/ui";

const MyCourses = () => {
    const [enrollments, setEnrollments] = useState([]);
    const [filter, setFilter] = useState("all"); // "all" | "in_progress" | "completed"
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchMyCourses = async () => {
        try {
            setLoading(true);
            setError("");
            const data = await enrollmentService.getMyEnrollments();
            setEnrollments(data.enrollments || []);
        } catch (err) {
            setError(err.response?.data?.message || "Unable to load your courses.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchMyCourses();
    }, []);

    const filtered = useMemo(() => {
        return enrollments.filter((item) => {
            const isDone = item.status === "completed" || Number(item.percentage) === 100;
            if (filter === "completed" && !isDone) return false;
            if (filter === "in_progress" && isDone) return false;
            if (search.trim()) {
                return (item.title || "").toLowerCase().includes(search.trim().toLowerCase());
            }
            return true;
        });
    }, [enrollments, filter, search]);

    const counts = useMemo(() => {
        const completed = enrollments.filter(
            (e) => e.status === "completed" || Number(e.percentage) === 100
        ).length;
        return {
            all: enrollments.length,
            in_progress: enrollments.length - completed,
            completed
        };
    }, [enrollments]);

    return (
        <div className="min-h-screen bg-slate-50 pb-14">
            <PageHeader
                eyebrow="Course Library"
                title="My Enrolled Courses"
                subtitle="Track completion progress and resume directly from your last accessed lesson."
                actions={
                    <Link
                        to="/courses"
                        className="inline-flex items-center gap-2 rounded-lg bg-[#FACC15] px-4 py-2.5 text-sm font-bold text-[#07172D] hover:bg-[#FDE047]"
                    >
                        Explore More Courses
                        <ArrowRight size={15} />
                    </Link>
                }
            />

            <div className="mx-auto max-w-7xl space-y-5 px-3.5 sm:space-y-6 sm:px-6 lg:px-8">
                {/* Tabs & Search */}
                <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
                    <div className="flex flex-wrap gap-2">
                        {[
                            { id: "all", label: `All (${counts.all})` },
                            { id: "in_progress", label: `In Progress (${counts.in_progress})` },
                            { id: "completed", label: `Completed (${counts.completed})` }
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setFilter(tab.id)}
                                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                                    filter === tab.id
                                        ? "bg-[#0B1F3A] text-[#FACC15]"
                                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    <SearchInput
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        onClear={() => setSearch("")}
                        placeholder="Filter my courses..."
                        className="w-full sm:w-64"
                    />
                </div>

                {error && <ErrorBanner message={error} onRetry={fetchMyCourses} />}

                {loading ? (
                    <CardSkeleton count={3} />
                ) : filtered.length > 0 ? (
                    <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 sm:gap-5 lg:grid-cols-3">
                        {filtered.map((enrollment) => {
                            const isDone =
                                enrollment.status === "completed" ||
                                Number(enrollment.percentage) === 100;
                            const learnUrl = enrollment.last_accessed_lesson_id
                                ? `/student/courses/${enrollment.course_id}/learn?lessonId=${enrollment.last_accessed_lesson_id}`
                                : `/student/courses/${enrollment.course_id}/learn`;

                            return (
                                <article
                                    key={enrollment.enrollment_id}
                                    className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-slate-300 hover:shadow-md"
                                >
                                    <div className="relative aspect-[16/10] bg-slate-100 sm:aspect-video">
                                        {resolveCourseThumbnail(enrollment.thumbnail_url) ? (
                                            <img
                                                src={resolveCourseThumbnail(enrollment.thumbnail_url)}
                                                alt={enrollment.title}
                                                loading="lazy"
                                                className="h-full w-full object-cover object-center"
                                            />
                                        ) : (
                                            <div className="lh-hero-surface flex h-full items-center justify-center">
                                                <BookOpen size={36} className="text-[#FACC15]" />
                                            </div>
                                        )}
                                        <div className="absolute left-3 top-3">
                                            <Badge variant="gold" className="capitalize">
                                                {enrollment.difficulty || "Beginner"}
                                            </Badge>
                                        </div>
                                        <div className="absolute right-3 top-3">
                                            <Badge variant={isDone ? "success" : "navy"}>
                                                {isDone ? "Completed" : "In Progress"}
                                            </Badge>
                                        </div>
                                    </div>

                                    <div className="flex flex-1 flex-col p-3.5 sm:p-5">
                                        <h3 className="text-base font-bold text-slate-900">
                                            {enrollment.title}
                                        </h3>
                                        <p className="mt-2 line-clamp-2 flex-1 text-sm text-slate-600">
                                            {enrollment.description || "Continue studying modules and completing exercises."}
                                        </p>

                                        <div className="mt-4">
                                            <ProgressBar
                                                value={enrollment.percentage || 0}
                                                label={`${enrollment.completed_lessons || 0} / ${enrollment.total_lessons || 0} lessons`}
                                                tone={isDone ? "success" : "primary"}
                                            />
                                        </div>

                                        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                                            <span className="inline-flex items-center gap-1">
                                                <Calendar size={13} />
                                                {new Date(enrollment.enrollment_date).toLocaleDateString()}
                                            </span>
                                            {enrollment.duration_minutes > 0 && (
                                                <span className="inline-flex items-center gap-1">
                                                    <Clock size={13} />
                                                    {enrollment.duration_minutes} min
                                                </span>
                                            )}
                                        </div>

                                        <Link
                                            to={learnUrl}
                                            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0B1F3A] py-2.5 text-sm font-bold text-white transition hover:bg-[#132E52]"
                                        >
                                            {enrollment.last_accessed_lesson_id ? "Continue Learning" : "Start Course"}
                                            <ArrowRight size={15} />
                                        </Link>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                ) : !error ? (
                    <EmptyState
                        icon={BookOpen}
                        title={
                            enrollments.length === 0
                                ? "No enrolled courses yet"
                                : "No courses match this filter"
                        }
                        description={
                            enrollments.length === 0
                                ? "Browse available courses to enroll and begin learning."
                                : "Try switching tabs or clearing your search."
                        }
                        action={
                            enrollments.length === 0 ? (
                                <Link
                                    to="/courses"
                                    className="inline-flex items-center gap-2 rounded-lg bg-[#FACC15] px-5 py-2.5 text-sm font-bold text-[#07172D] hover:bg-[#FDE047]"
                                >
                                    Explore Courses <ArrowRight size={15} />
                                </Link>
                            ) : null
                        }
                    />
                ) : null}
            </div>
        </div>
    );
};

export default MyCourses;
