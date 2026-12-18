import { useEffect, useState } from "react";
import {
    ClipboardList,
    Plus,
    CheckCircle2,
    Save,
    Send,
    Trash2,
    Eye,
    EyeOff,
    Users,
    ArrowLeft
} from "lucide-react";
import instructorService from "../../services/instructorService";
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
    ConfirmDialog
} from "../../components/ui";

const InstructorQuizzes = () => {
    const toast = useToast();
    const [courses, setCourses] = useState([]);
    const [quizzes, setQuizzes] = useState([]);
    const [selectedQuizData, setSelectedQuizData] = useState(null);
    const [viewMode, setViewMode] = useState("list"); // "list" | "create" | "manage"

    const [quizTitle, setQuizTitle] = useState("");
    const [quizDescription, setQuizDescription] = useState("");
    const [courseId, setCourseId] = useState("");
    const [timeLimit, setTimeLimit] = useState(20);
    const [passingScore, setPassingScore] = useState(70);

    const [questionText, setQuestionText] = useState("");
    const [questionType, setQuestionType] = useState("multiple_choice");
    const [optionsText, setOptionsText] = useState("Option A\nOption B\nOption C\nOption D");
    const [correctAnswer, setCorrectAnswer] = useState("");
    const [points, setPoints] = useState(1);

    const [deleteTarget, setDeleteTarget] = useState(null); // { type: 'quiz'|'question', item }
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const loadAll = async () => {
        try {
            setLoading(true);
            setError("");
            const [courseData, quizData] = await Promise.all([
                instructorService.getMyCourses(),
                instructorService.getInstructorQuizzes()
            ]);
            const ownedCourses = courseData.courses || [];
            setCourses(ownedCourses);
            if (ownedCourses.length && !courseId) setCourseId(String(ownedCourses[0].id));
            setQuizzes(quizData.quizzes || []);
        } catch (err) {
            setError(err.response?.data?.message || "Unable to load quizzes.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAll();
    }, []);

    const openManageQuiz = async (qId) => {
        try {
            setLoading(true);
            setError("");
            const data = await instructorService.manageQuizDetails(qId);
            setSelectedQuizData(data);
            setViewMode("manage");
        } catch (err) {
            setError(err.response?.data?.message || "Unable to load quiz details.");
        } finally {
            setLoading(false);
        }
    };

    const handleCreateQuiz = async (e) => {
        e.preventDefault();
        try {
            setSaving(true);
            setError("");

            const data = await instructorService.createQuiz({
                courseId: Number(courseId),
                title: quizTitle,
                description: quizDescription,
                timeLimitMinutes: timeLimit === "" ? null : Number(timeLimit),
                passingScore: Number(passingScore)
            });

            toast.success("Quiz created! Add questions below.");
            setQuizTitle("");
            setQuizDescription("");
            await loadAll();
            await openManageQuiz(data.quizId);
        } catch (err) {
            setError(err.response?.data?.message || "Unable to create quiz.");
        } finally {
            setSaving(false);
        }
    };

    const handleAddQuestion = async (e) => {
        e.preventDefault();
        if (!selectedQuizData?.quiz?.id) return;
        try {
            setSaving(true);
            setError("");

            const options = questionType === "multiple_choice"
                ? optionsText.split("\n").map((option) => option.trim()).filter(Boolean)
                : questionType === "true_false" ? ["true", "false"] : null;

            await instructorService.addQuestion(selectedQuizData.quiz.id, {
                questionText,
                questionType,
                options,
                correctAnswer: correctAnswer.trim(),
                points: Number(points)
            });

            toast.success("Question added.");
            setQuestionText("");
            setCorrectAnswer("");
            await openManageQuiz(selectedQuizData.quiz.id);
            await loadAll();
        } catch (err) {
            setError(err.response?.data?.message || "Unable to add question.");
        } finally {
            setSaving(false);
        }
    };

    const handleTogglePublish = async (quiz) => {
        try {
            setError("");
            const next = !Boolean(quiz.is_published);
            await instructorService.updateQuizPublication(quiz.id, next);
            toast.success(next ? "Quiz published!" : "Quiz unpublished.");
            await loadAll();
            if (selectedQuizData?.quiz?.id === quiz.id) {
                await openManageQuiz(quiz.id);
            }
        } catch (err) {
            setError(err.response?.data?.message || "Unable to update publication.");
        }
    };

    const confirmDelete = async () => {
        if (!deleteTarget) return;
        try {
            setSaving(true);
            setError("");
            if (deleteTarget.type === "quiz") {
                await instructorService.deleteQuiz(deleteTarget.item.id);
                toast.success("Quiz deleted.");
                if (selectedQuizData?.quiz?.id === deleteTarget.item.id) {
                    setSelectedQuizData(null);
                    setViewMode("list");
                }
                await loadAll();
            } else {
                await instructorService.deleteQuestion(deleteTarget.item.id);
                toast.success("Question deleted.");
                await openManageQuiz(selectedQuizData.quiz.id);
            }
            setDeleteTarget(null);
        } catch (err) {
            setError(err.response?.data?.message || "Unable to delete item.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 pb-14">
            <PageHeader
                eyebrow="Assessment Tools"
                title="Quiz Manager"
                subtitle="Create course quizzes, author multiple-choice, true/false, and short-answer questions, and inspect student attempts."
                actions={
                    viewMode === "list" ? (
                        <Button onClick={() => { setViewMode("create"); setError(""); }}>
                            <Plus size={16} /> Create New Quiz
                        </Button>
                    ) : (
                        <Button
                            variant="outline"
                            onClick={() => { setViewMode("list"); setSelectedQuizData(null); setError(""); }}
                        >
                            <ArrowLeft size={15} /> All Quizzes
                        </Button>
                    )
                }
            />

            <div className="mx-auto max-w-6xl space-y-5 px-3.5 sm:px-6 lg:px-8">
                {error && <ErrorBanner message={error} />}

                {viewMode === "list" && (
                    loading ? (
                        <div className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
                            Loading quizzes...
                        </div>
                    ) : quizzes.length === 0 ? (
                        <EmptyState
                            icon={ClipboardList}
                            title="No quizzes created yet"
                            description="Create your first quiz to test student understanding."
                            action={
                                <Button onClick={() => setViewMode("create")}>
                                    <Plus size={15} /> Create Quiz
                                </Button>
                            }
                        />
                    ) : (
                        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead>
                                        <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
                                            <th className="px-5 py-3.5">Quiz Title</th>
                                            <th className="px-5 py-3.5">Course</th>
                                            <th className="px-5 py-3.5">Settings</th>
                                            <th className="px-5 py-3.5">Attempts</th>
                                            <th className="px-5 py-3.5">Status</th>
                                            <th className="px-5 py-3.5 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {quizzes.map((quiz) => (
                                            <tr key={quiz.id} className="border-b border-slate-100 last:border-0">
                                                <td className="px-5 py-4 font-bold text-slate-900">{quiz.title}</td>
                                                <td className="px-5 py-4 text-xs text-slate-600">{quiz.course_title}</td>
                                                <td className="px-5 py-4 text-xs text-slate-600">
                                                    {quiz.question_count} Qs · Pass {quiz.passing_score}% ·{" "}
                                                    {quiz.time_limit_minutes ? `${quiz.time_limit_minutes}m` : "Untimed"}
                                                </td>
                                                <td className="px-5 py-4 text-xs text-slate-600">
                                                    {quiz.attempt_count} ({quiz.passed_count} passed)
                                                </td>
                                                <td className="px-5 py-4">
                                                    <Badge variant={quiz.is_published ? "success" : "warning"}>
                                                        {quiz.is_published ? "Published" : "Draft"}
                                                    </Badge>
                                                </td>
                                                <td className="px-5 py-4 text-right">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <Button size="sm" onClick={() => openManageQuiz(quiz.id)}>
                                                            Questions &amp; Results
                                                        </Button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleTogglePublish(quiz)}
                                                            title={quiz.is_published ? "Unpublish" : "Publish"}
                                                            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:text-[#0B1F3A]"
                                                        >
                                                            {quiz.is_published ? <EyeOff size={15} /> : <Eye size={15} />}
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setDeleteTarget({ type: "quiz", item: quiz })}
                                                            title="Delete quiz"
                                                            className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:text-rose-600"
                                                        >
                                                            <Trash2 size={15} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )
                )}

                {viewMode === "create" && (
                    <form onSubmit={handleCreateQuiz} className="mx-auto max-w-3xl space-y-4 rounded-xl border border-slate-200 bg-white p-6">
                        <h2 className="text-lg font-bold text-slate-900">Create a New Quiz</h2>
                        <Select label="Course" required value={courseId} onChange={(e) => setCourseId(e.target.value)}>
                            {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                        </Select>
                        <Input
                            label="Quiz title"
                            required
                            value={quizTitle}
                            onChange={(e) => setQuizTitle(e.target.value)}
                            placeholder="e.g. HTML5 Semantic Markup Assessment"
                        />
                        <Textarea
                            label="Description"
                            rows={3}
                            value={quizDescription}
                            onChange={(e) => setQuizDescription(e.target.value)}
                            placeholder="Explain what this quiz covers"
                        />
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Input
                                label="Time limit (minutes)"
                                type="number"
                                min="1"
                                value={timeLimit}
                                onChange={(e) => setTimeLimit(e.target.value)}
                                helper="Leave blank for untimed quiz."
                            />
                            <Input
                                label="Passing score (%)"
                                type="number"
                                min="1"
                                max="100"
                                value={passingScore}
                                onChange={(e) => setPassingScore(e.target.value)}
                            />
                        </div>
                        <div className="flex justify-end gap-2 pt-2">
                            <Button variant="outline" onClick={() => setViewMode("list")}>Cancel</Button>
                            <Button type="submit" loading={saving} disabled={!courses.length}>
                                <Plus size={15} /> Create Quiz
                            </Button>
                        </div>
                    </form>
                )}

                {viewMode === "manage" && selectedQuizData && (
                    <div className="space-y-6">
                        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6">
                            <div>
                                <p className="text-xs font-bold uppercase text-[#926B00]">{selectedQuizData.quiz.course_title}</p>
                                <h2 className="mt-1 text-xl font-extrabold text-slate-900">{selectedQuizData.quiz.title}</h2>
                                <p className="mt-1 text-xs text-slate-500">
                                    {selectedQuizData.questions.length} questions · Pass {selectedQuizData.quiz.passing_score}% ·{" "}
                                    {selectedQuizData.quiz.time_limit_minutes ? `${selectedQuizData.quiz.time_limit_minutes} min` : "Untimed"}
                                </p>
                            </div>
                            <Button
                                variant={selectedQuizData.quiz.is_published ? "outline" : "success"}
                                onClick={() => handleTogglePublish(selectedQuizData.quiz)}
                                disabled={saving || (!selectedQuizData.quiz.is_published && selectedQuizData.questions.length === 0)}
                            >
                                <Send size={15} />
                                {selectedQuizData.quiz.is_published ? "Unpublish Quiz" : "Publish Quiz"}
                            </Button>
                        </div>

                        <div className="grid gap-6 lg:grid-cols-2">
                            {/* Questions List */}
                            <div className="rounded-xl border border-slate-200 bg-white p-6">
                                <h3 className="mb-4 text-base font-bold text-slate-900">
                                    Questions ({selectedQuizData.questions.length})
                                </h3>
                                {selectedQuizData.questions.length === 0 ? (
                                    <p className="text-sm text-slate-500">No questions added yet. Use the form to add your first question.</p>
                                ) : (
                                    <div className="space-y-3">
                                        {selectedQuizData.questions.map((q, idx) => (
                                            <div key={q.id} className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                                                <div>
                                                    <p className="text-[11px] font-bold uppercase text-[#926B00]">
                                                        Q{idx + 1} · {q.question_type.replace("_", " ")} · {q.points} pts
                                                    </p>
                                                    <p className="mt-1 text-sm font-semibold text-slate-900">{q.question_text}</p>
                                                    <p className="mt-1 text-xs text-emerald-700">
                                                        Answer: <strong>{q.correct_answer}</strong>
                                                    </p>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => setDeleteTarget({ type: "question", item: q })}
                                                    className="rounded border border-slate-200 bg-white p-1.5 text-slate-500 hover:text-rose-600"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Add Question */}
                            <form onSubmit={handleAddQuestion} className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
                                <h3 className="text-base font-bold text-slate-900">Add a Question</h3>
                                <Textarea
                                    label="Question text"
                                    required
                                    rows={3}
                                    value={questionText}
                                    onChange={(e) => setQuestionText(e.target.value)}
                                />
                                <Select
                                    label="Question type"
                                    value={questionType}
                                    onChange={(e) => { setQuestionType(e.target.value); setCorrectAnswer(""); }}
                                >
                                    <option value="multiple_choice">Multiple Choice</option>
                                    <option value="true_false">True / False</option>
                                    <option value="short_answer">Short Answer</option>
                                </Select>

                                {questionType === "multiple_choice" && (
                                    <>
                                        <Textarea
                                            label="Answer options (one per line)"
                                            rows={4}
                                            value={optionsText}
                                            onChange={(e) => setOptionsText(e.target.value)}
                                        />
                                        <Select
                                            label="Correct answer"
                                            required
                                            value={correctAnswer}
                                            onChange={(e) => setCorrectAnswer(e.target.value)}
                                        >
                                            <option value="">Select correct option</option>
                                            {optionsText
                                                .split("\n")
                                                .map((o) => o.trim())
                                                .filter(Boolean)
                                                .map((o, idx) => (
                                                    <option key={idx} value={o}>{o}</option>
                                                ))}
                                        </Select>
                                    </>
                                )}

                                {questionType === "true_false" && (
                                    <Select
                                        label="Correct answer"
                                        required
                                        value={correctAnswer}
                                        onChange={(e) => setCorrectAnswer(e.target.value)}
                                    >
                                        <option value="">Select true or false</option>
                                        <option value="true">True</option>
                                        <option value="false">False</option>
                                    </Select>
                                )}

                                {questionType === "short_answer" && (
                                    <Input
                                        label="Expected answer"
                                        required
                                        value={correctAnswer}
                                        onChange={(e) => setCorrectAnswer(e.target.value)}
                                    />
                                )}

                                <Input
                                    label="Points"
                                    type="number"
                                    min="1"
                                    value={points}
                                    onChange={(e) => setPoints(e.target.value)}
                                />

                                <Button type="submit" loading={saving} className="w-full">
                                    <Save size={15} /> Add Question
                                </Button>
                            </form>
                        </div>

                        {/* Student Attempts Table */}
                        <div className="rounded-xl border border-slate-200 bg-white p-6">
                            <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
                                <Users size={18} className="text-[#0B1F3A]" />
                                Student Quiz Attempts ({selectedQuizData.attempts.length})
                            </h3>
                            {selectedQuizData.attempts.length === 0 ? (
                                <p className="text-sm text-slate-500">No students have attempted this quiz yet.</p>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-sm">
                                        <thead>
                                            <tr className="border-b border-slate-200 text-xs font-bold uppercase text-slate-500">
                                                <th className="py-2.5 pr-4">Student</th>
                                                <th className="py-2.5 pr-4">Score</th>
                                                <th className="py-2.5 pr-4">Result</th>
                                                <th className="py-2.5">Submitted</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {selectedQuizData.attempts.map((a) => (
                                                <tr key={a.attempt_id} className="border-b border-slate-100 last:border-0">
                                                    <td className="py-3 pr-4">
                                                        <p className="font-semibold text-slate-900">{a.student_name}</p>
                                                        <p className="text-xs text-slate-500">{a.student_email}</p>
                                                    </td>
                                                    <td className="py-3 pr-4 font-bold tabular-nums text-slate-800">
                                                        {a.score} / {a.total_points}
                                                    </td>
                                                    <td className="py-3 pr-4">
                                                        {a.submitted_at ? (
                                                            <Badge variant={a.passed ? "success" : "warning"}>
                                                                <CheckCircle2 size={12} /> {a.passed ? "Passed" : "Not passed"}
                                                            </Badge>
                                                        ) : (
                                                            <Badge variant="neutral">In progress</Badge>
                                                        )}
                                                    </td>
                                                    <td className="py-3 text-xs text-slate-500">
                                                        {a.submitted_at ? new Date(a.submitted_at).toLocaleString() : "—"}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            <ConfirmDialog
                open={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                onConfirm={confirmDelete}
                loading={saving}
                title={deleteTarget?.type === "quiz" ? "Delete Quiz?" : "Delete Question?"}
                confirmLabel="Delete"
                message={
                    deleteTarget?.type === "quiz"
                        ? `Delete quiz "${deleteTarget?.item?.title}" and all its questions and attempts?`
                        : "Remove this question from the quiz?"
                }
            />
        </div>
    );
};

export default InstructorQuizzes;
