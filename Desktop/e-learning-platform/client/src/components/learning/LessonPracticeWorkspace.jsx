import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Code2, ExternalLink } from "lucide-react";
import CodeEditor from "../editor/CodeEditor";
import ExerciseEvaluationPanel from "./ExerciseEvaluationPanel";
import exerciseService from "../../services/exerciseService";
import { useToast } from "../../context/ToastContext";
import { Badge, ErrorBanner, WorkspaceToggleButton } from "../ui";

const LessonPracticeWorkspace = ({
    courseId,
    lessonId,
    lessonTitle,
    exercises = [],
    selectedExerciseId,
    onSelectExerciseId,
    practiceMode = "exercise",
    onChangeMode,
    sandboxStarter = "",
    onExercisePassed,
    isExpanded = false,
    onToggleExpand,
    className = ""
}) => {
    const toast = useToast();
    const hasExercises = exercises.length > 0;
    const isSandboxTab = !hasExercises || practiceMode === "sandbox";

    const activeExercise =
        exercises.find((ex) => Number(ex.id) === Number(selectedExerciseId)) ||
        exercises[0] ||
        null;

    const [editorStarter, setEditorStarter] = useState("");
    const [submissions, setSubmissions] = useState([]);
    const [result, setResult] = useState(null);
    const [celebrationId, setCelebrationId] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    const handleCelebrationComplete = useCallback(() => {
        setCelebrationId(null);
    }, []);

    const activeExerciseIndex = activeExercise
        ? exercises.findIndex((ex) => Number(ex.id) === Number(activeExercise.id))
        : -1;
    const nextExercise =
        exercises.length > 1 && activeExerciseIndex >= 0
            ? exercises.find(
                  (ex, idx) => idx > activeExerciseIndex && !ex.isCompleted
              ) ||
              exercises.find((ex) => Number(ex.id) !== Number(activeExercise?.id) && !ex.isCompleted) ||
              exercises[(activeExerciseIndex + 1) % exercises.length]
            : null;

    const loadSubmissions = async (exerciseId) => {
        if (!exerciseId) {
            setSubmissions([]);
            return;
        }
        try {
            const data = await exerciseService.getMyExerciseSubmissions(exerciseId);
            setSubmissions(data.submissions || []);
        } catch {
            setSubmissions([]);
        }
    };

    useEffect(() => {
        setResult(null);
        setError("");
        if (!isSandboxTab && activeExercise) {
            setEditorStarter(activeExercise.starter_code || "");
            loadSubmissions(activeExercise.id);
        } else {
            setSubmissions([]);
        }
    }, [lessonId, activeExercise?.id, isSandboxTab]);

    const handleSubmit = async (submittedCode, executionSnapshot) => {
        if (!activeExercise || submitting) return;

        try {
            setSubmitting(true);
            setError("");
            setResult(null);
            setCelebrationId(null);

            const response = await exerciseService.submitExercise(
                activeExercise.id,
                submittedCode,
                executionSnapshot
            );

            setResult(response);
            if (response.isCorrect) {
                setCelebrationId(response.submissionId || Date.now());
            } else {
                setCelebrationId(null);
            }
            await loadSubmissions(activeExercise.id);

            if (response.isCorrect) {
                toast.success(
                    response.courseCompleted
                        ? "Exercise passed & your course certificate is ready!"
                        : "Exercise solution passed!"
                );
                if (onExercisePassed) {
                    await onExercisePassed(activeExercise.id, response);
                }
            } else {
                toast.info("Submission checked — review the test case feedback below.");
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

    return (
        <section
            id="lesson-coding-workspace"
            className={`space-y-4 rounded-xl border bg-white p-5 transition-all duration-200 sm:p-6 ${
                isExpanded
                    ? "border-[#0B1F3A]/30 shadow-md ring-1 ring-[#FACC15]/40"
                    : "border-slate-200 shadow-xs"
            } ${className}`}
        >
            {/* Connected Workspace Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0B1F3A] text-[#FACC15]">
                        <Code2 size={18} />
                    </div>
                    <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#926B00]">
                            Practice Workspace · {lessonTitle}
                        </p>
                        <h2 className="text-lg font-extrabold text-slate-900">
                            {hasExercises
                                ? "Lesson Exercises & Code Sandbox"
                                : "Code Practice Editor"}
                        </h2>
                    </div>
                </div>

                <div className="flex items-center gap-2.5">
                    {activeExercise && !isSandboxTab && (
                        <Link
                            to={`/student/courses/${courseId}/lessons/${lessonId}/exercises?exerciseId=${activeExercise.id}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#0B1F3A]"
                        >
                            Full-screen view <ExternalLink size={12} />
                        </Link>
                    )}
                    {onToggleExpand && (
                        <WorkspaceToggleButton
                            isExpanded={isExpanded}
                            onToggle={onToggleExpand}
                            showLabel={true}
                            label={
                                isExpanded
                                    ? "Minimize Coding Workspace"
                                    : "Expand Coding Workspace"
                            }
                        />
                    )}
                </div>
            </div>

            {/* Exercise & Sandbox Selector Tabs */}
            {hasExercises && (
                <div className="flex flex-wrap gap-2">
                    {exercises.map((ex, idx) => {
                        const selected =
                            !isSandboxTab && Number(activeExercise?.id) === Number(ex.id);
                        return (
                            <button
                                key={ex.id}
                                type="button"
                                onClick={() => {
                                    setCelebrationId(null);
                                    onChangeMode?.("exercise");
                                    onSelectExerciseId?.(ex.id);
                                }}
                                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold transition ${
                                    selected
                                        ? "border-[#0B1F3A] bg-[#0B1F3A] text-white"
                                        : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                                }`}
                            >
                                {ex.isCompleted && (
                                    <CheckCircle2
                                        size={13}
                                        className={selected ? "text-[#FACC15]" : "text-emerald-600"}
                                    />
                                )}
                                Exercise {idx + 1}: {ex.title}
                            </button>
                        );
                    })}

                    <button
                        type="button"
                        onClick={() => {
                            setCelebrationId(null);
                            onChangeMode?.("sandbox");
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold transition ${
                            isSandboxTab
                                ? "border-[#FACC15] bg-[#FACC15] text-[#07172D]"
                                : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                        }`}
                    >
                        <Code2 size={13} />
                        Free Practice Sandbox
                    </button>
                </div>
            )}

            {error && <ErrorBanner message={error} />}

            {/* Exercise Details Card (when in Exercise mode) */}
            {!isSandboxTab && activeExercise && (
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-base font-bold text-slate-900">
                            {activeExercise.title}
                        </h3>
                        <div className="flex flex-wrap items-center gap-1.5">
                            {activeExercise.isCompleted && (
                                <Badge variant="success">
                                    <CheckCircle2 size={12} /> Completed
                                </Badge>
                            )}
                            {activeExercise.marks != null && (
                                <Badge variant="neutral">{activeExercise.marks} Marks</Badge>
                            )}
                            <Badge variant="primary" className="capitalize">
                                {activeExercise.difficulty || "easy"}
                            </Badge>
                        </div>
                    </div>

                    <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">
                        {activeExercise.instructions}
                    </p>

                    {activeExercise.hints && (
                        <details className="rounded-lg border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-900">
                            <summary className="cursor-pointer font-bold">
                                Need a hint? Click to reveal guidance
                            </summary>
                            <p className="mt-1.5 leading-relaxed">{activeExercise.hints}</p>
                        </details>
                    )}

                    {activeExercise.expected_output && (
                        <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                Expected Output
                            </p>
                            <p className="mt-1 text-xs text-slate-700">
                                {activeExercise.expected_output}
                            </p>
                        </div>
                    )}
                </div>
            )}

            {/* Embedded Monaco Code Editor */}
            {!isSandboxTab && activeExercise ? (
                <>
                    <CodeEditor
                        key={`ex-${activeExercise.id}-${editorStarter.length}`}
                        starterCode={editorStarter}
                        onSubmit={handleSubmit}
                        isSubmitting={submitting}
                        title={`Exercise: ${activeExercise.title}`}
                        isExpanded={isExpanded}
                        onToggleExpand={onToggleExpand}
                    />

                    <ExerciseEvaluationPanel
                        result={result}
                        submissions={submissions}
                        onLoadSubmission={(submitted) => setEditorStarter(submitted)}
                        celebrationId={celebrationId}
                        onCelebrationComplete={handleCelebrationComplete}
                        nextExercise={nextExercise}
                        onSelectNextExercise={(ex) => {
                            setCelebrationId(null);
                            onChangeMode?.("exercise");
                            onSelectExerciseId?.(ex.id);
                        }}
                        onReturnAction={isExpanded ? onToggleExpand : undefined}
                        courseReturnTo={!isExpanded && courseId ? `/courses/${courseId}` : undefined}
                        courseReturnLabel={isExpanded ? "Back to Lesson" : "Return to Course"}
                    />
                </>
            ) : (
                <CodeEditor
                    starterCode={sandboxStarter}
                    showExamples={true}
                    autoRun={true}
                    title={`Interactive Sandbox — ${lessonTitle}`}
                    isExpanded={isExpanded}
                    onToggleExpand={onToggleExpand}
                />
            )}
        </section>
    );
};

export default LessonPracticeWorkspace;
