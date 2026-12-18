import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Eye, EyeOff, Trash2, RefreshCw, ExternalLink } from "lucide-react";
import adminService from "../../services/adminService";
import { useToast } from "../../context/ToastContext";
import {
    PageHeader,
    SearchInput,
    Select,
    Badge,
    Button,
    ErrorBanner,
    ConfirmDialog
} from "../../components/ui";

const AdminCourses = () => {
    const toast = useToast();
    const [courses, setCourses] = useState([]);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [loading, setLoading] = useState(true);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const loadCourses = async () => {
        try {
            setLoading(true);
            setError("");
            const data = await adminService.getAllCourses({ q: search, status: statusFilter });
            setCourses(data.courses || []);
        } catch (err) {
            setError(err.response?.data?.message || "Unable to load courses.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadCourses();
    }, [search, statusFilter]);

    const handleTogglePublish = async (course) => {
        try {
            setError("");
            const next = !Boolean(course.is_published);
            const res = await adminService.toggleCoursePublication(course.id, next);
            toast.success(res.message || "Publication status updated.");
            await loadCourses();
        } catch (err) {
            setError(err.response?.data?.message || "Unable to update publication.");
        }
    };

    const confirmDelete = async () => {
        if (!deleteTarget) return;
        try {
            setSaving(true);
            setError("");
            const res = await adminService.deleteCourse(deleteTarget.id);
            toast.success(res.message || "Course deleted.");
            setDeleteTarget(null);
            await loadCourses();
        } catch (err) {
            setError(err.response?.data?.message || "Unable to delete course.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 pb-14">
            <PageHeader
                eyebrow="Course Oversight"
                title="Manage All Courses"
                subtitle="Inspect published and draft courses across all instructors, toggle publication, or remove courses."
            />

            <div className="mx-auto max-w-7xl space-y-5 px-3.5 sm:px-6 lg:px-8">
                {error && <ErrorBanner message={error} onRetry={loadCourses} />}

                <div className="flex flex-col gap-2.5 rounded-xl border border-slate-200 bg-white p-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3 sm:p-4">
                    <SearchInput
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        onClear={() => setSearch("")}
                        placeholder="Search by course title or instructor..."
                        className="w-full min-w-0 sm:min-w-[220px] sm:flex-1"
                    />
                    <div className="flex items-center gap-2.5 sm:contents">
                        <Select
                            aria-label="Filter by status"
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="min-w-0 flex-1 sm:w-44 sm:flex-none"
                        >
                            <option value="">All Statuses</option>
                            <option value="published">Published</option>
                            <option value="draft">Draft</option>
                        </Select>
                        <Button variant="outline" onClick={loadCourses} aria-label="Refresh courses">
                            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
                        </Button>
                    </div>
                </div>

                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
                                    <th className="px-5 py-3.5">Course</th>
                                    <th className="px-5 py-3.5">Instructor</th>
                                    <th className="px-5 py-3.5">Content &amp; Enrollments</th>
                                    <th className="px-5 py-3.5">Status</th>
                                    <th className="px-5 py-3.5 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr><td colSpan={5} className="p-8 text-center text-slate-500">Loading courses...</td></tr>
                                ) : courses.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="p-10 text-center text-slate-500">
                                            <BookOpen size={28} className="mx-auto mb-2 text-slate-300" />
                                            No courses found.
                                        </td>
                                    </tr>
                                ) : (
                                    courses.map((course) => (
                                        <tr key={course.id} className="border-b border-slate-100 last:border-0">
                                            <td className="px-5 py-4">
                                                <p className="font-bold text-slate-900">{course.title}</p>
                                                <p className="text-xs text-slate-500">
                                                    {course.category_name || "Uncategorized"} · <span className="capitalize">{course.difficulty}</span>
                                                </p>
                                            </td>
                                            <td className="px-5 py-4">
                                                <p className="font-medium text-slate-800">{course.instructor_name}</p>
                                                <p className="text-xs text-slate-500">{course.instructor_email}</p>
                                            </td>
                                            <td className="px-5 py-4 text-xs text-slate-600">
                                                {course.module_count} modules · {course.lesson_count} lessons · {course.enrollment_count} students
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
                                                            to={`/courses/${course.id}`}
                                                            title="View course page"
                                                            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:text-[#0B1F3A]"
                                                        >
                                                            <ExternalLink size={14} />
                                                        </Link>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => handleTogglePublish(course)}
                                                        title={course.is_published ? "Unpublish" : "Publish"}
                                                        className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:text-[#0B1F3A]"
                                                    >
                                                        {course.is_published ? <EyeOff size={14} /> : <Eye size={14} />}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setDeleteTarget(course)}
                                                        title="Delete course"
                                                        className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-rose-200 hover:text-rose-600"
                                                    >
                                                        <Trash2 size={14} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <ConfirmDialog
                open={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                onConfirm={confirmDelete}
                loading={saving}
                title="Delete Course?"
                confirmLabel="Delete Course"
                message={`Delete "${deleteTarget?.title}"? All modules, lessons, exercises, quizzes, and enrollments for this course will be removed.`}
            />
        </div>
    );
};

export default AdminCourses;
