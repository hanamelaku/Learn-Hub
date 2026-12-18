import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
    ArrowLeft,
    ArrowRight,
    Clock,
    LoaderCircle,
    Send,
    Trophy,
    CheckCircle2,
    CircleX,
    ClipboardList,
    Play
} from "lucide-react";
import learningService from "../../services/learningService";
import { Button, Badge, ProgressBar, ConfirmDialog, ErrorBanner, WorkspaceToggleButton } from "../../components/ui";

const TakeQuiz = () => {
    const { quizId } = useParams();

    const [quiz, setQuiz] = useState(null);
    const [questions, setQuestions] = useState([]);
    const [attemptId, setAttemptId] = useState(null);
    const [started, setStarted] = useState(false);
    const [currentIdx, setCurrentIdx] = useState(0);
    const [answers, setAnswers] = useState({});
    const [secondsLeft, setSecondsLeft] = useState(null);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [result, setResult] = useState(null);

    const [loading, setLoading] = useState(true);
    const [starting, setStarting] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [workspaceExpanded, setWorkspaceExpanded] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        const loadQuizInfo = async () => {
            try {
                setLoading(true);
                setError("");
                const data = await learningService.getQuiz(quizId);
                setQuiz(data.quiz);
                setQuestions(data.questions || []);
            } catch (err) {
                setError(err.response?.data?.message || "Unable to load this quiz.");
            } finally {
                setLoading(false);
            }
        };
        loadQuizInfo();
    }, [quizId]);

    const handleStartQuiz = async () => {
        if (starting || started) return;
        try {
            setStarting(true);
            setError("");
            const attempt = await learningService.startQuiz(quizId);
            setAttemptId(attempt.attemptId);
            setStarted(true);

            const limitMins = attempt.timeLimitMinutes ?? quiz?.time_limit_minutes;
            if (limitMins && Number(limitMins) > 0) {
                const startedMs = attempt.startedAt
                    ? new Date(attempt.startedAt).getTime()
                    : Date.now();
                const endMs = startedMs + Number(limitMins) * 60 * 1000;
                const remaining = Math.max(0, Math.floor((endMs - Date.now()) / 1000));
                setSecondsLeft(remaining);
            }
        } catch (err) {
            setError(err.response?.data?.message || "Unable to start quiz attempt.");
        } finally {
            setStarting(false);
        }
    };

    const submitAnswers = useCallback(async () => {
        try {
            setSubmitting(true);
            setConfirmOpen(false);
            setError("");

            const formattedAnswers = questions.map((question) => ({
                questionId: question.id,
                answer: answers[question.id] || ""
            }));

            const data = await learningService.submitQuiz(
                quizId,
                attemptId,
                formattedAnswers
            );
            setResult(data);
        } catch (err) {
            setError(err.response?.data?.message || "Unable to submit your quiz.");
        } finally {
            setSubmitting(false);
        }
    }, [answers, attemptId, questions, quizId]);

    useEffect(() => {
        if (!started || secondsLeft === null || result || submitting) return;
        if (secondsLeft <= 0) {
            submitAnswers();
            return;
        }
        const timer = setInterval(() => {
            setSecondsLeft((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
        }, 1000);
        return () => clearInterval(timer);
    }, [started, secondsLeft, result, submitting, submitAnswers]);

    const formatTimer = (secs) => {
        const m = Math.floor(secs / 60);
        const s = secs % 60;
        return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    };

    const updateAnswer = (questionId, answer) => {
        setAnswers((previous) => ({ ...previous, [questionId]: answer }));
    };

    if (loading) {
        return (
            <div className="flex min-h-[70vh] items-center justify-center gap-2 text-sm text-slate-600">
                <LoaderCircle className="animate-spin text-[#0B1F3A]" size={24} />
                Loading assessment...
            </div>
        );
    }

    if (error && !quiz) {
        return (
            <div className="mx-auto max-w-xl px-4 py-16 text-center">
                <div className="rounded-xl border border-slate-200 bg-white p-8">
                    <h1 className="text-xl font-bold text-slate-900">Quiz Unavailable</h1>
                    <p className="mt-2 text-sm text-rose-600">{error}</p>
                    <Link
                        to="/student/my-courses"
                        className="mt-5 inline-flex rounded-lg bg-[#0B1F3A] px-5 py-2.5 text-sm font-bold text-white"
                    >
                        Return to My Courses
                    </Link>
                </div>
            </div>
        );
    }

    // STAGE 3: RESULTS
    if (result) {
        return (
            <div className="min-h-screen bg-slate-50 px-4 py-10">
                <div className={`mx-auto space-y-6 transition-all duration-200 ${workspaceExpanded ? "max-w-6xl" : "max-w-3xl"}`}>
                    <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
                        <div className={`mx-auto flex h-14 w-14 items-center justify-center rounded-xl ${
                            result.passed ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"
                        }`}>
                            <Trophy size={28} />
                        </div>

                        <h1 className="mt-4 text-2xl font-extrabold text-slate-900">
                            {quiz?.title} — Results
                        </h1>
                        <p className="mt-1 text-sm text-slate-500">{result.message}</p>

                        <div className="mx-auto my-6 max-w-xs rounded-xl border border-slate-200 bg-slate-50 p-5">
                            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Your Score</p>
                            <p className="mt-1 text-4xl font-extrabold tabular-nums text-[#0B1F3A]">
                                {result.percentage}%
                            </p>
                            <p className="mt-1 text-xs text-slate-600">
                                {result.score} / {result.totalPoints} points (Passing: {quiz?.passing_score}%)
                            </p>
                        </div>

                        <Badge variant={result.passed ? "success" : "warning"} className="px-4 py-1 text-sm">
                            {result.passed ? "Passed" : "Not Passed"}
                        </Badge>

                        <div className="mt-7 flex flex-wrap justify-center gap-3">
                            <Link
                                to={quiz?.course_id ? `/student/courses/${quiz.course_id}/learn` : "/student/my-courses"}
                                className="rounded-lg bg-[#FACC15] px-5 py-2.5 text-sm font-bold text-[#07172D] hover:bg-[#FDE047]"
                            >
                                Back to Course
                            </Link>
                            <Link
                                to="/student/assessments"
                                className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                            >
                                View Quiz History
                            </Link>
                        </div>
                    </div>

                    {result.breakdown?.length > 0 && (
                        <div className="rounded-xl border border-slate-200 bg-white p-6">
                            <div className="mb-4 flex items-center justify-between gap-2">
                                <h2 className="text-lg font-bold text-slate-900">Question Review</h2>
                                <WorkspaceToggleButton
                                    isExpanded={workspaceExpanded}
                                    onToggle={() => setWorkspaceExpanded((v) => !v)}
                                    showLabel={true}
                                    label={workspaceExpanded ? "Minimize Question Review" : "Expand Question Review"}
                                />
                            </div>
                            <div className="space-y-3">
                                {result.breakdown.map((item, idx) => (
                                    <div
                                        key={item.questionId}
                                        className={`rounded-lg border p-4 ${
                                            item.isCorrect
                                                ? "border-emerald-200 bg-emerald-50/50"
                                                : "border-rose-200 bg-rose-50/50"
                                        }`}
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <p className="text-sm font-semibold text-slate-900">
                                                {idx + 1}. {item.questionText}
                                            </p>
                                            {item.isCorrect ? (
                                                <CheckCircle2 className="shrink-0 text-emerald-600" size={18} />
                                            ) : (
                                                <CircleX className="shrink-0 text-rose-600" size={18} />
                                            )}
                                        </div>
                                        <p className="mt-2 text-xs text-slate-600">
                                            Your answer: <strong className="text-slate-900">{item.submittedAnswer || "(No answer)"}</strong>
                                        </p>
                                        {!item.isCorrect && (
                                            <p className="mt-1 text-xs text-emerald-700">
                                                Correct answer: <strong>{item.correctAnswer}</strong>
                                            </p>
                                        )}
                                        {item.explanation && (
                                            <p className="mt-2 rounded-md border border-slate-200/80 bg-white/80 px-3 py-2 text-xs leading-relaxed text-slate-700">
                                                <strong className="text-[#07172D]">Explanation:</strong> {item.explanation}
                                            </p>
                                        )}
                                        <p className="mt-1 text-[11px] text-slate-500">
                                            Points awarded: {item.pointsAwarded} / {item.maxPoints}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        );
    }

    // STAGE 1: QUIZ INTRODUCTION
    if (!started) {
        return (
            <div className="min-h-screen bg-slate-50 px-4 py-12">
                <div className="mx-auto max-w-2xl">
                    <Link
                        to={quiz?.course_id ? `/student/courses/${quiz.course_id}/learn` : "/student/my-courses"}
                        className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#0B1F3A]"
                    >
                        <ArrowLeft size={15} /> Back to Course
                    </Link>

                    <div className="rounded-xl border border-slate-200 bg-white p-7 sm:p-8">
                        <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#0B1F3A] text-[#FACC15]">
                                <ClipboardList size={22} />
                            </div>
                            <div>
                                <p className="text-xs font-bold uppercase tracking-wider text-[#926B00]">Course Assessment</p>
                                <h1 className="text-2xl font-extrabold text-slate-900">{quiz?.title}</h1>
                            </div>
                        </div>

                        {quiz?.description && (
                            <p className="mt-4 text-sm leading-6 text-slate-600">{quiz.description}</p>
                        )}

                        {error && (
                            <div className="mt-4">
                                <ErrorBanner message={error} />
                            </div>
                        )}

                        <div className="mt-6 grid grid-cols-3 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-center">
                            <div>
                                <p className="text-xs text-slate-500">Questions</p>
                                <p className="mt-1 text-lg font-extrabold text-slate-900">{questions.length}</p>
                            </div>
                            <div>
                                <p className="text-xs text-slate-500">Time Limit</p>
                                <p className="mt-1 text-lg font-extrabold text-slate-900">
                                    {quiz?.time_limit_minutes ? `${quiz.time_limit_minutes} min` : "Untimed"}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs text-slate-500">Passing Score</p>
                                <p className="mt-1 text-lg font-extrabold text-slate-900">{quiz?.passing_score}%</p>
                            </div>
                        </div>

                        <div className="mt-6 space-y-2 text-sm text-slate-600">
                            <h2 className="font-bold text-slate-900">Instructions</h2>
                            <ul className="list-disc space-y-1 pl-5 text-xs leading-5">
                                <li>You can navigate freely between questions using Previous, Next, or the question navigator.</li>
                                <li>If a time limit is configured, your attempt will be submitted automatically when time expires.</li>
                                <li>You will receive your score and answer breakdown immediately after submission.</li>
                            </ul>
                        </div>

                        <div className="mt-7 flex items-center justify-end gap-3 border-t border-slate-100 pt-5">
                            <Button
                                variant="primary"
                                size="lg"
                                loading={starting}
                                disabled={questions.length === 0}
                                onClick={handleStartQuiz}
                            >
                                <Play size={16} />
                                {questions.length === 0 ? "No Questions Available" : "Start Quiz"}
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // STAGE 2: QUESTION-BY-QUESTION ASSESSMENT WORKSPACE
    const currentQuestion = questions[currentIdx];
    const answeredCount = questions.filter((q) => Boolean((answers[q.id] || "").trim())).length;
    const progressPct = questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;

    let options = currentQuestion?.options || [];
    if (typeof options === "string") {
        try {
            options = JSON.parse(options);
        } catch {
            options = [];
        }
    }

    return (
        <div className="min-h-screen bg-slate-50 pb-14">
            <header className="sticky top-14 z-20 border-b border-slate-200 bg-white px-4 py-3 lg:top-0">
                <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900">{quiz?.title}</p>
                        <p className="text-xs text-slate-500">
                            Question {currentIdx + 1} of {questions.length} · {answeredCount} answered
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        {secondsLeft !== null && (
                            <Badge variant={secondsLeft <= 60 ? "danger" : "primary"} className="px-3 py-1 tabular-nums">
                                <Clock size={14} /> {formatTimer(secondsLeft)}
                            </Badge>
                        )}
                        <Button
                            variant="success"
                            size="sm"
                            loading={submitting}
                            onClick={() => setConfirmOpen(true)}
                        >
                            <Send size={14} /> Submit Quiz
                        </Button>
                    </div>
                </div>
            </header>

            <div className={`mx-auto grid gap-6 px-4 py-8 transition-all duration-200 ${workspaceExpanded ? "max-w-6xl grid-cols-1" : "max-w-5xl lg:grid-cols-[1fr_260px]"}`}>
                {/* Active Question */}
                <div className="space-y-5">
                    {error && <ErrorBanner message={error} />}

                    <div className={`rounded-xl border border-slate-200 bg-white ${workspaceExpanded ? "p-7 sm:p-9" : "p-6"}`}>
                        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
                            <span className="text-xs font-bold uppercase tracking-wider text-[#926B00]">
                                Question {currentIdx + 1}
                            </span>
                            <div className="flex items-center gap-2">
                                <Badge variant="neutral">{currentQuestion?.points} pts</Badge>
                                <WorkspaceToggleButton
                                    isExpanded={workspaceExpanded}
                                    onToggle={() => setWorkspaceExpanded((v) => !v)}
                                    showLabel={true}
                                    label={workspaceExpanded ? "Minimize Quiz Panel" : "Expand Quiz Panel"}
                                />
                            </div>
                        </div>

                        <h2 className="text-lg font-bold leading-7 text-slate-900">
                            {currentQuestion?.question_text}
                        </h2>

                        {currentQuestion?.question_type === "multiple_choice" && (
                            <div className="mt-5 space-y-2.5">
                                {options.map((option, optionIndex) => (
                                    <label
                                        key={optionIndex}
                                        className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3.5 text-sm transition ${
                                            answers[currentQuestion.id] === option
                                                ? "border-[#0B1F3A] bg-amber-50/70 font-semibold text-[#07172D]"
                                                : "border-slate-200 text-slate-700 hover:bg-slate-50"
                                        }`}
                                    >
                                        <input
                                            type="radio"
                                            name={`question-${currentQuestion.id}`}
                                            value={option}
                                            checked={answers[currentQuestion.id] === option}
                                            onChange={() => updateAnswer(currentQuestion.id, option)}
                                            className="accent-[#0B1F3A]"
                                        />
                                        <span>{option}</span>
                                    </label>
                                ))}
                            </div>
                        )}

                        {currentQuestion?.question_type === "true_false" && (
                            <div className="mt-5 grid grid-cols-2 gap-3">
                                {["true", "false"].map((option) => (
                                    <label
                                        key={option}
                                        className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg border p-4 text-sm font-semibold capitalize transition ${
                                            answers[currentQuestion.id] === option
                                                ? "border-[#0B1F3A] bg-amber-50/70 text-[#07172D]"
                                                : "border-slate-200 text-slate-700 hover:bg-slate-50"
                                        }`}
                                    >
                                        <input
                                            type="radio"
                                            name={`question-${currentQuestion.id}`}
                                            value={option}
                                            checked={answers[currentQuestion.id] === option}
                                            onChange={() => updateAnswer(currentQuestion.id, option)}
                                            className="accent-[#0B1F3A]"
                                        />
                                        {option}
                                    </label>
                                ))}
                            </div>
                        )}

                        {currentQuestion?.question_type === "short_answer" && (
                            <input
                                type="text"
                                value={answers[currentQuestion.id] || ""}
                                onChange={(e) => updateAnswer(currentQuestion.id, e.target.value)}
                                placeholder="Type your answer..."
                                className="mt-5 w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-[#0B1F3A] focus:ring-3 focus:ring-[#FACC15]/30"
                            />
                        )}
                    </div>

                    <div className="flex items-center justify-between">
                        <Button
                            variant="outline"
                            disabled={currentIdx <= 0}
                            onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                        >
                            <ArrowLeft size={15} /> Previous
                        </Button>

                        {currentIdx < questions.length - 1 ? (
                            <Button
                                variant="primary"
                                onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                            >
                                Next <ArrowRight size={15} />
                            </Button>
                        ) : (
                            <Button variant="success" onClick={() => setConfirmOpen(true)}>
                                <Send size={15} /> Finish & Submit
                            </Button>
                        )}
                    </div>
                </div>

                {/* Question Navigator Sidebar */}
                {!workspaceExpanded && (
                <aside className="h-fit rounded-xl border border-slate-200 bg-white p-5">
                    <ProgressBar value={progressPct} label="Progress" size="sm" />

                    <p className="mt-5 mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                        Questions
                    </p>
                    <div className="grid grid-cols-5 gap-2">
                        {questions.map((q, idx) => {
                            const isAnswered = Boolean((answers[q.id] || "").trim());
                            const isCurrent = idx === currentIdx;
                            return (
                                <button
                                    key={q.id}
                                    type="button"
                                    onClick={() => setCurrentIdx(idx)}
                                    className={`flex h-9 items-center justify-center rounded-lg text-xs font-bold transition ${
                                        isCurrent
                                            ? "bg-[#0B1F3A] text-[#FACC15] ring-2 ring-[#FACC15]/60"
                                            : isAnswered
                                            ? "border border-emerald-300 bg-emerald-50 text-emerald-800"
                                            : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                                    }`}
                                >
                                    {idx + 1}
                                </button>
                            );
                        })}
                    </div>
                </aside>
                )}
            </div>

            <ConfirmDialog
                open={confirmOpen}
                onClose={() => setConfirmOpen(false)}
                onConfirm={submitAnswers}
                loading={submitting}
                variant="primary"
                title="Submit Quiz Assessment?"
                confirmLabel="Submit Quiz"
                message={`You have answered ${answeredCount} out of ${questions.length} questions. Once submitted, your answers will be graded immediately.`}
            />
        </div>
    );
};

export default TakeQuiz;
