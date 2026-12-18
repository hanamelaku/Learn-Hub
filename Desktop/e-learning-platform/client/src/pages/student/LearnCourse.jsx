import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
    BookOpen,
    CheckCircle2,
    Circle,
    ChevronDown,
    ChevronRight,
    Clock,
    ArrowLeft,
    ArrowRight,
    LoaderCircle,
    Code2,
    Award,
    ClipboardList,
    PanelLeft,
    PanelRight,
    X,
    FileText,
    Download
} from "lucide-react";
import learningService from "../../services/learningService";
import courseService from "../../services/courseService";
import certificateService from "../../services/certificateService";
import { useToast } from "../../context/ToastContext";
import LessonContentRenderer from "../../components/learning/LessonContentRenderer";
import LessonPracticeWorkspace from "../../components/learning/LessonPracticeWorkspace";
import { Badge, Button, ProgressBar, ErrorBanner, WorkspaceToggleButton } from "../../components/ui";

const LearnCourse = () => {
    const { id } = useParams();
    const [searchParams, setSearchParams] = useSearchParams();
    const toast = useToast();

    const [course, setCourse] = useState(null);
    const [modules, setModules] = useState([]);
    const [lessons, setLessons] = useState({});
    const [progress, setProgress] = useState(null);
    const [activeLesson, setActiveLesson] = useState(null);
    const [lessonExercises, setLessonExercises] = useState([]);
    const [quizzes, setQuizzes] = useState([]);
    const [expandedModules, setExpandedModules] = useState({});

    const [mobileCurriculumOpen, setMobileCurriculumOpen] = useState(false);
    const [showToolsPanel, setShowToolsPanel] = useState(true);
    const [expandedSection, setExpandedSection] = useState(null);
    const [downloadingPdf, setDownloadingPdf] = useState(false);
    const [selectedExerciseId, setSelectedExerciseId] = useState(null);
    const [practiceMode, setPracticeMode] = useState("exercise");
    const [playgroundStarter, setPlaygroundStarter] = useState("");

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [claimingCert, setClaimingCert] = useState(false);
    const [error, setError] = useState("");

    const loadProgressAndQuizzes = async () => {
        const [progressData, quizData] = await Promise.all([
            learningService.getCourseProgress(id),
            learningService.getQuizzesByCourse(id).catch(() => ({ quizzes: [] }))
        ]);
        setProgress(progressData);
        setQuizzes(quizData.quizzes || []);
        return progressData;
    };

    const loadExercisesForLesson = async (lessonId) => {
        try {
            const data = await learningService.getExercises(lessonId);
            setLessonExercises(data.exercises || []);
        } catch {
            setLessonExercises([]);
        }
    };

    useEffect(() => {
        const loadCourse = async () => {
            try {
                setLoading(true);
                setError("");

                const [courseData, moduleData, progressData, quizData] = await Promise.all([
                    courseService.getCourseById(id),
                    learningService.getModules(id),
                    learningService.getCourseProgress(id),
                    learningService.getQuizzesByCourse(id).catch(() => ({ quizzes: [] }))
                ]);

                setCourse(courseData.course);
                const loadedModules = moduleData.modules || [];
                setModules(loadedModules);
                setProgress(progressData);
                setQuizzes(quizData.quizzes || []);

                const lessonResults = await Promise.all(
                    loadedModules.map(async (module) => {
                        const data = await learningService.getLessons(module.id);
                        return { moduleId: module.id, lessons: data.lessons || [] };
                    })
                );

                const lessonMap = {};
                lessonResults.forEach((item) => {
                    lessonMap[item.moduleId] = item.lessons;
                });
                setLessons(lessonMap);

                const flatLessons = lessonResults.flatMap((item) => item.lessons);
                const requestedLessonId = searchParams.get("lessonId");
                const lastAccessedId = progressData?.lastAccessedLessonId;

                let initialLesson = null;
                if (requestedLessonId) {
                    initialLesson = flatLessons.find((l) => Number(l.id) === Number(requestedLessonId));
                }
                if (!initialLesson && lastAccessedId) {
                    initialLesson = flatLessons.find((l) => Number(l.id) === Number(lastAccessedId));
                }
                if (!initialLesson) {
                    initialLesson = flatLessons.find(
                        (l) =>
                            !progressData?.lessons?.some(
                                (p) => Number(p.id) === Number(l.id) && Boolean(p.is_completed)
                            )
                    );
                }
                if (!initialLesson) {
                    initialLesson = flatLessons[0] || null;
                }

                if (initialLesson) {
                    setActiveLesson(initialLesson);
                    await learningService.trackLessonAccess(initialLesson.id);
                    await loadExercisesForLesson(initialLesson.id);
                }

                setExpandedModules(Object.fromEntries(loadedModules.map((module) => [module.id, true])));
            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    "Unable to load this course. Make sure you are enrolled."
                );
            } finally {
                setLoading(false);
            }
        };

        loadCourse();
    }, [id]);

    const allLessons = useMemo(() => Object.values(lessons).flat(), [lessons]);
    const completedCount = progress?.completedLessons || 0;
    const percentage = progress?.percentage || 0;

    const activeModule = useMemo(() => {
        if (!activeLesson) return null;
        return modules.find((m) => Number(m.id) === Number(activeLesson.module_id)) || null;
    }, [activeLesson, modules]);

    const selectLesson = async (lesson) => {
        setActiveLesson(lesson);
        setMobileCurriculumOpen(false);
        setSelectedExerciseId(null);
        setPracticeMode("exercise");
        setPlaygroundStarter("");
        if (expandedSection === "exercises" || expandedSection === "quizzes") {
            setExpandedSection(null);
        }
        setSearchParams({ lessonId: String(lesson.id) }, { replace: true });

        try {
            await Promise.all([
                learningService.trackLessonAccess(lesson.id),
                loadExercisesForLesson(lesson.id)
            ]);
        } catch (err) {
            console.error("Unable to track lesson access:", err);
        }
    };

    const markComplete = async () => {
        if (!activeLesson || saving) return;

        try {
            setSaving(true);
            setError("");
            const res = await learningService.completeLesson(activeLesson.id);
            await loadProgressAndQuizzes();

            if (res.courseCompleted) {
                toast.success("Congratulations! Your official PDF certificate has been automatically generated.");
            } else {
                toast.success("Lesson marked as completed.");
            }
        } catch (err) {
            setError(err.response?.data?.message || "Unable to update lesson progress.");
        } finally {
            setSaving(false);
        }
    };

    const handleClaimCertificate = async () => {
        try {
            setClaimingCert(true);
            setError("");
            await certificateService.requestCertificate(id);
            await loadProgressAndQuizzes();
            toast.success("Certificate generated! Visit My Certificates to download the PDF.");
        } catch (err) {
            setError(err.response?.data?.message || "Could not generate certificate yet.");
        } finally {
            setClaimingCert(false);
        }
    };

    const scrollToWorkspace = () => {
        setTimeout(() => {
            document.getElementById("lesson-coding-workspace")?.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }, 60);
    };

    const toggleSection = (section) => {
        setExpandedSection((prev) => (prev === section ? null : section));
    };

    const handleDownloadLessonPdf = async () => {
        if (!activeLesson || downloadingPdf) return;
        try {
            setDownloadingPdf(true);
            setError("");
            await learningService.downloadLessonPdf(activeLesson.id, activeLesson.title);
            toast.success("Lesson study guide PDF downloaded.");
        } catch (err) {
            setError(err.message || "Unable to download lesson PDF.");
        } finally {
            setDownloadingPdf(false);
        }
    };

    const handleTryCode = (codeText, lang) => {
        if (lang === "css") {
            setPlaygroundStarter({
                html: "<h1>LearnHub CSS Practice</h1>\n<p>Edit HTML or CSS and click Run Code.</p>",
                css: codeText,
                javascript: ""
            });
        } else if (lang === "js" || lang === "javascript") {
            setPlaygroundStarter({
                html: "<h1>LearnHub JS Practice</h1>\n<p id=\"output\">Check the console below.</p>",
                css: "body { font-family: system-ui, sans-serif; padding: 20px; }",
                javascript: codeText
            });
        } else {
            setPlaygroundStarter(codeText);
        }
        setPracticeMode("sandbox");
        scrollToWorkspace();
    };

    const isCompleted = (lessonId) =>
        progress?.lessons?.some(
            (lesson) => Number(lesson.id) === Number(lessonId) && Boolean(lesson.is_completed)
        );

    const activeIndex = allLessons.findIndex(
        (lesson) => Number(lesson.id) === Number(activeLesson?.id)
    );

    const goToLesson = (direction) => {
        const next = allLessons[activeIndex + direction];
        if (next) selectLesson(next);
    };

    if (loading) {
        return (
            <div className="flex min-h-[70vh] items-center justify-center gap-2 text-sm text-slate-600">
                <LoaderCircle className="animate-spin text-[#0B1F3A]" size={24} />
                Loading course workspace...
            </div>
        );
    }

    const renderCurriculumSidebar = () => (
        <div className="flex h-full flex-col">
            <div className="border-b border-slate-200 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#926B00]">
                    Course Curriculum
                </p>
                <h2 className="mt-1 truncate text-sm font-bold text-slate-900">
                    {course?.title}
                </h2>
                <div className="mt-3">
                    <ProgressBar
                        value={percentage}
                        label={`${completedCount}/${progress?.totalLessons || 0} lessons`}
                        size="sm"
                        tone={percentage === 100 ? "success" : "primary"}
                    />
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3">
                {modules.map((module, index) => (
                    <div key={module.id} className="mb-2.5">
                        <button
                            type="button"
                            onClick={() =>
                                setExpandedModules((old) => ({ ...old, [module.id]: !old[module.id] }))
                            }
                            className="flex w-full items-center justify-between rounded-lg bg-slate-100 px-3 py-2.5 text-left hover:bg-slate-200/70"
                        >
                            <span className="min-w-0 pr-2">
                                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                    Module {index + 1}
                                </span>
                                <span className="block truncate text-xs font-bold text-slate-900">
                                    {module.title}
                                </span>
                            </span>
                            {expandedModules[module.id] ? (
                                <ChevronDown size={15} className="shrink-0 text-slate-500" />
                            ) : (
                                <ChevronRight size={15} className="shrink-0 text-slate-500" />
                            )}
                        </button>

                        {expandedModules[module.id] && (
                            <div className="mt-1 space-y-0.5 pl-1">
                                {(lessons[module.id] || []).map((lesson) => {
                                    const active = Number(activeLesson?.id) === Number(lesson.id);
                                    const done = isCompleted(lesson.id);
                                    return (
                                        <button
                                            key={lesson.id}
                                            type="button"
                                            onClick={() => selectLesson(lesson)}
                                            className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition ${
                                                active
                                                    ? "bg-[#0B1F3A] font-bold text-white shadow-xs"
                                                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                                            }`}
                                        >
                                            {done ? (
                                                <CheckCircle2 size={15} className={`shrink-0 ${active ? "text-[#FACC15]" : "text-emerald-600"}`} />
                                            ) : (
                                                <Circle size={15} className={`shrink-0 ${active ? "text-[#FACC15]" : "text-slate-300"}`} />
                                            )}
                                            <span className="min-w-0 flex-1 truncate">{lesson.title}</span>
                                            <span className={`shrink-0 text-[11px] ${active ? "text-slate-300" : "text-slate-400"}`}>
                                                {lesson.duration_minutes || 5}m
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );

    const renderToolsSidebar = () => (
        <div className="space-y-5 p-4">
            {/* Progress & Certificate Card */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Course Status
                    </span>
                    <Award size={17} className="text-amber-600" />
                </div>

                <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                    <div className="flex justify-between">
                        <span>Lessons completed</span>
                        <strong className="text-slate-900">{completedCount}/{progress?.totalLessons || 0}</strong>
                    </div>
                    {progress?.totalExercises > 0 && (
                        <div className="flex justify-between">
                            <span>Exercises passed</span>
                            <strong className="text-slate-900">{progress.passedExercises}/{progress.totalExercises}</strong>
                        </div>
                    )}
                    {progress?.totalQuizzes > 0 && (
                        <div className="flex justify-between">
                            <span>Quizzes passed</span>
                            <strong className="text-slate-900">{progress.passedQuizzes}/{progress.totalQuizzes}</strong>
                        </div>
                    )}
                </div>

                <div className="mt-4 border-t border-slate-200 pt-3">
                    {progress?.certificate ? (
                        <Link
                            to="/student/certificates"
                            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                            <Award size={14} /> View Certificate PDF
                        </Link>
                    ) : progress?.certificateEligible ? (
                        <Button
                            variant="success"
                            size="sm"
                            loading={claimingCert}
                            onClick={handleClaimCertificate}
                            className="w-full"
                        >
                            Claim Certificate
                        </Button>
                    ) : (
                        <div className="space-y-1 text-[11px] text-slate-500">
                            <p className="font-semibold text-slate-700">To earn certificate:</p>
                            {(progress?.missingRequirements || []).map((req, idx) => (
                                <p key={idx}>• {req}</p>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Lesson Exercises */}
            <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                        <Code2 size={15} className="text-[#0B1F3A]" />
                        Lesson Exercises ({lessonExercises.length})
                    </h3>
                    <WorkspaceToggleButton
                        isExpanded={expandedSection === "exercises"}
                        onToggle={() => toggleSection("exercises")}
                        label="Expand Lesson Exercises"
                    />
                </div>

                {lessonExercises.length === 0 ? (
                    <p className="mt-2.5 text-xs text-slate-500">
                        No formal exercises attached to this lesson. Use the interactive editor below the lesson to practice.
                    </p>
                ) : (
                    <div className="mt-3 space-y-2">
                        {lessonExercises.map((ex) => (
                            <button
                                key={ex.id}
                                type="button"
                                onClick={() => {
                                    setPracticeMode("exercise");
                                    setSelectedExerciseId(ex.id);
                                    scrollToWorkspace();
                                }}
                                className={`flex w-full items-center justify-between gap-2 rounded-lg border p-2.5 text-left text-xs transition ${
                                    Number(selectedExerciseId || lessonExercises[0]?.id) === Number(ex.id) &&
                                    practiceMode !== "sandbox"
                                        ? "border-[#0B1F3A] bg-amber-50/70"
                                        : "border-slate-200 bg-slate-50 hover:border-[#0B1F3A]/40 hover:bg-amber-50/40"
                                }`}
                            >
                                <div className="min-w-0">
                                    <p className="truncate font-semibold text-slate-900">{ex.title}</p>
                                    <p className="mt-0.5 capitalize text-slate-500">
                                        {ex.difficulty || "easy"} · {ex.marks ?? 10} marks
                                    </p>
                                </div>
                                {ex.isCompleted ? (
                                    <Badge variant="success">Passed</Badge>
                                ) : (
                                    <ArrowRight size={14} className="shrink-0 text-[#0B1F3A]" />
                                )}
                            </button>
                        ))}
                    </div>
                )}

                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                        setPracticeMode("sandbox");
                        scrollToWorkspace();
                    }}
                    className="mt-3 w-full"
                >
                    <Code2 size={14} />
                    Jump to Code Editor
                </Button>
            </div>

            {/* Course Quizzes */}
            <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                        <ClipboardList size={15} className="text-[#0B1F3A]" />
                        Course Quizzes ({quizzes.length})
                    </h3>
                    <WorkspaceToggleButton
                        isExpanded={expandedSection === "quizzes"}
                        onToggle={() => toggleSection("quizzes")}
                        label="Expand Course Quizzes"
                    />
                </div>

                {quizzes.length === 0 ? (
                    <p className="mt-2.5 text-xs text-slate-500">
                        No published quizzes for this course yet.
                    </p>
                ) : (
                    <div className="mt-3 space-y-2">
                        {quizzes.map((quiz) => (
                            <Link
                                key={quiz.id}
                                to={`/student/quizzes/${quiz.id}`}
                                className="block rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs transition hover:border-[#0B1F3A]/40 hover:bg-amber-50/40"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="truncate font-semibold text-slate-900">{quiz.title}</span>
                                    {Boolean(quiz.has_passed) && <Badge variant="success">Passed</Badge>}
                                </div>
                                <p className="mt-1 text-[11px] text-slate-500">
                                    {quiz.question_count || 0} Qs · Pass {quiz.passing_score}%
                                    {quiz.best_percentage !== null && quiz.attempt_count > 0
                                        ? ` · Best ${quiz.best_percentage}%`
                                        : ""}
                                </p>
                            </Link>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );

    return (
        <div className="flex min-h-screen flex-col bg-slate-50">
            {/* Workspace Top Bar */}
            <header className="sticky top-14 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#07172D] px-4 py-3 text-white lg:top-0">
                <div className="flex items-center gap-3 min-w-0">
                    <Link
                        to="/student/my-courses"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/12"
                    >
                        <ArrowLeft size={14} />
                        My Courses
                    </Link>
                    <div className="hidden h-4 w-px bg-white/15 sm:block" />
                    <p className="hidden truncate text-sm font-bold text-white sm:block">
                        {course?.title}
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setMobileCurriculumOpen(!mobileCurriculumOpen)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white lg:hidden"
                    >
                        <PanelLeft size={15} />
                        Curriculum
                    </button>

                    <button
                        type="button"
                        onClick={() => setShowToolsPanel((prev) => !prev)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/12"
                    >
                        <PanelRight size={15} />
                        <span className="hidden sm:inline">{showToolsPanel ? "Hide Tools" : "Learning Tools"}</span>
                    </button>
                </div>
            </header>

            {/* Mobile Curriculum Drawer */}
            {mobileCurriculumOpen && (
                <div className="fixed inset-0 z-50 lg:hidden">
                    <div
                        className="absolute inset-0 bg-slate-950/50"
                        onClick={() => setMobileCurriculumOpen(false)}
                    />
                    <aside className="relative z-10 h-full w-80 max-w-[85vw] bg-white shadow-xl">
                        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                            <span className="text-xs font-bold uppercase text-slate-500">Curriculum</span>
                            <button
                                type="button"
                                onClick={() => setMobileCurriculumOpen(false)}
                                className="rounded p-1 text-slate-500"
                            >
                                <X size={18} />
                            </button>
                        </div>
                        <div className="h-[calc(100%-49px)] overflow-y-auto">
                            {renderCurriculumSidebar()}
                        </div>
                    </aside>
                </div>
            )}

            {/* 3-Part Workspace Grid */}
            <div
                className={`grid flex-1 ${
                    expandedSection
                        ? "grid-cols-1"
                        : showToolsPanel
                        ? "lg:grid-cols-[290px_minmax(0,1fr)] xl:grid-cols-[290px_minmax(0,1fr)_310px]"
                        : "lg:grid-cols-[290px_minmax(0,1fr)]"
                }`}
            >
                {/* Left: Course Curriculum */}
                {!expandedSection && (
                    <aside className="hidden border-r border-slate-200 bg-white lg:block">
                        <div className="sticky top-[57px] h-[calc(100vh-57px)] overflow-y-auto">
                            {renderCurriculumSidebar()}
                        </div>
                    </aside>
                )}

                {/* Center: Lesson Content + Code Playground */}
                <main className={`min-w-0 ${expandedSection === "editor" ? "p-2.5 sm:p-5" : "p-3.5 sm:p-6 lg:p-8"}`}>
                    {error && (
                        <div className="mb-5">
                            <ErrorBanner message={error} />
                        </div>
                    )}

                    {/* Expanded Exercises Overview Panel */}
                    {expandedSection === "exercises" && (
                        <section className="mx-auto mb-6 max-w-6xl rounded-xl border border-[#0B1F3A]/30 bg-white p-4 shadow-md ring-1 ring-[#FACC15]/40 sm:p-6">
                            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                                <div>
                                    <p className="text-xs font-bold uppercase tracking-wider text-[#926B00]">
                                        Expanded Exercises View
                                    </p>
                                    <h2 className="text-xl font-extrabold text-slate-900">
                                        {activeLesson?.title || "Lesson"} — Coding Exercises ({lessonExercises.length})
                                    </h2>
                                </div>
                                <WorkspaceToggleButton
                                    isExpanded={true}
                                    onToggle={() => setExpandedSection(null)}
                                    showLabel={true}
                                    label="Minimize Exercises View"
                                />
                            </div>

                            {lessonExercises.length === 0 ? (
                                <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                                    <p className="text-sm font-semibold text-slate-700">
                                        No formal graded exercises are attached to this lesson yet.
                                    </p>
                                    <Button
                                        variant="primary"
                                        size="sm"
                                        className="mt-4"
                                        onClick={() => {
                                            setPracticeMode("sandbox");
                                            setExpandedSection("editor");
                                        }}
                                    >
                                        <Code2 size={14} /> Open Expanded Practice Sandbox
                                    </Button>
                                </div>
                            ) : (
                                <div className="grid gap-4 md:grid-cols-2">
                                    {lessonExercises.map((ex, idx) => (
                                        <div
                                            key={ex.id}
                                            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-5"
                                        >
                                            <div>
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="text-xs font-bold uppercase tracking-wider text-[#926B00]">
                                                        Exercise {idx + 1}
                                                    </span>
                                                    <div className="flex items-center gap-1.5">
                                                        {ex.isCompleted && <Badge variant="success">Passed</Badge>}
                                                        <Badge variant="neutral">{ex.marks ?? 10} Marks</Badge>
                                                        <Badge variant="primary" className="capitalize">
                                                            {ex.difficulty || "easy"}
                                                        </Badge>
                                                    </div>
                                                </div>
                                                <h3 className="mt-2 text-base font-bold text-slate-900">{ex.title}</h3>
                                                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                                                    {ex.instructions}
                                                </p>
                                            </div>
                                            <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-200 pt-3">
                                                <Button
                                                    variant="primary"
                                                    size="sm"
                                                    onClick={() => {
                                                        setSelectedExerciseId(ex.id);
                                                        setPracticeMode("exercise");
                                                        setExpandedSection("editor");
                                                    }}
                                                >
                                                    Solve in Expanded Editor
                                                </Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>
                    )}

                    {/* Expanded Quizzes Overview Panel */}
                    {expandedSection === "quizzes" && (
                        <section className="mx-auto mb-6 max-w-6xl rounded-xl border border-[#0B1F3A]/30 bg-white p-4 shadow-md ring-1 ring-[#FACC15]/40 sm:p-6">
                            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                                <div>
                                    <p className="text-xs font-bold uppercase tracking-wider text-[#926B00]">
                                        Expanded Assessments View
                                    </p>
                                    <h2 className="text-xl font-extrabold text-slate-900">
                                        {course?.title} — Course Quizzes ({quizzes.length})
                                    </h2>
                                </div>
                                <WorkspaceToggleButton
                                    isExpanded={true}
                                    onToggle={() => setExpandedSection(null)}
                                    showLabel={true}
                                    label="Minimize Quizzes View"
                                />
                            </div>

                            {quizzes.length === 0 ? (
                                <p className="text-sm text-slate-500">No published quizzes for this course yet.</p>
                            ) : (
                                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                                    {quizzes.map((quiz) => (
                                        <Link
                                            key={quiz.id}
                                            to={`/student/quizzes/${quiz.id}`}
                                            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-5 transition hover:border-[#0B1F3A]/40 hover:bg-amber-50/40"
                                        >
                                            <div>
                                                <div className="flex items-start justify-between gap-2">
                                                    <h3 className="text-sm font-bold text-slate-900">{quiz.title}</h3>
                                                    {Boolean(quiz.has_passed) && <Badge variant="success">Passed</Badge>}
                                                </div>
                                                {quiz.description && (
                                                    <p className="mt-2 line-clamp-2 text-xs text-slate-600">{quiz.description}</p>
                                                )}
                                            </div>
                                            <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3 text-xs text-slate-600">
                                                <span>{quiz.question_count || 0} Questions · Pass {quiz.passing_score}%</span>
                                                <span className="font-bold text-[#0B1F3A]">Open Quiz →</span>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </section>
                    )}

                    {activeLesson ? (
                        <div
                            className={`mx-auto space-y-6 ${
                                expandedSection === "editor"
                                    ? "max-w-none"
                                    : expandedSection === "lesson"
                                    ? "max-w-6xl"
                                    : expandedSection === "exercises" || expandedSection === "quizzes"
                                    ? "hidden"
                                    : "max-w-5xl"
                            }`}
                        >
                            {/* Lesson Header */}
                            <div
                                className={`border-b border-slate-200 pb-5 ${
                                    expandedSection === "editor" ? "hidden" : ""
                                }`}
                            >
                                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#926B00]">
                                        <FileText size={14} />
                                        <span>{activeModule?.title || "Lesson"}</span>
                                        <span>·</span>
                                        <span className="inline-flex items-center gap-1 text-slate-500">
                                            <Clock size={13} /> {activeLesson.duration_minutes || 5} min
                                        </span>
                                        {isCompleted(activeLesson.id) && (
                                            <Badge variant="success">Completed</Badge>
                                        )}
                                    </div>

                                    <Button
                                        variant="outline"
                                        size="sm"
                                        loading={downloadingPdf}
                                        onClick={handleDownloadLessonPdf}
                                    >
                                        <Download size={14} />
                                        Download Lesson PDF
                                    </Button>
                                </div>

                                <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                                    {activeLesson.title}
                                </h1>
                            </div>

                            {/* Lesson Explanation & Coding Examples (stays mounted when hidden so scroll/DOM intact) */}
                            <article
                                className={`rounded-xl border border-slate-200 bg-white p-6 sm:p-8 ${
                                    expandedSection && expandedSection !== "lesson" ? "hidden" : ""
                                } ${
                                    expandedSection === "lesson"
                                        ? "border-[#0B1F3A]/30 shadow-md ring-1 ring-[#FACC15]/40"
                                        : ""
                                }`}
                            >
                                <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                        Lesson Notes &amp; Code Examples
                                    </span>
                                    <div className="flex items-center gap-2">
                                        <WorkspaceToggleButton
                                            isExpanded={expandedSection === "lesson"}
                                            onToggle={() => toggleSection("lesson")}
                                            showLabel={true}
                                            label={
                                                expandedSection === "lesson"
                                                    ? "Minimize Lesson Reader"
                                                    : "Expand Lesson Reader"
                                            }
                                        />
                                    </div>
                                </div>
                                <LessonContentRenderer
                                    content={activeLesson.content}
                                    onTryCode={handleTryCode}
                                />
                            </article>

                            {/* Connected Practice & Coding Exercise Workspace (always mounted so typed code persists across expand/collapse!) */}
                            <LessonPracticeWorkspace
                                courseId={id}
                                lessonId={activeLesson.id}
                                lessonTitle={activeLesson.title}
                                exercises={lessonExercises}
                                selectedExerciseId={selectedExerciseId}
                                onSelectExerciseId={setSelectedExerciseId}
                                practiceMode={practiceMode}
                                onChangeMode={setPracticeMode}
                                sandboxStarter={playgroundStarter}
                                isExpanded={expandedSection === "editor"}
                                onToggleExpand={() => toggleSection("editor")}
                                className={
                                    expandedSection && expandedSection !== "editor" ? "hidden" : ""
                                }
                                onExercisePassed={async () => {
                                    await Promise.all([
                                        loadExercisesForLesson(activeLesson.id),
                                        loadProgressAndQuizzes()
                                    ]);
                                }}
                            />

                            {/* Lesson Controls */}
                            <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
                                <Button
                                    variant="outline"
                                    onClick={() => goToLesson(-1)}
                                    disabled={activeIndex <= 0}
                                >
                                    <ArrowLeft size={16} />
                                    Previous Lesson
                                </Button>

                                <Button
                                    variant={isCompleted(activeLesson.id) ? "outline" : "success"}
                                    onClick={markComplete}
                                    loading={saving}
                                    disabled={isCompleted(activeLesson.id)}
                                >
                                    <CheckCircle2 size={16} />
                                    {isCompleted(activeLesson.id) ? "Lesson Completed" : "Mark as Completed"}
                                </Button>

                                <Button
                                    variant="primary"
                                    onClick={() => goToLesson(1)}
                                    disabled={activeIndex >= allLessons.length - 1}
                                >
                                    Next Lesson
                                    <ArrowRight size={16} />
                                </Button>
                            </div>

                            {/* Mobile/Tablet Learning Tools fallback */}
                            <div className="xl:hidden">
                                {renderToolsSidebar()}
                            </div>
                        </div>
                    ) : (
                        <div className="flex min-h-[50vh] items-center justify-center text-center">
                            <div>
                                <BookOpen size={36} className="mx-auto text-slate-300" />
                                <h2 className="mt-3 text-lg font-bold text-slate-800">No lessons available yet</h2>
                                <p className="mt-1 text-sm text-slate-500">
                                    Your instructor has not added lessons to this course yet.
                                </p>
                            </div>
                        </div>
                    )}
                </main>

                {/* Right: Learning Tools Panel */}
                {showToolsPanel && !expandedSection && (
                    <aside className="hidden border-l border-slate-200 bg-white xl:block">
                        <div className="sticky top-[57px] h-[calc(100vh-57px)] overflow-y-auto">
                            {renderToolsSidebar()}
                        </div>
                    </aside>
                )}
            </div>
        </div>
    );
};

export default LearnCourse;
