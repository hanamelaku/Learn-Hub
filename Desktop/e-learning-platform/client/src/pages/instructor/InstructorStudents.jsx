import { useEffect, useState } from "react";
import { Users, CheckCircle2, Clock, BookOpen, Code2, CircleX } from "lucide-react";
import instructorService from "../../services/instructorService";
import { PageHeader, Select, ProgressBar, Badge, ErrorBanner } from "../../components/ui";

const InstructorStudents = () => {
    const [data, setData] = useState(null);
    const [courseFilter, setCourseFilter] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const load = async () => {
            try {
                setLoading(true);
                const res = await instructorService.getDashboard();
                setData(res);
            } catch (err) {
                setError(err.response?.data?.message || "Unable to load student records.");
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    const courses = data?.courses || [];
    const enrollments = (data?.enrollments || []).filter((e) =>
        !courseFilter ? true : String(e.course_id) === String(courseFilter)
    );
    const submissions = data?.recentSubmissions || [];

    if (loading) return <div className="p-8 text-sm text-slate-500">Loading student performance...</div>;

    return (
        <div className="min-h-screen bg-slate-50 pb-14">
            <PageHeader
                eyebrow="Student Progress"
                title="Enrollments & Submissions"
                subtitle="Monitor enrolled students, lesson completion percentages, and coding exercise submissions."
                actions={
                    <Select
                        aria-label="Filter by course"
                        value={courseFilter}
                        onChange={(e) => setCourseFilter(e.target.value)}
                        className="w-full sm:min-w-[210px]"
                    >
                        <option value="">All Courses ({courses.length})</option>
                        {courses.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.title}
                            </option>
                        ))}
                    </Select>
                }
            />

            <div className="mx-auto max-w-7xl space-y-5 px-3.5 sm:space-y-6 sm:px-6 lg:px-8">
                {error && <ErrorBanner message={error} />}

                <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
                    <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
                        <Users size={18} className="text-[#0B1F3A]" />
                        Enrolled Students ({enrollments.length})
                    </h2>

                    {enrollments.length === 0 ? (
                        <div className="py-10 text-center text-sm text-slate-500">
                            <BookOpen size={30} className="mx-auto mb-2 text-slate-300" />
                            No student enrollments match this filter.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead>
                                    <tr className="border-b border-slate-200 text-xs font-bold uppercase text-slate-500">
                                        <th className="py-3 pr-4">Student</th>
                                        <th className="py-3 pr-4">Course</th>
                                        <th className="py-3 pr-4">Lesson Progress</th>
                                        <th className="py-3 pr-4">Status</th>
                                        <th className="py-3">Enrolled Date</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {enrollments.map((enr) => {
                                        const total = Number(enr.total_lessons || 0);
                                        const done = Number(enr.completed_lessons || 0);
                                        const pct = total > 0 ? Math.round((done / total) * 100) : 0;
                                        return (
                                            <tr key={enr.enrollment_id} className="border-b border-slate-100 last:border-0">
                                                <td className="py-3.5 pr-4">
                                                    <p className="font-semibold text-slate-900">{enr.student_name}</p>
                                                    <p className="text-xs text-slate-500">{enr.student_email}</p>
                                                </td>
                                                <td className="py-3.5 pr-4 text-slate-700">{enr.course_title}</td>
                                                <td className="py-3.5 pr-4 min-w-[160px]">
                                                    <ProgressBar
                                                        value={pct}
                                                        label={`${done}/${total} lessons`}
                                                        size="sm"
                                                        tone={pct === 100 ? "success" : "primary"}
                                                    />
                                                </td>
                                                <td className="py-3.5 pr-4">
                                                    <Badge variant={enr.status === "completed" ? "success" : "primary"} className="capitalize">
                                                        {enr.status === "completed" ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                                                        {enr.status}
                                                    </Badge>
                                                </td>
                                                <td className="py-3.5 text-xs text-slate-500">
                                                    {new Date(enr.enrollment_date).toLocaleDateString()}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                <section className="rounded-xl border border-slate-200 bg-white p-6">
                    <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
                        <Code2 size={18} className="text-[#0B1F3A]" />
                        Recent Practical Exercise Submissions ({submissions.length})
                    </h2>

                    {submissions.length === 0 ? (
                        <p className="py-6 text-center text-sm text-slate-500">
                            No exercise submissions recorded yet.
                        </p>
                    ) : (
                        <div className="space-y-2.5">
                            {submissions.map((sub) => (
                                <div key={sub.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            {sub.is_correct ? (
                                                <CheckCircle2 size={15} className="text-emerald-600" />
                                            ) : (
                                                <CircleX size={15} className="text-amber-600" />
                                            )}
                                            <span className="text-sm font-bold text-slate-900">{sub.student_name}</span>
                                            <span className="text-xs text-slate-500">
                                                on {sub.exercise_title} ({sub.course_title})
                                            </span>
                                        </div>
                                        <p className="mt-1 text-xs text-slate-600">{sub.feedback}</p>
                                    </div>
                                    <span className="text-xs text-slate-400">
                                        {new Date(sub.submitted_at).toLocaleString()}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
};

export default InstructorStudents;
