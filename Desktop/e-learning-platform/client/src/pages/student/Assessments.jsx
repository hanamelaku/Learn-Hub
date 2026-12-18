import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ClipboardList, Code2, CheckCircle2, CircleX, ArrowRight, LoaderCircle } from "lucide-react";
import learningService from "../../services/learningService";
import exerciseService from "../../services/exerciseService";
import { PageHeader, Badge, ErrorBanner } from "../../components/ui";

const Assessments = () => {
    const [quizAttempts, setQuizAttempts] = useState([]);
    const [submissions, setSubmissions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const loadHistory = async () => {
            try {
                setLoading(true);
                const [quizData, subData] = await Promise.all([
                    learningService.getQuizHistory(),
                    exerciseService.getAllMySubmissions()
                ]);
                setQuizAttempts(quizData.attempts || []);
                setSubmissions(subData.submissions || []);
            } catch (err) {
                setError(err.response?.data?.message || "Unable to load assessment history.");
            } finally {
                setLoading(false);
            }
        };
        loadHistory();
    }, []);

    if (loading) {
        return (
            <div className="flex min-h-[50vh] items-center justify-center gap-2 text-sm text-slate-600">
                <LoaderCircle className="animate-spin text-[#0B1F3A]" size={24} />
                Loading assessment records...
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 pb-14">
            <PageHeader
                eyebrow="Assessment History"
                title="Quizzes & Exercise Submissions"
                subtitle="Review your quiz attempt scores, pass/fail status, and coding exercise submissions."
            />

            <div className="mx-auto max-w-7xl space-y-5 px-3.5 sm:space-y-8 sm:px-6 lg:px-8">
                {error && <ErrorBanner message={error} />}

                {/* Quiz History */}
                <section className="rounded-xl border border-slate-200 bg-white p-6">
                    <div className="mb-5 flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                            <ClipboardList size={20} />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-slate-900">
                                Quiz Attempts ({quizAttempts.length})
                            </h2>
                            <p className="text-xs text-slate-500">Your assessment scores and completion dates</p>
                        </div>
                    </div>

                    {quizAttempts.length === 0 ? (
                        <p className="py-6 text-center text-sm text-slate-500">You haven&apos;t taken any quizzes yet.</p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead>
                                    <tr className="border-b border-slate-200 text-xs font-bold uppercase text-slate-500">
                                        <th className="py-3 pr-4">Quiz</th>
                                        <th className="py-3 pr-4">Course</th>
                                        <th className="py-3 pr-4">Score</th>
                                        <th className="py-3 pr-4">Result</th>
                                        <th className="py-3 pr-4">Date</th>
                                        <th className="py-3 text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {quizAttempts.map((attempt) => (
                                        <tr key={attempt.attempt_id} className="border-b border-slate-100 last:border-0">
                                            <td className="py-3.5 pr-4 font-semibold text-slate-900">
                                                {attempt.quiz_title}
                                            </td>
                                            <td className="py-3.5 pr-4 text-slate-600">{attempt.course_title}</td>
                                            <td className="py-3.5 pr-4 font-bold tabular-nums text-slate-900">
                                                {attempt.submitted_at
                                                    ? `${attempt.percentage}% (${attempt.score}/${attempt.total_points})`
                                                    : "In progress"}
                                            </td>
                                            <td className="py-3.5 pr-4">
                                                {attempt.submitted_at ? (
                                                    <Badge variant={attempt.passed ? "success" : "warning"}>
                                                        {attempt.passed ? "Passed" : "Not passed"}
                                                    </Badge>
                                                ) : (
                                                    <Badge variant="neutral">Unfinished</Badge>
                                                )}
                                            </td>
                                            <td className="py-3.5 pr-4 text-xs text-slate-500">
                                                {new Date(attempt.submitted_at || attempt.started_at).toLocaleString()}
                                            </td>
                                            <td className="py-3.5 text-right">
                                                <Link
                                                    to={`/student/quizzes/${attempt.quiz_id}`}
                                                    className="inline-flex items-center gap-1 text-xs font-bold text-[#1D4ED8] hover:text-[#0B1F3A]"
                                                >
                                                    {attempt.submitted_at ? "Retake" : "Resume"}
                                                    <ArrowRight size={13} />
                                                </Link>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                {/* Exercise Submissions */}
                <section className="rounded-xl border border-slate-200 bg-white p-6">
                    <div className="mb-5 flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0B1F3A] text-[#FACC15]">
                            <Code2 size={20} />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-slate-900">
                                Exercise Submissions ({submissions.length})
                            </h2>
                            <p className="text-xs text-slate-500">Automatic checking history for coding challenges</p>
                        </div>
                    </div>

                    {submissions.length === 0 ? (
                        <p className="py-6 text-center text-sm text-slate-500">You haven&apos;t submitted any coding exercises yet.</p>
                    ) : (
                        <div className="space-y-3">
                            {submissions.map((sub) => (
                                <div
                                    key={sub.id}
                                    className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4"
                                >
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            {sub.is_correct ? (
                                                <CheckCircle2 size={16} className="text-emerald-600" />
                                            ) : (
                                                <CircleX size={16} className="text-amber-600" />
                                            )}
                                            <span className="font-semibold text-slate-900">{sub.exercise_title}</span>
                                            <Badge variant="neutral">{sub.course_title}</Badge>
                                        </div>
                                        <p className="mt-1 text-sm text-slate-600">{sub.feedback}</p>
                                        <p className="mt-1 text-xs text-slate-400">
                                            Submitted {new Date(sub.submitted_at).toLocaleString()}
                                        </p>
                                    </div>

                                    <Link
                                        to={`/student/courses/${sub.course_id}/lessons/${sub.lesson_id}/exercises?exerciseId=${sub.exercise_id}`}
                                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#132E52]"
                                    >
                                        Open Exercise <ArrowRight size={13} />
                                    </Link>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
};

export default Assessments;
