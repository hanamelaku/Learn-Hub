import { useCallback, useEffect, useState } from "react";
import { useParams, Link, useSearchParams } from "react-router-dom";
import {
    ArrowLeft,
    CheckCircle2,
    ClipboardList,
    LoaderCircle
} from "lucide-react";

import CodeEditor from "../../components/editor/CodeEditor";
import ExerciseEvaluationPanel from "../../components/learning/ExerciseEvaluationPanel";
import exerciseService from "../../services/exerciseService";
import { useToast } from "../../context/ToastContext";
import { PageHeader, Badge, EmptyState, ErrorBanner, WorkspaceToggleButton } from "../../components/ui";

const LessonExercises = () => {
    const { courseId, lessonId } = useParams();
    const [searchParams] = useSearchParams();
    const toast = useToast();

    const [exercises, setExercises] = useState([]);
    const [selectedExercise, setSelectedExercise] = useState(null);
    const [editorStarter, setEditorStarter] = useState("");
    const [submissions, setSubmissions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [workspaceExpanded, setWorkspaceExpanded] = useState(false);
    const [error, setError] = useState("");
    const [result, setResult] = useState(null);
    const [celebrationId, setCelebrationId] = useState(null);

    const handleCelebrationComplete = useCallback(() => {
        setCelebrationId(null);
    }, []);

    const selectedIndex = selectedExercise
        ? exercises.findIndex((ex) => Number(ex.id) === Number(selectedExercise.id))
        : -1;
    const nextExercise =
        exercises.length > 1 && selectedIndex >= 0
            ? exercises.find((ex, idx) => idx > selectedIndex && !ex.isCompleted) ||
              exercises.find((ex) => Number(ex.id) !== Number(selectedExercise?.id) && !ex.isCompleted) ||
              exercises[(selectedIndex + 1) % exercises.length]
            : null;

    const loadSubmissions = async (exerciseId) => {
        try {
            const data = await exerciseService.getMyExerciseSubmissions(exerciseId);
            setSubmissions(data.submissions || []);
        } catch {
            setSubmissions([]);
        }
    };

    useEffect(() => {
        const loadExercises = async () => {
            try {
                setLoading(true);
                setError("");

                const data = await exerciseService.getExercisesByLesson(lessonId);
                const exerciseList = data.exercises || [];
                setExercises(exerciseList);

                const targetId = searchParams.get("exerciseId");
                const found = targetId
                    ? exerciseList.find((ex) => String(ex.id) === String(targetId))
                    : exerciseList[0];

                const chosen = found || exerciseList[0] || null;
                if (chosen) {
                    setSelectedExercise(chosen);
                    setEditorStarter(chosen.starter_code || "");
                    await loadSubmissions(chosen.id);
                }
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    "Unable to load exercises. Please try again."
                );
            } finally {
                setLoading(false);
            }
        };

        loadExercises();
    }, [lessonId]);

    const handleSubmit = async (submittedCode, executionSnapshot) => {
        if (!selectedExercise || submitting) return;

        try {
            setSubmitting(true);
            setError("");
            setResult(null);
            setCelebrationId(null);

            const response = await exerciseService.submitExercise(
                selectedExercise.id,
                submittedCode,
                executionSnapshot
            );

            setResult(response);
            if (response.isCorrect) {
                setCelebrationId(response.submissionId || Date.now());
            } else {
                setCelebrationId(null);
            }
            await loadSubmissions(selectedExercise.id);

            if (response.isCorrect) {
                toast.success("All test cases passed!");
                setExercises((prev) =>
                    prev.map((ex) =>
                        ex.id === selectedExercise.id
                            ? { ...ex, isCompleted: true }
                            : ex
                    )
                );
                setSelectedExercise((prev) => (prev ? { ...prev, isCompleted: true } : prev));
            } else {
                toast.info("Submission checked — review the feedback below.");
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Your submission could not be checked. Please try again."
            );
        } finally {
            setSubmitting(false);
        }
    };

    const selectExercise = async (exercise) => {
        setSelectedExercise(exercise);
        setEditorStarter(exercise.starter_code || "");
        setResult(null);
        setCelebrationId(null);
        setError("");
        await loadSubmissions(exercise.id);
    };

    if (loading) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center gap-2 text-sm text-slate-600">
                <LoaderCircle className="animate-spin text-[#0B1F3A]" size={22} />
                Loading lesson exercises...
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 pb-14">
            <PageHeader
                eyebrow="Practice"
                title="Lesson Exercises"
                subtitle="Submit your code and check your results."
                breadcrumbs={[
                    { label: "My Courses", to: "/student/my-courses" },
                    ...(courseId ? [{ label: "Lesson", to: `/student/courses/${courseId}/learn?lessonId=${lessonId}` }] : []),
                    { label: "Exercises" }
                ]}
                actions={
                    <Link
                        to={courseId ? `/student/courses/${courseId}/learn?lessonId=${lessonId}` : "/student/my-courses"}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/5 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-white/12"
                    >
                        <ArrowLeft size={15} /> Back to Lesson
                    </Link>
                }
            />

            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                {error && (
                    <div className="mb-6">
                        <ErrorBanner message={error} />
                    </div>
                )}

                {exercises.length === 0 ? (
                    <EmptyState
                        icon={ClipboardList}
                        title="No exercises in this lesson yet"
                        description="Practice exercises will appear here when added by your instructor."
                    />
                ) : (
                    <div className={`grid gap-6 ${workspaceExpanded ? "grid-cols-1" : "lg:grid-cols-[260px_1fr]"}`}>
                        {/* Exercise List */}
                        {!workspaceExpanded && (
                            <aside className="h-fit rounded-xl border border-slate-200 bg-white p-4">
                            <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                                Challenges ({exercises.length})
                            </h2>
                            <div className="space-y-1.5">
                                {exercises.map((exercise, index) => (
                                    <button
                                        key={exercise.id}
                                        type="button"
                                        onClick={() => selectExercise(exercise)}
                                        className={`w-full rounded-lg p-3 text-left transition ${
                                            selectedExercise?.id === exercise.id
                                                ? "bg-[#0B1F3A] text-white shadow-xs"
                                                : "text-slate-700 hover:bg-slate-100"
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className={`text-[11px] font-bold uppercase ${selectedExercise?.id === exercise.id ? "text-[#FACC15]" : "text-slate-400"}`}>
                                                Exercise {index + 1}
                                            </span>
                                            {exercise.isCompleted && (
                                                <CheckCircle2 size={14} className={selectedExercise?.id === exercise.id ? "text-[#FACC15]" : "text-emerald-600"} />
                                            )}
                                        </div>
                                        <span className="mt-1 block text-sm font-semibold">{exercise.title}</span>
                                        <span className={`mt-1.5 inline-block text-xs capitalize ${selectedExercise?.id === exercise.id ? "text-slate-300" : "text-slate-500"}`}>
                                            {exercise.difficulty || "Easy"}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </aside>
                        )}

                        {/* Active Exercise Workspace */}
                        <main className="min-w-0 space-y-5">
                            <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <h2 className="text-xl font-bold text-slate-900">
                                        {selectedExercise?.title}
                                    </h2>
                                    <div className="flex flex-wrap items-center gap-2">
                                        {selectedExercise?.isCompleted && (
                                            <Badge variant="success">
                                                <CheckCircle2 size={13} /> Completed
                                            </Badge>
                                        )}
                                        {selectedExercise?.marks != null && (
                                            <Badge variant="neutral">
                                                {selectedExercise.marks} Marks
                                            </Badge>
                                        )}
                                        <Badge variant="primary" className="capitalize">
                                            {selectedExercise?.difficulty || "Easy"}
                                        </Badge>
                                        <WorkspaceToggleButton
                                            isExpanded={workspaceExpanded}
                                            onToggle={() => setWorkspaceExpanded((v) => !v)}
                                            showLabel={true}
                                            label={workspaceExpanded ? "Minimize Exercise Workspace" : "Expand Exercise Workspace"}
                                        />
                                    </div>
                                </div>

                                <div className="mt-4 border-t border-slate-100 pt-4">
                                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                        Instructions
                                    </h3>
                                    <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-700">
                                        {selectedExercise?.instructions}
                                    </p>
                                </div>

                                {selectedExercise?.hints && (
                                    <details className="mt-4 rounded-lg border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
                                        <summary className="cursor-pointer font-bold">
                                            Need a hint? Click to reveal guidance
                                        </summary>
                                        <p className="mt-1.5 leading-relaxed">{selectedExercise.hints}</p>
                                    </details>
                                )}

                                {selectedExercise?.expected_output && (
                                    <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
                                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                            Expected Output
                                        </h3>
                                        <p className="mt-1.5 whitespace-pre-wrap text-sm text-slate-700">
                                            {selectedExercise.expected_output}
                                        </p>
                                    </div>
                                )}
                            </section>

                            <CodeEditor
                                key={`${selectedExercise?.id}-${editorStarter.length}`}
                                starterCode={editorStarter}
                                onSubmit={handleSubmit}
                                isSubmitting={submitting}
                                title={`Exercise: ${selectedExercise?.title || "Code Editor"}`}
                                isExpanded={workspaceExpanded}
                                onToggleExpand={() => setWorkspaceExpanded((v) => !v)}
                            />

                            <ExerciseEvaluationPanel
                                result={result}
                                submissions={submissions}
                                onLoadSubmission={(submitted) => setEditorStarter(submitted)}
                                celebrationId={celebrationId}
                                onCelebrationComplete={handleCelebrationComplete}
                                nextExercise={nextExercise}
                                onSelectNextExercise={selectExercise}
                                courseReturnTo={
                                    courseId
                                        ? `/student/courses/${courseId}/learn?lessonId=${lessonId}`
                                        : "/student/my-courses"
                                }
                                courseReturnLabel="Return to Course"
                            />
                        </main>
                    </div>
                )}
            </div>
        </div>
    );
};

export default LessonExercises;
