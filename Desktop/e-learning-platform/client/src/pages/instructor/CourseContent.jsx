import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
    Plus,
    BookOpen,
    Layers3,
    FileText,
    ChevronDown,
    ChevronUp,
    ArrowUp,
    ArrowDown,
    Clock,
    Save,
    Pencil,
    Trash2,
    Code2
} from "lucide-react";
import instructorService from "../../services/instructorService";
import { useToast } from "../../context/ToastContext";
import {
    PageHeader,
    Button,
    Input,
    Textarea,
    Badge,
    EmptyState,
    ErrorBanner,
    ConfirmDialog
} from "../../components/ui";

const CourseContent = () => {
    const { id } = useParams();
    const toast = useToast();

    const [course, setCourse] = useState(null);
    const [modules, setModules] = useState([]);
    const [expanded, setExpanded] = useState({});
    const [lessons, setLessons] = useState({});
    const [moduleForm, setModuleForm] = useState({ title: "", description: "" });
    const [editingModule, setEditingModule] = useState(null);
    const [lessonForms, setLessonForms] = useState({});
    const [editingLesson, setEditingLesson] = useState(null);
    const [showModuleForm, setShowModuleForm] = useState(false);
    const [showLessonForm, setShowLessonForm] = useState({});
    const [deleteTarget, setDeleteTarget] = useState(null); // { type: 'module'|'lesson', item }

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const loadContent = async () => {
        try {
            setLoading(true);
            setError("");

            const [courseData, moduleData] = await Promise.all([
                instructorService.getMyCourses(),
                instructorService.getCourseModules(id)
            ]);

            const foundCourse = (courseData.courses || []).find(
                (item) => String(item.id) === String(id)
            );

            if (!foundCourse) {
                setError("Course not found in your instructor account.");
                return;
            }

            setCourse(foundCourse);
            const loadedModules = moduleData.modules || [];
            setModules(loadedModules);

            const moduleLessons = await Promise.all(
                loadedModules.map(async (module) => {
                    const data = await instructorService.getModuleLessons(module.id);
                    return [module.id, data.lessons || []];
                })
            );

            setLessons(Object.fromEntries(moduleLessons));
            setExpanded((prev) => {
                const next = { ...prev };
                loadedModules.forEach((m) => {
                    if (next[m.id] === undefined) next[m.id] = true;
                });
                return next;
            });
        } catch (err) {
            setError(err.response?.data?.message || "Unable to load course content.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadContent();
    }, [id]);

    const handleAddModule = async (e) => {
        e.preventDefault();
        try {
            setSaving(true);
            setError("");
            await instructorService.createModule({
                courseId: Number(id),
                title: moduleForm.title,
                description: moduleForm.description
            });
            toast.success("Module created.");
            setModuleForm({ title: "", description: "" });
            setShowModuleForm(false);
            await loadContent();
        } catch (err) {
            setError(err.response?.data?.message || "Could not create module.");
        } finally {
            setSaving(false);
        }
    };

    const handleSaveEditModule = async (e) => {
        e.preventDefault();
        if (!editingModule) return;
        try {
            setSaving(true);
            setError("");
            await instructorService.updateModule(editingModule.id, {
                title: editingModule.title,
                description: editingModule.description
            });
            toast.success("Module updated.");
            setEditingModule(null);
            await loadContent();
        } catch (err) {
            setError(err.response?.data?.message || "Could not update module.");
        } finally {
            setSaving(false);
        }
    };

    const moveModule = async (index, direction) => {
        const targetIndex = index + direction;
        if (targetIndex < 0 || targetIndex >= modules.length) return;
        const current = modules[index];
        const neighbor = modules[targetIndex];
        try {
            await Promise.all([
                instructorService.updateModule(current.id, { moduleOrder: neighbor.module_order }),
                instructorService.updateModule(neighbor.id, { moduleOrder: current.module_order })
            ]);
            toast.success("Module order updated.");
            await loadContent();
        } catch (err) {
            setError(err.response?.data?.message || "Unable to reorder modules.");
        }
    };

    const handleAddLesson = async (e, moduleId) => {
        e.preventDefault();
        const form = lessonForms[moduleId] || { title: "", content: "", duration: 5 };

        try {
            setSaving(true);
            setError("");
            await instructorService.createLesson({
                moduleId,
                title: form.title,
                content: form.content,
                duration: Number(form.duration)
            });
            toast.success("Lesson created.");
            setLessonForms((previous) => ({
                ...previous,
                [moduleId]: { title: "", content: "", duration: 5 }
            }));
            setShowLessonForm((previous) => ({ ...previous, [moduleId]: false }));
            await loadContent();
        } catch (err) {
            setError(err.response?.data?.message || "Could not create lesson.");
        } finally {
            setSaving(false);
        }
    };

    const handleSaveEditLesson = async (e) => {
        e.preventDefault();
        if (!editingLesson) return;
        try {
            setSaving(true);
            setError("");
            await instructorService.updateLesson(editingLesson.id, {
                title: editingLesson.title,
                content: editingLesson.content,
                duration: Number(editingLesson.duration_minutes || 5)
            });
            toast.success("Lesson updated.");
            setEditingLesson(null);
            await loadContent();
        } catch (err) {
            setError(err.response?.data?.message || "Could not update lesson.");
        } finally {
            setSaving(false);
        }
    };

    const moveLesson = async (moduleId, index, direction) => {
        const modLessons = lessons[moduleId] || [];
        const targetIndex = index + direction;
        if (targetIndex < 0 || targetIndex >= modLessons.length) return;
        const current = modLessons[index];
        const neighbor = modLessons[targetIndex];
        try {
            await Promise.all([
                instructorService.updateLesson(current.id, { lessonOrder: neighbor.lesson_order }),
                instructorService.updateLesson(neighbor.id, { lessonOrder: current.lesson_order })
            ]);
            toast.success("Lesson order updated.");
            await loadContent();
        } catch (err) {
            setError(err.response?.data?.message || "Unable to reorder lessons.");
        }
    };

    const confirmDelete = async () => {
        if (!deleteTarget) return;
        try {
            setSaving(true);
            setError("");
            if (deleteTarget.type === "module") {
                await instructorService.deleteModule(deleteTarget.item.id);
                toast.success("Module deleted.");
            } else {
                await instructorService.deleteLesson(deleteTarget.item.id);
                toast.success("Lesson deleted.");
            }
            setDeleteTarget(null);
            await loadContent();
        } catch (err) {
            setError(err.response?.data?.message || "Unable to delete item.");
        } finally {
            setSaving(false);
        }
    };

    const updateLessonForm = (moduleId, field, value) => {
        setLessonForms((previous) => ({
            ...previous,
            [moduleId]: {
                title: "",
                content: "",
                duration: 5,
                ...previous[moduleId],
                [field]: value
            }
        }));
    };

    if (loading) {
        return <div className="p-8 text-sm text-slate-500">Loading course curriculum...</div>;
    }

    return (
        <div className="min-h-screen bg-slate-50 pb-14">
            <PageHeader
                eyebrow="Curriculum Builder"
                title={course?.title || "Course Curriculum"}
                subtitle="Structure modules, author lessons with markdown and code blocks, reorder items, and attach exercises."
                breadcrumbs={[
                    { label: "My Courses", to: "/instructor/courses" },
                    { label: "Curriculum" }
                ]}
                actions={
                    <Button onClick={() => setShowModuleForm(!showModuleForm)}>
                        <Plus size={16} /> Add Module
                    </Button>
                }
            />

            <div className="mx-auto max-w-5xl space-y-5 px-3.5 sm:px-6 lg:px-8">
                {error && <ErrorBanner message={error} onRetry={loadContent} />}

                {showModuleForm && (
                    <form onSubmit={handleAddModule} className="rounded-xl border border-slate-300 bg-white p-6">
                        <h2 className="text-base font-bold text-slate-900">Create New Module</h2>
                        <div className="mt-4 space-y-4">
                            <Input
                                id="mod-title"
                                label="Module title"
                                required
                                value={moduleForm.title}
                                onChange={(e) => setModuleForm({ ...moduleForm, title: e.target.value })}
                                placeholder="e.g. HTML Foundations"
                            />
                            <Textarea
                                id="mod-desc"
                                label="Description"
                                rows={2}
                                value={moduleForm.description}
                                onChange={(e) => setModuleForm({ ...moduleForm, description: e.target.value })}
                                placeholder="Briefly describe what this module covers"
                            />
                        </div>
                        <div className="mt-4 flex justify-end gap-2">
                            <Button variant="outline" onClick={() => setShowModuleForm(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" loading={saving}>
                                <Save size={15} /> Save Module
                            </Button>
                        </div>
                    </form>
                )}

                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                        <Layers3 size={18} className="text-[#0B1F3A]" />
                        Course Modules ({modules.length})
                    </div>
                </div>

                {modules.length > 0 ? (
                    <div className="space-y-4">
                        {modules.map((module, index) => {
                            const modLessons = lessons[module.id] || [];
                            return (
                                <section key={module.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                                    <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 px-5 py-4">
                                        <button
                                            type="button"
                                            onClick={() => setExpanded((prev) => ({ ...prev, [module.id]: !prev[module.id] }))}
                                            className="flex min-w-0 flex-1 items-center gap-3 text-left"
                                        >
                                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0B1F3A] text-xs font-bold text-[#FACC15]">
                                                {index + 1}
                                            </div>
                                            <div className="min-w-0">
                                                <h3 className="truncate text-sm font-bold text-slate-900">{module.title}</h3>
                                                <p className="text-xs text-slate-500">{modLessons.length} lessons</p>
                                            </div>
                                        </button>

                                        <div className="flex items-center gap-1.5">
                                            <button
                                                type="button"
                                                title="Move module up"
                                                disabled={index === 0}
                                                onClick={() => moveModule(index, -1)}
                                                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                                            >
                                                <ArrowUp size={14} />
                                            </button>
                                            <button
                                                type="button"
                                                title="Move module down"
                                                disabled={index === modules.length - 1}
                                                onClick={() => moveModule(index, 1)}
                                                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                                            >
                                                <ArrowDown size={14} />
                                            </button>
                                            <button
                                                type="button"
                                                title="Edit module"
                                                onClick={() => setEditingModule({ ...module })}
                                                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:text-[#0B1F3A]"
                                            >
                                                <Pencil size={14} />
                                            </button>
                                            <button
                                                type="button"
                                                title="Delete module"
                                                onClick={() => setDeleteTarget({ type: "module", item: module })}
                                                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:text-rose-600"
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setExpanded((prev) => ({ ...prev, [module.id]: !prev[module.id] }))}
                                                className="p-1 text-slate-500"
                                            >
                                                {expanded[module.id] ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                                            </button>
                                        </div>
                                    </div>

                                    {editingModule?.id === module.id && (
                                        <form onSubmit={handleSaveEditModule} className="border-t border-slate-200 bg-amber-50/40 p-5 space-y-3">
                                            <h4 className="text-sm font-bold text-slate-900">Edit Module</h4>
                                            <Input
                                                required
                                                value={editingModule.title}
                                                onChange={(e) => setEditingModule({ ...editingModule, title: e.target.value })}
                                            />
                                            <Textarea
                                                rows={2}
                                                value={editingModule.description || ""}
                                                onChange={(e) => setEditingModule({ ...editingModule, description: e.target.value })}
                                            />
                                            <div className="flex justify-end gap-2">
                                                <Button variant="outline" size="sm" onClick={() => setEditingModule(null)}>
                                                    Cancel
                                                </Button>
                                                <Button type="submit" size="sm" loading={saving}>
                                                    Save Module
                                                </Button>
                                            </div>
                                        </form>
                                    )}

                                    {expanded[module.id] && (
                                        <div className="border-t border-slate-200 p-5">
                                            {module.description && (
                                                <p className="mb-4 text-sm text-slate-600">{module.description}</p>
                                            )}

                                            <div className="space-y-2.5">
                                                {modLessons.map((lesson, lessonIndex) => (
                                                    <div key={lesson.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                                                        <div className="flex flex-wrap items-center gap-3">
                                                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0B1F3A] text-[#FACC15]">
                                                                <FileText size={15} />
                                                            </div>
                                                            <div className="min-w-0 flex-1">
                                                                <p className="text-sm font-semibold text-slate-900">
                                                                    {lessonIndex + 1}. {lesson.title}
                                                                </p>
                                                                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                                                                    <Clock size={12} /> {lesson.duration_minutes || 5} min
                                                                </p>
                                                            </div>
                                                            <div className="flex items-center gap-1.5">
                                                                <button
                                                                    type="button"
                                                                    title="Move lesson up"
                                                                    disabled={lessonIndex === 0}
                                                                    onClick={() => moveLesson(module.id, lessonIndex, -1)}
                                                                    className="rounded border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                                                                >
                                                                    <ArrowUp size={13} />
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    title="Move lesson down"
                                                                    disabled={lessonIndex === modLessons.length - 1}
                                                                    onClick={() => moveLesson(module.id, lessonIndex, 1)}
                                                                    className="rounded border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                                                                >
                                                                    <ArrowDown size={13} />
                                                                </button>
                                                                <Link
                                                                    to={`/instructor/exercises/create?courseId=${id}&moduleId=${module.id}&lessonId=${lesson.id}`}
                                                                    className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0B1F3A] hover:bg-amber-50"
                                                                >
                                                                    <Code2 size={13} /> Attach Exercise
                                                                </Link>
                                                                <button
                                                                    type="button"
                                                                    title="Edit lesson"
                                                                    onClick={() => setEditingLesson({ ...lesson })}
                                                                    className="rounded border border-slate-200 bg-white p-1.5 text-slate-600 hover:text-[#0B1F3A]"
                                                                >
                                                                    <Pencil size={13} />
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    title="Delete lesson"
                                                                    onClick={() => setDeleteTarget({ type: "lesson", item: lesson })}
                                                                    className="rounded border border-slate-200 bg-white p-1.5 text-slate-500 hover:text-rose-600"
                                                                >
                                                                    <Trash2 size={13} />
                                                                </button>
                                                            </div>
                                                        </div>

                                                        {editingLesson?.id === lesson.id && (
                                                            <form onSubmit={handleSaveEditLesson} className="mt-4 space-y-3 border-t border-slate-200 pt-4">
                                                                <Input
                                                                    label="Lesson title"
                                                                    required
                                                                    value={editingLesson.title}
                                                                    onChange={(e) => setEditingLesson({ ...editingLesson, title: e.target.value })}
                                                                />
                                                                <Textarea
                                                                    label="Content (Markdown headings, lists, images, and ```html / ```css / ```js code blocks)"
                                                                    rows={6}
                                                                    className="font-mono text-xs"
                                                                    value={editingLesson.content || ""}
                                                                    onChange={(e) => setEditingLesson({ ...editingLesson, content: e.target.value })}
                                                                />
                                                                <Input
                                                                    label="Duration (minutes)"
                                                                    type="number"
                                                                    min="1"
                                                                    value={editingLesson.duration_minutes || 5}
                                                                    onChange={(e) => setEditingLesson({ ...editingLesson, duration_minutes: e.target.value })}
                                                                />
                                                                <div className="flex justify-end gap-2">
                                                                    <Button variant="outline" size="sm" onClick={() => setEditingLesson(null)}>
                                                                        Cancel
                                                                    </Button>
                                                                    <Button type="submit" size="sm" loading={saving}>
                                                                        Save Lesson
                                                                    </Button>
                                                                </div>
                                                            </form>
                                                        )}
                                                    </div>
                                                ))}

                                                {modLessons.length === 0 && (
                                                    <p className="py-2 text-xs text-slate-400">No lessons in this module yet.</p>
                                                )}
                                            </div>

                                            <div className="mt-4">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => setShowLessonForm((prev) => ({ ...prev, [module.id]: !prev[module.id] }))}
                                                >
                                                    <Plus size={14} /> Add Lesson
                                                </Button>
                                            </div>

                                            {showLessonForm[module.id] && (
                                                <form onSubmit={(e) => handleAddLesson(e, module.id)} className="mt-4 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
                                                    <h4 className="text-sm font-bold text-slate-900">New Lesson</h4>
                                                    <Input
                                                        label="Lesson title"
                                                        required
                                                        value={lessonForms[module.id]?.title || ""}
                                                        onChange={(e) => updateLessonForm(module.id, "title", e.target.value)}
                                                        placeholder="e.g. HTML Headings and Paragraphs"
                                                    />
                                                    <Textarea
                                                        label="Lesson content (supports markdown & ```code``` blocks)"
                                                        rows={6}
                                                        value={lessonForms[module.id]?.content || ""}
                                                        onChange={(e) => updateLessonForm(module.id, "content", e.target.value)}
                                                        placeholder={"# Topic Overview\nExplain the concept here...\n\n```html\n<h1>Hello World</h1>\n```"}
                                                    />
                                                    <Input
                                                        label="Duration (minutes)"
                                                        type="number"
                                                        min="1"
                                                        value={lessonForms[module.id]?.duration ?? 5}
                                                        onChange={(e) => updateLessonForm(module.id, "duration", e.target.value)}
                                                    />
                                                    <div className="flex justify-end gap-2">
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() => setShowLessonForm((prev) => ({ ...prev, [module.id]: false }))}
                                                        >
                                                            Cancel
                                                        </Button>
                                                        <Button type="submit" size="sm" loading={saving}>
                                                            Save Lesson
                                                        </Button>
                                                    </div>
                                                </form>
                                            )}
                                        </div>
                                    )}
                                </section>
                            );
                        })}
                    </div>
                ) : (
                    <EmptyState
                        icon={BookOpen}
                        title="No modules yet"
                        description="Create your first module to start organizing lessons and exercises."
                        action={<Button onClick={() => setShowModuleForm(true)}><Plus size={15} /> Add First Module</Button>}
                    />
                )}
            </div>

            <ConfirmDialog
                open={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                onConfirm={confirmDelete}
                loading={saving}
                title={`Delete ${deleteTarget?.type === "module" ? "Module" : "Lesson"}?`}
                confirmLabel="Delete"
                message={
                    deleteTarget?.type === "module"
                        ? `Delete module "${deleteTarget?.item?.title}" and all lessons inside it?`
                        : `Delete lesson "${deleteTarget?.item?.title}"?`
                }
            />
        </div>
    );
};

export default CourseContent;
