
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Editor from "@monaco-editor/react";

import {
    ArrowLeft,
    BookOpen,
    CheckCircle2,
    ChevronDown,
    ChevronRight,
    Code2,
    LoaderCircle,
    Play,
    RotateCcw,
    Send,
    ShieldCheck
} from "lucide-react";

import courseService from "../../services/courseService";
import learningService from "../../services/learningService";

const DEFAULT_CODE = `<!DOCTYPE html>
<html>
<head>
    <title>My first page</title>

    <style>
        body {
            font-family: Arial, sans-serif;
            padding: 24px;
        }

        h1 {
            color: #15803d;
        }
    </style>
</head>

<body>
    <h1>Hello, world!</h1>
    <p>Start editing your code.</p>
</body>
</html>`;

const CourseLearning = () => {

    const { courseId } = useParams();

    const [course, setCourse] = useState(null);
    const [modules, setModules] = useState([]);
    const [lessonsByModule, setLessonsByModule] = useState({});
    const [selectedLesson, setSelectedLesson] = useState(null);

    const [progress, setProgress] = useState(null);

    const [exercises, setExercises] = useState([]);
    const [selectedExercise, setSelectedExercise] = useState(null);

    const [code, setCode] = useState(DEFAULT_CODE);
    const [preview, setPreview] = useState(DEFAULT_CODE);

    const [submission, setSubmission] = useState(null);

    const [expandedModules, setExpandedModules] = useState({});

    const [loading, setLoading] = useState(true);
    const [lessonLoading, setLessonLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");


    // Refresh course progress
    const loadProgress = useCallback(async () => {

        const data = await learningService.getCourseProgress(courseId);

        setProgress(data);

    }, [courseId]);


    // Load course, modules, lessons and progress
    useEffect(() => {

        let active = true;

        const loadCourse = async () => {

            try {

                setLoading(true);
                setError("");

                const [
                    courseData,
                    moduleData,
                    progressData
                ] = await Promise.all([

                    courseService.getCourseById(courseId),

                    learningService.getModules(courseId),

                    learningService.getCourseProgress(courseId)

                ]);

                if (!active) return;

                setCourse(courseData.course);

                setModules(moduleData.modules || []);

                setProgress(progressData);


                // Expand all modules initially
                const initialExpanded = {};

                (moduleData.modules || []).forEach((module) => {

                    initialExpanded[module.id] = true;

                });

                setExpandedModules(initialExpanded);


                // Load lessons for every module
                const lessonEntries = await Promise.all(

                    (moduleData.modules || []).map(async (module) => {

                        const result = await learningService.getLessons(module.id);

                        return [
                            module.id,
                            result.lessons || []
                        ];

                    })

                );

                if (!active) return;

                const lessonMap = Object.fromEntries(lessonEntries);

                setLessonsByModule(lessonMap);


                // Select the first incomplete lesson
                const allLessons = lessonEntries.flatMap(
                    ([, lessons]) => lessons
                );

                const nextLesson = allLessons.find((lesson) => {

                    return !progressData.lessons?.find((item) =>

                        Number(item.id) === Number(lesson.id) &&
                        Boolean(item.is_completed)

                    );

                }) || allLessons[0];


                if (nextLesson) {

                    await openLesson(nextLesson, false);

                }

            } catch (err) {

                if (active) {

                    setError(
                        err.response?.data?.message ||
                        "Unable to load this course. Make sure you are enrolled and try again."
                    );

                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }

        };

        loadCourse();

        return () => {
            active = false;
        };

        // openLesson is called after the initial course data loads.
        // eslint-disable-next-line react-hooks/exhaustive-deps

    }, [courseId]);


    // Open a lesson
    const openLesson = async (lesson, showLoader = true) => {

        try {

            if (showLoader) {
                setLessonLoading(true);
            }

            setSelectedLesson(lesson);

            setSelectedExercise(null);

            setSubmission(null);

            setNotice("");

            // Record lesson access in the database
            await learningService.trackLessonAccess(lesson.id);


            // Load exercises belonging to this lesson
            const result = await learningService.getExercises(lesson.id);

            setExercises(result.exercises || []);


            // Load the first exercise if available
            if (result.exercises?.length) {

                const first = result.exercises[0];

                setSelectedExercise(first);

                setCode(first.starter_code || DEFAULT_CODE);

                setPreview(first.starter_code || DEFAULT_CODE);

            } else {

                setExercises([]);

                setCode(DEFAULT_CODE);

                setPreview(DEFAULT_CODE);

            }

        } catch (err) {

            setExercises([]);

            setError(
                err.response?.data?.message ||
                "Unable to open this lesson."
            );

        } finally {

            setLessonLoading(false);

        }

    };


    // Get completed lesson IDs
    const completedIds = useMemo(() => {

        return new Set(

            (progress?.lessons || [])

                .filter((item) => Boolean(item.is_completed))

                .map((item) => Number(item.id))

        );

    }, [progress]);


    // Mark selected lesson as complete
    const handleComplete = async () => {

        if (!selectedLesson) return;

        try {

            setNotice("");

            await learningService.completeLesson(selectedLesson.id);

            await loadProgress();

            setNotice(
                "Lesson marked as complete. Your progress has been updated."
            );

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Could not update lesson progress."
            );

        }

    };


    // Submit exercise
    const handleSubmit = async () => {

        if (!selectedExercise) return;

        try {

            setSubmitting(true);

            setSubmission(null);

            const result = await learningService.submitExercise(
                selectedExercise.id,
                code
            );

            setSubmission(result);

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Exercise submission failed."
            );

        } finally {

            setSubmitting(false);

        }

    };


    // Loading screen
    if (loading) {

        return (
            <div className="flex min-h-screen items-center justify-center gap-3 text-slate-600">

                <LoaderCircle className="animate-spin" />

                Loading your learning space...

            </div>
        );

    }


    // Error screen
    if (error && !course) {

        return (
            <div className="mx-auto max-w-3xl px-6 py-24 text-center">

                <p className="mb-5 text-red-600">
                    {error}
                </p>

                <Link
                    to="/student/my-courses"
                    className="font-semibold text-green-700"
                >
                    Back to My Courses
                </Link>

            </div>
        );

    }

    if (!course) return null;


    return (

        <div className="min-h-screen bg-slate-50">

            {/* Course header */}
            <header className="border-b border-slate-200 bg-white px-5 py-4">

                <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4">

                    <div className="min-w-0">

                        <Link
                            to="/student/my-courses"
                            className="mb-1 inline-flex items-center gap-1 text-xs font-semibold text-green-700"
                        >
                            <ArrowLeft size={14} />
                            My Courses
                        </Link>

                        <h1 className="truncate text-lg font-bold text-slate-900">
                            {course.title}
                        </h1>

                    </div>

                    <div className="hidden w-64 sm:block">

                        <div className="mb-1 flex justify-between text-xs text-slate-500">

                            <span>Course progress</span>

                            <strong>
                                {progress?.percentage || 0}%
                            </strong>

                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">

                            <div
                                className="h-full rounded-full bg-green-600 transition-all"
                                style={{
                                    width: `${progress?.percentage || 0}%`
                                }}
                            />

                        </div>

                    </div>

                </div>

            </header>


            <div className="mx-auto grid max-w-[1600px] lg:grid-cols-[300px_minmax(0,1fr)]">


                {/* Course modules and lessons */}
                <aside className="border-b border-slate-200 bg-white lg:min-h-[calc(100vh-73px)] lg:border-b-0 lg:border-r">

                    <div className="border-b border-slate-100 p-5">

                        <h2 className="flex items-center gap-2 font-bold text-slate-900">

                            <BookOpen size={18} className="text-green-700" />

                            Course content

                        </h2>

                        <p className="mt-1 text-xs text-slate-500">

                            {progress?.completedLessons || 0} of {progress?.totalLessons || 0} lessons completed

                        </p>

                    </div>


                    <div className="max-h-[65vh] overflow-y-auto p-3 lg:max-h-[calc(100vh-145px)]">

                        {modules.map((module) => {

                            const lessons = lessonsByModule[module.id] || [];

                            const expanded = Boolean(expandedModules[module.id]);

                            return (

                                <section
                                    key={module.id}
                                    className="mb-2 overflow-hidden rounded-lg border border-slate-200"
                                >

                                    <button
                                        onClick={() => setExpandedModules((old) => ({
                                            ...old,
                                            [module.id]: !old[module.id]
                                        }))}
                                        className="flex w-full items-center justify-between bg-slate-50 px-3 py-3 text-left text-sm font-semibold text-slate-800"
                                    >

                                        <span className="pr-2">
                                            {module.module_order}. {module.title}
                                        </span>

                                        {expanded
                                            ? <ChevronDown size={17} />
                                            : <ChevronRight size={17} />
                                        }

                                    </button>


                                    {expanded && (

                                        <div className="p-1">

                                            {lessons.map((lesson) => {

                                                const isDone = completedIds.has(
                                                    Number(lesson.id)
                                                );

                                                const isSelected =
                                                    selectedLesson?.id === lesson.id;

                                                return (

                                                    <button
                                                        key={lesson.id}
                                                        onClick={() => openLesson(lesson)}
                                                        className={`flex w-full items-start gap-2 rounded-md px-3 py-3 text-left text-sm transition ${
                                                            isSelected
                                                                ? "bg-green-50 text-green-800"
                                                                : "text-slate-600 hover:bg-slate-50"
                                                        }`}
                                                    >

                                                        <span className="mt-0.5">

                                                            {isDone
                                                                ? <CheckCircle2 size={16} className="text-green-600" />
                                                                : <BookOpen size={16} />
                                                            }

                                                        </span>

                                                        <span className="min-w-0 flex-1">

                                                            {lesson.lesson_order}. {lesson.title}

                                                            <span className="mt-1 block text-xs text-slate-400">

                                                                {lesson.duration_minutes || 5} min

                                                            </span>

                                                        </span>

                                                    </button>

                                                );

                                            })}

                                            {lessons.length === 0 && (

                                                <p className="px-3 py-3 text-xs text-slate-400">
                                                    No lessons added yet.
                                                </p>

                                            )}

                                        </div>

                                    )}

                                </section>

                            );

                        })}


                        {modules.length === 0 && (

                            <p className="p-4 text-sm text-slate-500">
                                No modules have been added to this course yet.
                            </p>

                        )}

                    </div>

                </aside>


                {/* Main lesson content */}
                <main className="min-w-0 p-4 sm:p-7">

                    {error && (

                        <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">

                            {error}

                            <button
                                onClick={() => setError("")}
                                className="ml-3 font-bold"
                            >
                                Dismiss
                            </button>

                        </div>

                    )}

                    {notice && (

                        <div className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-800">

                            {notice}

                        </div>

                    )}

                    {lessonLoading && (

                        <p className="mb-4 text-sm text-slate-500">
                            Loading lesson...
                        </p>

                    )}


                    {selectedLesson ? (

                        <>

                            {/* Lesson heading */}
                            <div className="mb-6 flex flex-wrap items-start justify-between gap-4">

                                <div>

                                    <p className="mb-2 text-xs font-bold uppercase tracking-wider text-green-700">

                                        Lesson {selectedLesson.lesson_order}

                                    </p>

                                    <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">

                                        {selectedLesson.title}

                                    </h2>

                                    <p className="mt-2 text-sm text-slate-500">

                                        {selectedLesson.duration_minutes || 5} minutes

                                    </p>

                                </div>


                                <button
                                    onClick={handleComplete}
                                    disabled={completedIds.has(Number(selectedLesson.id))}
                                    className="inline-flex items-center gap-2 rounded-lg bg-green-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:bg-green-100 disabled:text-green-800"
                                >

                                    <CheckCircle2 size={17} />

                                    {completedIds.has(Number(selectedLesson.id))
                                        ? "Completed"
                                        : "Mark as complete"
                                    }

                                </button>

                            </div>


                            {/* Lesson content */}
                            <article className="mb-7 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">

                                <div className="prose max-w-none whitespace-pre-wrap leading-8 text-slate-700">

                                    {selectedLesson.content ||
                                        "Your instructor has not added lesson content yet."
                                    }

                                </div>

                            </article>


                            {/* Code editor */}
                            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

                                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">

                                    <div>

                                        <h3 className="flex items-center gap-2 font-bold text-slate-900">

                                            <Code2 size={19} className="text-green-700" />

                                            Practice in the browser

                                        </h3>

                                        <p className="mt-1 text-xs text-slate-500">

                                            Write HTML, CSS and JavaScript, then run your preview.

                                        </p>

                                    </div>


                                    <div className="flex gap-2">

                                        <button
                                            onClick={() => setCode(
                                                selectedExercise?.starter_code || DEFAULT_CODE
                                            )}
                                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                                        >

                                            <RotateCcw size={14} />

                                            Reset

                                        </button>


                                        <button
                                            onClick={() => setPreview(code)}
                                            className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-700"
                                        >

                                            <Play size={14} />

                                            Run code

                                        </button>

                                    </div>

                                </div>


                                {/* Exercise selection */}
                                {exercises.length > 0 && (

                                    <div className="border-b border-slate-100 px-4 py-3">

                                        <label className="mb-1 block text-xs font-semibold text-slate-500">
                                            Exercise
                                        </label>

                                        <select
                                            value={selectedExercise?.id || ""}
                                            onChange={(event) => {

                                                const item = exercises.find(
                                                    (exercise) =>
                                                        String(exercise.id) === event.target.value
                                                );

                                                setSelectedExercise(item);

                                                setCode(item?.starter_code || DEFAULT_CODE);

                                                setPreview(item?.starter_code || DEFAULT_CODE);

                                                setSubmission(null);

                                            }}
                                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm sm:max-w-md"
                                        >

                                            {exercises.map((exercise) => (

                                                <option
                                                    key={exercise.id}
                                                    value={exercise.id}
                                                >
                                                    {exercise.title} ({exercise.difficulty})
                                                </option>

                                            ))}

                                        </select>

                                    </div>

                                )}


                                {/* Editor and preview */}
                                <div className="grid min-w-0 xl:grid-cols-2">

                                    <div className="min-w-0 border-b border-slate-200 xl:border-b-0 xl:border-r">

                                        <div className="bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-200">
                                            index.html
                                        </div>

                                        <Editor
                                            height="390px"
                                            language="html"
                                            theme="vs-dark"
                                            value={code}
                                            onChange={(value) => setCode(value || "")}
                                            options={{
                                                minimap: { enabled: false },
                                                fontSize: 13,
                                                wordWrap: "on",
                                                automaticLayout: true,
                                                scrollBeyondLastLine: false
                                            }}
                                        />

                                    </div>


                                    <div className="min-w-0">

                                        <div className="flex items-center justify-between bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-600">

                                            <span>Live preview</span>

                                            <span className="inline-flex items-center gap-1">

                                                <ShieldCheck size={13} />

                                                Sandboxed

                                            </span>

                                        </div>

                                        <iframe
                                            title="Student code preview"
                                            sandbox="allow-scripts"
                                            srcDoc={preview}
                                            className="h-[390px] w-full bg-white"
                                        />

                                    </div>

                                </div>


                                {/* Exercise submission */}
                                {selectedExercise ? (

                                    <div className="border-t border-slate-200 p-4">

                                        <h4 className="font-semibold text-slate-900">
                                            {selectedExercise.title}
                                        </h4>

                                        <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                                            {selectedExercise.instructions}
                                        </p>


                                        <button
                                            onClick={handleSubmit}
                                            disabled={submitting || !code.trim()}
                                            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-green-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-60"
                                        >

                                            {submitting
                                                ? <LoaderCircle size={16} className="animate-spin" />
                                                : <Send size={16} />
                                            }

                                            {submitting
                                                ? "Submitting..."
                                                : "Submit exercise"
                                            }

                                        </button>


                                        {submission && (

                                            <div className={`mt-4 rounded-lg p-4 text-sm ${
                                                submission.isCorrect
                                                    ? "bg-green-50 text-green-800"
                                                    : "bg-amber-50 text-amber-800"
                                            }`}>

                                                <strong>
                                                    {submission.isCorrect
                                                        ? "All test cases passed!"
                                                        : "Keep practicing"
                                                    }
                                                </strong>

                                                <p className="mt-1">
                                                    {submission.feedback}
                                                </p>

                                            </div>

                                        )}

                                    </div>

                                ) : (

                                    <div className="border-t border-slate-200 p-4 text-sm text-slate-500">

                                        No exercise has been added to this lesson yet.
                                        You can still practice in the editor.

                                    </div>

                                )}

                            </section>

                        </>

                    ) : (

                        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">

                            Choose a lesson from the course content to begin.

                        </div>

                    )}

                </main>

            </div>

        </div>

    );

};

export default CourseLearning;
