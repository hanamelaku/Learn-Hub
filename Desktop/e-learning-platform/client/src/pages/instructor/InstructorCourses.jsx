import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    BookOpen,
    Plus,
    Pencil,
    Layers3,
    Trash2,
    Eye,
    EyeOff,
    ExternalLink
} from "lucide-react";
import instructorService from "../../services/instructorService";
import { useToast } from "../../context/ToastContext";
import { resolveCourseThumbnail } from "../../utils/courseThumbnail";
import {
    PageHeader,
    SearchInput,
    Select,
    Badge,
    EmptyState,
    ErrorBanner,
    ConfirmDialog
} from "../../components/ui";

const InstructorCourses = () => {
    const toast = useToast();
    const [courses, setCourses] = useState([]);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const loadCourses = async () => {
        try {
            setLoading(true);
            setError("");
            const data = await instructorService.getMyCourses();
            setCourses(data.courses || []);
        } catch (err) {
            setError(err.response?.data?.message || "Could not load courses.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadCourses();
    }, []);

    const handlePublish = async (course) => {
        try {
            setError("");
            const next = !Boolean(course.is_published);
            await instructorService.updatePublication(course.id, next);
            toast.success(next ? "Course published." : "Course moved to draft.");
            await loadCourses();
        } catch (err) {
            setError(err.response?.data?.message || "Could not update publication.");
        }
    };

    const confirmDelete = async () => {
        if (!deleteTarget) return;
        try {
            setDeleting(true);
            setError("");
            await instructorService.deleteCourse(deleteTarget.id);
            toast.success("Course deleted successfully.");
            setDeleteTarget(null);
            await loadCourses();
        } catch (err) {
            setError(err.response?.data?.message || "Could not delete course.");
        } finally {
            setDeleting(false);
        }
    };

    const filtered = courses.filter((course) => {
        if (statusFilter === "published" && !course.is_published) return false;
        if (statusFilter === "draft" && course.is_published) return false;
        if (search.trim()) {
            return (course.title || "").toLowerCase().includes(search.trim().toLowerCase());
        }
        return true;
    });

    return (
        <div className="min-h-screen bg-slate-50 pb-14">
            <PageHeader
                eyebrow="Instructor Studio"
                title="My Courses"
                subtitle="Create, edit, organize curricula, and control course publication."
                actions={
                    <Link
                        to="/instructor/courses/new"
                        className="inline-flex items-center gap-2 rounded-lg bg-[#FACC15] px-4 py-2.5 text-sm font-bold text-[#07172D] hover:bg-[#FDE047]"
                    >
                        <Plus size={16} /> Create Course
                    </Link>
                }
            />

            <div className="mx-auto max-w-7xl space-y-5 px-3.5 sm:px-6 lg:px-8">
                {error && <ErrorBanner message={error} onRetry={loadCourses} />}

                <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row">
                    <SearchInput
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        onClear={() => setSearch("")}
                        placeholder="Search your courses..."
                        className="flex-1"
                    />
                    <Select
                        aria-label="Filter by publication status"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="sm:w-44"
                    >
                        <option value="">All Statuses</option>
                        <option value="published">Published</option>
                        <option value="draft">Draft</option>
                    </Select>
                </div>

                {loading ? (
                    <div className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
                        Loading your courses...
                    </div>
                ) : filtered.length > 0 ? (
                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead>
                                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
                                        <th className="px-5 py-3.5">Course</th>
                                        <th className="px-5 py-3.5">Difficulty</th>
                                        <th className="px-5 py-3.5">Curriculum &amp; Students</th>
                                        <th className="px-5 py-3.5">Status</th>
                                        <th className="px-5 py-3.5 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filtered.map((course) => (
                                        <tr key={course.id} className="border-b border-slate-100 last:border-0">
                                            <td className="px-5 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="flex h-10 w-18 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#0B1F3A] text-[#FACC15]">
                                                        {resolveCourseThumbnail(course.thumbnail_url) ? (
                                                            <img src={resolveCourseThumbnail(course.thumbnail_url)} alt="" className="h-full w-full object-cover object-center" />
                                                        ) : (
                                                            <BookOpen size={20} />
                                                        )}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="truncate font-bold text-slate-900">{course.title}</p>
                                                        <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                                                            {course.category_name || "Uncategorized"}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-5 py-4 capitalize text-slate-700">
                                                {course.difficulty || "Beginner"}
                                            </td>
                                            <td className="px-5 py-4 text-xs text-slate-600">
                                                {course.module_count || 0} modules · {course.lesson_count || 0} lessons · {course.student_count || 0} students
                                            </td>
                                            <td className="px-5 py-4">
                                                <Badge variant={course.is_published ? "success" : "warning"}>
                                                    {course.is_published ? "Published" : "Draft"}
                                                </Badge>
                                            </td>
                                            <td className="px-5 py-4 text-right">
                                                <div className="inline-flex items-center gap-1.5">
                                                    {Boolean(course.is_published) && (
                                                        <Link
                                                            title="View public course page"
                                                            to={`/courses/${course.id}`}
                                                            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 hover:text-[#0B1F3A]"
                                                        >
                                                            <ExternalLink size={15} />
                                                        </Link>
                                                    )}
                                                    <Link
                                                        title="Edit course details"
                                                        to={`/instructor/courses/${course.id}/edit`}
                                                        className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 hover:text-[#0B1F3A]"
                                                    >
                                                        <Pencil size={15} />
                                                    </Link>
                                                    <Link
                                                        title="Manage curriculum"
                                                        to={`/instructor/courses/${course.id}/content`}
                                                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#0B1F3A]/40 hover:text-[#0B1F3A]"
                                                    >
                                                        <Layers3 size={14} /> Curriculum
                                                    </Link>
                                                    <button
                                                        type="button"
                                                        title={course.is_published ? "Unpublish" : "Publish"}
                                                        onClick={() => handlePublish(course)}
                                                        className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 hover:text-[#0B1F3A]"
                                                    >
                                                        {course.is_published ? <EyeOff size={15} /> : <Eye size={15} />}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        title="Delete course"
                                                        onClick={() => setDeleteTarget(course)}
                                                        className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                                                    >
                                                        <Trash2 size={15} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ) : (
                    <EmptyState
                        icon={BookOpen}
                        title="No courses found"
                        description="Create a new course or adjust your search filter."
                        action={
                            <Link
                                to="/instructor/courses/new"
                                className="inline-flex items-center gap-2 rounded-lg bg-[#FACC15] px-4 py-2 text-sm font-bold text-[#07172D]"
                            >
                                <Plus size={16} /> Create Course
                            </Link>
                        }
                    />
                )}
            </div>

            <ConfirmDialog
                open={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                onConfirm={confirmDelete}
                loading={deleting}
                title="Delete Course?"
                confirmLabel="Delete Course"
                message={`Are you sure you want to delete "${deleteTarget?.title}"? All modules, lessons, exercises, and student enrollments for this course will be removed permanently.`}
            />
        </div>
    );
};

export default InstructorCourses;
