import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Save, Send } from "lucide-react";
import instructorService from "../../services/instructorService";
import categoryService from "../../services/categoryService";
import { useToast } from "../../context/ToastContext";
import { PageHeader, Button, Input, Textarea, Select, ErrorBanner } from "../../components/ui";

const emptyForm = {
    title: "",
    description: "",
    categoryId: "",
    difficulty: "beginner",
    thumbnailUrl: "",
    objectives: "",
    durationMinutes: 0
};

const CourseForm = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const toast = useToast();
    const editing = Boolean(id);

    const [form, setForm] = useState(emptyForm);
    const [categories, setCategories] = useState([]);
    const [isPublished, setIsPublished] = useState(false);
    const [loading, setLoading] = useState(editing);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        const loadData = async () => {
            try {
                const categoryData = await categoryService.getCategories();
                setCategories(categoryData.categories || []);

                if (editing) {
                    const data = await instructorService.getMyCourses();
                    const course = (data.courses || []).find((item) => String(item.id) === String(id));

                    if (!course) {
                        setError("Course not found in your instructor account.");
                        return;
                    }

                    setIsPublished(Boolean(course.is_published));
                    setForm({
                        title: course.title || "",
                        description: course.description || "",
                        categoryId: course.category_id || "",
                        difficulty: course.difficulty || "beginner",
                        thumbnailUrl: course.thumbnail_url || "",
                        objectives: course.objectives || "",
                        durationMinutes: course.duration_minutes || 0
                    });
                }
            } catch (err) {
                setError(err.response?.data?.message || "Unable to load form information.");
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [id, editing]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((previous) => ({ ...previous, [name]: value }));
    };

    const saveCourse = async (publishAfterSave) => {
        if (!form.title.trim()) {
            setError("Course title is required.");
            return;
        }

        setSaving(true);
        setError("");

        const payload = {
            ...form,
            categoryId: form.categoryId || null,
            durationMinutes: Number(form.durationMinutes || 0)
        };

        try {
            let targetCourseId = id;
            if (editing) {
                await instructorService.updateCourse(id, payload);
            } else {
                const res = await instructorService.createCourse(payload);
                targetCourseId = res.courseId;
            }

            if (publishAfterSave !== null && targetCourseId) {
                await instructorService.updatePublication(targetCourseId, publishAfterSave);
            }

            toast.success(
                publishAfterSave
                    ? "Course saved and published!"
                    : editing
                    ? "Course changes saved."
                    : "Course saved as draft."
            );
            navigate("/instructor/courses");
        } catch (err) {
            setError(err.response?.data?.message || "Unable to save this course.");
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return <div className="p-8 text-sm text-slate-500">Loading course details...</div>;
    }

    return (
        <div className="min-h-screen bg-slate-50 pb-14">
            <PageHeader
                eyebrow="Course Authoring"
                title={editing ? "Edit Course" : "Create a New Course"}
                subtitle="Configure course details, learning objectives, and publication status."
                breadcrumbs={[
                    { label: "My Courses", to: "/instructor/courses" },
                    { label: editing ? "Edit Course" : "Create Course" }
                ]}
            />

            <div className="mx-auto max-w-4xl px-3.5 sm:px-6 lg:px-8">
                {error && (
                    <div className="mb-5">
                        <ErrorBanner message={error} />
                    </div>
                )}

                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        saveCourse(editing ? isPublished : false);
                    }}
                    className="space-y-6"
                >
                    {/* Section 1: Basic Information */}
                    <section className="rounded-xl border border-slate-200 bg-white p-6">
                        <h2 className="text-base font-bold text-slate-900">Basic Information</h2>
                        <p className="mt-1 text-xs text-slate-500">
                            Provide a clear title, category, difficulty, and overview for prospective students.
                        </p>

                        <div className="mt-5 space-y-4">
                            <Input
                                id="course-title"
                                label="Course title"
                                name="title"
                                value={form.title}
                                onChange={handleChange}
                                placeholder="e.g. Complete JavaScript for Beginners"
                                required
                            />

                            <Textarea
                                id="course-desc"
                                label="Course description"
                                name="description"
                                value={form.description}
                                onChange={handleChange}
                                rows={4}
                                placeholder="Describe what learners will build and master in this course..."
                            />

                            <div className="grid gap-4 sm:grid-cols-2">
                                <Select
                                    id="course-cat"
                                    label="Category"
                                    name="categoryId"
                                    value={form.categoryId}
                                    onChange={handleChange}
                                >
                                    <option value="">Uncategorized</option>
                                    {categories.map((cat) => (
                                        <option key={cat.id} value={cat.id}>
                                            {cat.name}
                                        </option>
                                    ))}
                                </Select>

                                <Select
                                    id="course-diff"
                                    label="Difficulty level"
                                    name="difficulty"
                                    value={form.difficulty}
                                    onChange={handleChange}
                                >
                                    <option value="beginner">Beginner</option>
                                    <option value="intermediate">Intermediate</option>
                                    <option value="advanced">Advanced</option>
                                </Select>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <Input
                                    id="course-thumb"
                                    label="Thumbnail image URL"
                                    name="thumbnailUrl"
                                    value={form.thumbnailUrl}
                                    onChange={handleChange}
                                    placeholder="https://example.com/course-cover.jpg"
                                />

                                <Input
                                    id="course-duration"
                                    label="Estimated duration (minutes)"
                                    type="number"
                                    min="0"
                                    step="1"
                                    name="durationMinutes"
                                    value={form.durationMinutes}
                                    onChange={handleChange}
                                />
                            </div>
                        </div>
                    </section>

                    {/* Section 2: Learning Information */}
                    <section className="rounded-xl border border-slate-200 bg-white p-6">
                        <h2 className="text-base font-bold text-slate-900">Learning Information</h2>
                        <p className="mt-1 text-xs text-slate-500">
                            List the concrete skills students will gain upon completing this course.
                        </p>

                        <div className="mt-5">
                            <Textarea
                                id="course-obj"
                                label="Learning objectives"
                                name="objectives"
                                value={form.objectives}
                                onChange={handleChange}
                                rows={5}
                                placeholder={"Understand HTML5 semantic structure\nStyle responsive layouts with CSS\nWrite interactive JavaScript"}
                                helper="Enter one learning objective per line."
                            />
                        </div>
                    </section>

                    {/* Section 3: Publishing Actions */}
                    <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6">
                        <div>
                            <h2 className="text-sm font-bold text-slate-900">Publishing</h2>
                            <p className="mt-0.5 text-xs text-slate-500">
                                Save as a draft while building curriculum, or publish immediately to the catalog.
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                            <Link
                                to="/instructor/courses"
                                className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                            >
                                Cancel
                            </Link>
                            <Button
                                type="button"
                                variant="outline"
                                loading={saving}
                                onClick={() => saveCourse(false)}
                            >
                                <Save size={15} /> Save as Draft
                            </Button>
                            <Button
                                type="button"
                                variant="primary"
                                loading={saving}
                                onClick={() => saveCourse(true)}
                            >
                                <Send size={15} /> Save &amp; Publish
                            </Button>
                        </div>
                    </section>
                </form>
            </div>
        </div>
    );
};

export default CourseForm;
