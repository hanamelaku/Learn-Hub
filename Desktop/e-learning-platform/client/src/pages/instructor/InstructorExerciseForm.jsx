import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
    Code2,
    Plus,
    Trash2,
    Lightbulb,
    Users,
    Eye,
    Pencil
} from "lucide-react";

import api from "../../services/api";
import exerciseService from "../../services/exerciseService";
import { useToast } from "../../context/ToastContext";
import {
    PageHeader,
    Button,
    Input,
    Textarea,
    Select,
    Badge,
    EmptyState,
    ErrorBanner,
    ConfirmDialog,
    Modal
} from "../../components/ui";

const emptyTestCase = { type: "html_element", expected: "" };

const parseTestCases = (val) => {
    if (Array.isArray(val)) return val.length ? val : [{ ...emptyTestCase }];
    try {
        const parsed = JSON.parse(val || "[]");
        return Array.isArray(parsed) && parsed.length ? parsed : [{ ...emptyTestCase }];
    } catch {
        return [{ ...emptyTestCase }];
    }
};

const InstructorExerciseForm = () => {
    const [searchParams] = useSearchParams();
    const toast = useToast();

    const [activeView, setActiveView] = useState(
        searchParams.get("lessonId") ? "create" : "manage"
    );
    const [editingId, setEditingId] = useState(null);

    const [courses, setCourses] = useState([]);
    const [modules, setModules] = useState([]);
    const [lessons, setLessons] = useState([]);
    const [existingExercises, setExistingExercises] = useState([]);

    const [courseId, setCourseId] = useState(searchParams.get("courseId") || "");
    const [moduleId, setModuleId] = useState(searchParams.get("moduleId") || "");
    const [lessonId, setLessonId] = useState(searchParams.get("lessonId") || "");

    const [title, setTitle] = useState("");
    const [instructions, setInstructions] = useState("");
    const [starterCode, setStarterCode] = useState("");
    const [expectedOutput, setExpectedOutput] = useState("");
    const [difficulty, setDifficulty] = useState("easy");
    const [testCases, setTestCases] = useState([{ ...emptyTestCase }]);

    const [submissionsModal, setSubmissionsModal] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);

    const [loadingCourses, setLoadingCourses] = useState(true);
    const [loadingExercises, setLoadingExercises] = useState(true);
    const [loadingModules, setLoadingModules] = useState(false);
    const [loadingLessons, setLoadingLessons] = useState(false);
    const [loadingSubmissions, setLoadingSubmissions] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const loadExercises = async () => {
        try {
            setLoadingExercises(true);
            const res = await exerciseService.getInstructorExercises();
            setExistingExercises(res.exercises || []);
        } catch {
            // handled on error banner if needed
        } finally {
            setLoadingExercises(false);
        }
    };

    useEffect(() => {
        api.get("/courses/instructor/my-courses")
            .then((res) => setCourses(res.data.courses || []))
            .catch((err) => setError(err.response?.data?.message || "Could not load courses."))
            .finally(() => setLoadingCourses(false));
        loadExercises();
    }, []);

    useEffect(() => {
        if (!courseId) {
            setModules([]);
            return;
        }
        setLoadingModules(true);
        api.get(`/modules/course/${courseId}`)
            .then((res) => setModules(res.data.modules || []))
            .catch((err) => setError(err.response?.data?.message || "Could not load modules."))
            .finally(() => setLoadingModules(false));
    }, [courseId]);

    useEffect(() => {
        if (!moduleId) {
            setLessons([]);
            return;
        }
        setLoadingLessons(true);
        api.get(`/lessons/module/${moduleId}`)
            .then((res) => setLessons(res.data.lessons || []))
            .catch((err) => setError(err.response?.data?.message || "Could not load lessons."))
            .finally(() => setLoadingLessons(false));
    }, [moduleId]);

    const resetForm = () => {
        setEditingId(null);
        setTitle("");
        setInstructions("");
        setStarterCode("");
        setExpectedOutput("");
        setDifficulty("easy");
        setTestCases([{ ...emptyTestCase }]);
    };

    const startEditExercise = (ex) => {
        setEditingId(ex.id);
        setLessonId(String(ex.lesson_id));
        setTitle(ex.title || "");
        setInstructions(ex.instructions || "");
        setStarterCode(ex.starter_code || "");
        setExpectedOutput(ex.expected_output || "");
        setDifficulty(ex.difficulty || "easy");
        setTestCases(parseTestCases(ex.test_cases));
        setActiveView("create");
        setError("");
    };

    const updateTestCase = (index, field, value) => {
        setTestCases((prev) =>
            prev.map((test, i) => (i === index ? { ...test, [field]: value } : test))
        );
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");

        if (!editingId && !lessonId) {
            setError("Please choose the lesson for this exercise.");
            return;
        }
        if (!title.trim() || !instructions.trim()) {
            setError("Please enter an exercise title and instructions.");
            return;
        }
        if (testCases.length === 0 || testCases.some((t) => !String(t.expected || "").trim())) {
            setError("Please complete at least one test case.");
            return;
        }

        const payload = {
            lessonId: Number(lessonId),
            title: title.trim(),
            instructions: instructions.trim(),
            starterCode,
            expectedOutput,
            difficulty,
            testCases: testCases.map((t) => ({
                type: t.type,
                expected: String(t.expected).trim()
            }))
        };

        try {
            setSaving(true);
            if (editingId) {
                await exerciseService.updateExercise(editingId, payload);
                toast.success("Exercise updated successfully.");
            } else {
                await exerciseService.createExercise(payload);
                toast.success("Exercise created and attached to lesson!");
            }
            resetForm();
            setActiveView("manage");
            await loadExercises();
        } catch (err) {
            setError(err.response?.data?.message || "Could not save exercise.");
        } finally {
            setSaving(false);
        }
    };

    const confirmDelete = async () => {
        if (!deleteTarget) return;
        try {
            setSaving(true);
            await exerciseService.deleteExercise(deleteTarget.id);
            toast.success("Exercise deleted.");
            setDeleteTarget(null);
            await loadExercises();
        } catch (err) {
            setError(err.response?.data?.message || "Could not delete exercise.");
        } finally {
            setSaving(false);
        }
    };

    const handleViewSubmissions = async (exercise) => {
        try {
            setLoadingSubmissions(true);
            setError("");
            const data = await exerciseService.getExerciseSubmissionsForInstructor(exercise.id);
            setSubmissionsModal(data);
        } catch (err) {
            setError(err.response?.data?.message || "Could not load submissions.");
        } finally {
            setLoadingSubmissions(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 pb-14">
            <PageHeader
                eyebrow="Interactive Practice"
                title="Exercise Manager"
                subtitle="Create practical coding exercises with automatic test cases and review student code submissions."
                actions={
                    activeView === "manage" ? (
                        <Button onClick={() => { resetForm(); setActiveView("create"); }}>
                            <Plus size={16} /> Create Exercise
                        </Button>
                    ) : (
                        <Button variant="outline" onClick={() => { resetForm(); setActiveView("manage"); }}>
                            Back to Exercise List
                        </Button>
                    )
                }
            />

            <div className="mx-auto max-w-6xl space-y-5 px-3.5 sm:px-6 lg:px-8">
                {error && <ErrorBanner message={error} />}

                {activeView === "manage" && (
                    <>
                        {loadingExercises ? (
                            <div className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
                                Loading exercises...
                            </div>
                        ) : existingExercises.length === 0 ? (
                            <EmptyState
                                icon={Code2}
                                title="No exercises created yet"
                                description="Attach interactive HTML, CSS, or JavaScript exercises to your lessons."
                                action={
                                    <Button onClick={() => setActiveView("create")}>
                                        <Plus size={15} /> Create First Exercise
                                    </Button>
                                }
                            />
                        ) : (
                            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-sm">
                                        <thead>
                                            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
                                                <th className="px-5 py-3.5">Exercise</th>
                                                <th className="px-5 py-3.5">Course &amp; Lesson</th>
                                                <th className="px-5 py-3.5">Difficulty</th>
                                                <th className="px-5 py-3.5">Submissions</th>
                                                <th className="px-5 py-3.5 text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {existingExercises.map((ex) => (
                                                <tr key={ex.id} className="border-b border-slate-100 last:border-0">
                                                    <td className="px-5 py-4 font-bold text-slate-900">{ex.title}</td>
                                                    <td className="px-5 py-4 text-xs text-slate-600">
                                                        {ex.course_title} · {ex.lesson_title}
                                                    </td>
                                                    <td className="px-5 py-4">
                                                        <Badge variant="primary" className="capitalize">{ex.difficulty}</Badge>
                                                    </td>
                                                    <td className="px-5 py-4 text-xs text-slate-600">
                                                        {ex.submission_count} total ({ex.passed_count} passed)
                                                    </td>
                                                    <td className="px-5 py-4 text-right">
                                                        <div className="inline-flex items-center gap-1.5">
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                loading={loadingSubmissions}
                                                                onClick={() => handleViewSubmissions(ex)}
                                                            >
                                                                <Eye size={13} /> Submissions
                                                            </Button>
                                                            <button
                                                                type="button"
                                                                title="Edit exercise"
                                                                onClick={() => startEditExercise(ex)}
                                                                className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:text-[#0B1F3A]"
                                                            >
                                                                <Pencil size={14} />
                                                            </button>
                                                            <button
                                                                type="button"
                                                                title="Delete exercise"
                                                                onClick={() => setDeleteTarget(ex)}
                                                                className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:text-rose-600"
                                                            >
                                                                <Trash2 size={14} />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </>
                )}

                {activeView === "create" && (
                    <form onSubmit={handleSubmit} className="mx-auto max-w-4xl space-y-6">
                        {!editingId && (
                            <section className="rounded-xl border border-slate-200 bg-white p-6">
                                <h2 className="text-base font-bold text-slate-900">Target Lesson</h2>
                                <p className="mt-1 text-xs text-slate-500">Select which course, module, and lesson this exercise belongs to.</p>
                                <div className="mt-4 grid gap-4 md:grid-cols-3">
                                    <Select
                                        label="Course"
                                        required
                                        value={courseId}
                                        onChange={(e) => { setCourseId(e.target.value); setModuleId(""); setLessonId(""); }}
                                    >
                                        <option value="">{loadingCourses ? "Loading..." : "Choose course"}</option>
                                        {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                                    </Select>

                                    <Select
                                        label="Module"
                                        required
                                        disabled={!courseId || loadingModules}
                                        value={moduleId}
                                        onChange={(e) => { setModuleId(e.target.value); setLessonId(""); }}
                                    >
                                        <option value="">{loadingModules ? "Loading..." : "Choose module"}</option>
                                        {modules.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
                                    </Select>

                                    <Select
                                        label="Lesson"
                                        required
                                        disabled={!moduleId || loadingLessons}
                                        value={lessonId}
                                        onChange={(e) => setLessonId(e.target.value)}
                                    >
                                        <option value="">{loadingLessons ? "Loading..." : "Choose lesson"}</option>
                                        {lessons.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
                                    </Select>
                                </div>
                            </section>
                        )}

                        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
                            <h2 className="text-base font-bold text-slate-900">
                                {editingId ? "Edit Exercise Details" : "Exercise Details"}
                            </h2>
                            <Input
                                label="Exercise title"
                                required
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="e.g. Build a Styled Card Component"
                            />
                            <Textarea
                                label="Instructions"
                                required
                                rows={4}
                                value={instructions}
                                onChange={(e) => setInstructions(e.target.value)}
                                placeholder="Describe clearly what the student should build."
                            />
                            <Select label="Difficulty" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                                <option value="easy">Easy</option>
                                <option value="medium">Medium</option>
                                <option value="hard">Hard</option>
                            </Select>
                            <Textarea
                                label="Starter code"
                                rows={6}
                                className="font-mono text-xs"
                                value={starterCode}
                                onChange={(e) => setStarterCode(e.target.value)}
                                placeholder={"<h1>Start here</h1>\n<style>\n\n</style>"}
                            />
                            <Textarea
                                label="Expected output description (optional)"
                                rows={2}
                                value={expectedOutput}
                                onChange={(e) => setExpectedOutput(e.target.value)}
                            />
                        </section>

                        <section className="rounded-xl border border-slate-200 bg-white p-6">
                            <div className="mb-4 flex items-center justify-between">
                                <div>
                                    <h2 className="text-base font-bold text-slate-900">Automated Test Cases</h2>
                                    <p className="text-xs text-slate-500">Define checks executed automatically on student submission.</p>
                                </div>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setTestCases((p) => [...p, { ...emptyTestCase }])}
                                >
                                    <Plus size={14} /> Add Test
                                </Button>
                            </div>

                            <div className="mb-4 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-slate-800">
                                <Lightbulb size={16} className="mt-0.5 shrink-0 text-[#926B00]" />
                                <p>
                                    Supports HTML element checks (e.g. <code className="font-mono">h1</code>), text checks, HTML attributes, CSS rules, JS expressions, and regex patterns.
                                </p>
                            </div>

                            <div className="space-y-3">
                                {testCases.map((test, index) => (
                                    <div key={index} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                                        <div className="mb-3 flex items-center justify-between">
                                            <span className="text-xs font-bold uppercase text-slate-600">Test {index + 1}</span>
                                            {testCases.length > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={() => setTestCases((p) => p.filter((_, i) => i !== index))}
                                                    className="text-rose-600 hover:text-rose-800"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            )}
                                        </div>
                                        <div className="grid gap-3 sm:grid-cols-2">
                                            <Select
                                                label="Check type"
                                                value={test.type}
                                                onChange={(e) => updateTestCase(index, "type", e.target.value)}
                                            >
                                                <option value="html_element">HTML element exists</option>
                                                <option value="html_text">HTML text exists</option>
                                                <option value="html_attribute">HTML attribute exists</option>
                                                <option value="css_contains">CSS contains</option>
                                                <option value="js_contains">JavaScript contains</option>
                                                <option value="regex_match">Regex match</option>
                                            </Select>
                                            <Input
                                                label="Expected value"
                                                required
                                                value={test.expected}
                                                onChange={(e) => updateTestCase(index, "expected", e.target.value)}
                                                placeholder="e.g. h1 or Welcome"
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>

                        <div className="flex justify-end gap-2.5">
                            <Button variant="outline" onClick={() => { resetForm(); setActiveView("manage"); }}>
                                Cancel
                            </Button>
                            <Button type="submit" loading={saving}>
                                {editingId ? "Save Changes" : "Create Exercise"}
                            </Button>
                        </div>
                    </form>
                )}
            </div>

            <Modal
                open={Boolean(submissionsModal)}
                onClose={() => setSubmissionsModal(null)}
                title={`Submissions: ${submissionsModal?.exercise?.title || ""}`}
                maxWidth="max-w-3xl"
            >
                {submissionsModal?.submissions?.length === 0 ? (
                    <div className="py-6 text-center text-sm text-slate-500">
                        <Users size={28} className="mx-auto mb-2 text-slate-300" />
                        No student submissions recorded for this exercise yet.
                    </div>
                ) : (
                    <div className="space-y-4">
                        {submissionsModal?.submissions?.map((sub) => (
                            <div key={sub.id} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                        <span className="font-bold text-slate-900">{sub.student_name}</span>
                                        <span className="ml-2 text-xs text-slate-500">{sub.student_email}</span>
                                    </div>
                                    <Badge variant={sub.is_correct ? "success" : "warning"}>
                                        {sub.is_correct ? "Passed" : "Needs work"}
                                    </Badge>
                                </div>
                                <p className="mt-1.5 text-xs text-slate-600">{sub.feedback}</p>
                                <pre className="mt-3 max-h-48 overflow-auto rounded-lg bg-slate-950 p-3 font-mono text-xs text-slate-100">
                                    <code>{sub.submitted_code}</code>
                                </pre>
                            </div>
                        ))}
                    </div>
                )}
            </Modal>

            <ConfirmDialog
                open={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                onConfirm={confirmDelete}
                loading={saving}
                title="Delete Exercise?"
                confirmLabel="Delete Exercise"
                message={`Delete "${deleteTarget?.title}" and all student submissions for it?`}
            />
        </div>
    );
};

export default InstructorExerciseForm;
