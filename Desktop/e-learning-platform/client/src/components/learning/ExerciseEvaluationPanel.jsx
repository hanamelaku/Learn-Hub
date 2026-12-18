import { CheckCircle2, CircleX, History, RotateCcw } from "lucide-react";
import { Badge, Button } from "../ui";
import { ConfettiOverlay, ExerciseCelebrationBanner } from "./ExerciseCelebration";

const ExerciseEvaluationPanel = ({
    result,
    submissions = [],
    onLoadSubmission,
    celebrationId = null,
    onCelebrationComplete,
    nextExercise = null,
    onSelectNextExercise,
    courseReturnTo,
    courseReturnLabel = "Return to Course",
    onReturnAction
}) => {
    const isPassingResult = Boolean(result?.isCorrect);

    return (
        <div className="space-y-4">
            <ConfettiOverlay
                burstId={isPassingResult ? celebrationId : null}
                onComplete={onCelebrationComplete}
            />

            {result && isPassingResult && (
                <ExerciseCelebrationBanner
                    passedCount={result.passedCount ?? 0}
                    totalTests={result.totalTests ?? 0}
                    courseCompleted={Boolean(result.courseCompleted)}
                    nextExercise={nextExercise}
                    onSelectNextExercise={onSelectNextExercise}
                    courseReturnTo={courseReturnTo}
                    courseReturnLabel={courseReturnLabel}
                    onReturnAction={onReturnAction}
                />
            )}

            {result && (
                <section
                    className={`rounded-xl border p-4 sm:p-5 ${
                        result.isCorrect
                            ? "border-emerald-200 bg-emerald-50"
                            : "border-amber-200 bg-amber-50"
                    }`}
                >
                    <div className="flex items-start gap-3">
                        {result.isCorrect ? (
                            <CheckCircle2 className="shrink-0 text-emerald-600" size={22} />
                        ) : (
                            <CircleX className="shrink-0 text-amber-600" size={22} />
                        )}
                        <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <h3 className="font-bold text-slate-900">
                                    {result.isCorrect
                                        ? "All checks passed!"
                                        : "Good try! Keep practicing."}
                                </h3>
                                {result.sandboxExecuted ? (
                                    <Badge variant="success">Sandbox Executed</Badge>
                                ) : (
                                    <Badge variant="neutral">Static Source Check</Badge>
                                )}
                            </div>
                            {!result.isCorrect && (
                                <p className="mt-1 text-xs font-medium text-amber-900">
                                    Review the failed checks below, update your code, and submit again.
                                </p>
                            )}
                            <p className="mt-1 text-sm text-slate-700">{result.feedback}</p>
                            <p className="mt-2 text-xs font-bold uppercase tracking-wide text-slate-700">
                                Result: {result.passedCount} / {result.totalTests} checks passed
                                {typeof result.runtimeChecksCount === "number" &&
                                    typeof result.staticChecksCount === "number" && (
                                        <span className="ml-2 font-normal normal-case text-slate-600">
                                            ({result.runtimeChecksCount} runtime DOM/CSS,{" "}
                                            {result.staticChecksCount} source pattern)
                                        </span>
                                    )}
                            </p>
                        </div>
                    </div>

                    {result.results?.length > 0 && (
                        <div className="mt-4 space-y-2">
                            {result.results.map((test, index) => (
                                <div
                                    key={index}
                                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white bg-white/90 px-3.5 py-2.5 text-sm"
                                >
                                    <div className="min-w-0 flex-1">
                                        <p className="text-slate-800">
                                            {test.message || test.type.replaceAll("_", " ")}
                                        </p>
                                        {test.evaluationMethod && (
                                            <p className="mt-0.5 text-[11px] text-slate-500">
                                                Method: {test.evaluationMethod}
                                            </p>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        {test.validationType && (
                                            <Badge variant={test.validationType === "runtime" ? "primary" : "neutral"}>
                                                {test.validationType === "runtime" ? "Runtime" : "Static"}
                                            </Badge>
                                        )}
                                        <Badge variant={test.passed ? "success" : "danger"}>
                                            {test.passed ? "Passed" : "Failed"}
                                        </Badge>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            )}

            <section className="rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                    <History size={15} className="text-[#0B1F3A]" />
                    Saved Submissions ({submissions.length})
                </h3>

                {submissions.length === 0 ? (
                    <p className="text-sm text-slate-500">
                        You haven&apos;t submitted a solution for this exercise yet.
                    </p>
                ) : (
                    <div className="space-y-2.5">
                        {submissions.map((sub) => (
                            <div
                                key={sub.id}
                                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5"
                            >
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <Badge variant={sub.is_correct ? "success" : "warning"}>
                                            {sub.is_correct ? "Passed" : "Needs work"}
                                        </Badge>
                                        <span className="text-xs text-slate-500">
                                            {new Date(sub.submitted_at).toLocaleString()}
                                        </span>
                                    </div>
                                    <p className="mt-1.5 text-sm text-slate-700">{sub.feedback}</p>
                                </div>

                                {onLoadSubmission && (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => onLoadSubmission(sub.submitted_code)}
                                    >
                                        <RotateCcw size={13} />
                                        Load in Editor
                                    </Button>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
};

export default ExerciseEvaluationPanel;
