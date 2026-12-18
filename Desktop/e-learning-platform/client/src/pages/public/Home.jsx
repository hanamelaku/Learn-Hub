import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
    ArrowRight,
    BookOpen,
    Code2,
    Award,
    ClipboardCheck,
    TrendingUp,
    Layers3,
    Play,
    GraduationCap,
    Search,
    X
} from "lucide-react";
import courseService from "../../services/courseService";
import categoryService from "../../services/categoryService";
import { useAuth } from "../../context/AuthContext";
import CourseCard from "../../components/courses/CourseCard";
import { CardSkeleton, Button } from "../../components/ui";
import heroStudentImg from "../../assets/hero-student.jpg";

const Home = () => {
    const { isAuthenticated, user } = useAuth();
    const [courses, setCourses] = useState([]);
    const [categories, setCategories] = useState([]);
    const [platformSummary, setPlatformSummary] = useState(null);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedCategoryId, setSelectedCategoryId] = useState("");

    useEffect(() => {
        const loadData = async () => {
            try {
                setLoading(true);
                const [courseRes, catRes, summaryRes] = await Promise.all([
                    courseService.getCourses().catch(() => ({ courses: [] })),
                    categoryService.getCategories().catch(() => ({ categories: [] })),
                    courseService.getPlatformSummary().catch(() => null)
                ]);
                setCourses(courseRes.courses || []);
                setCategories(catRes.categories || []);
                setPlatformSummary(summaryRes?.summary || null);
            } finally {
                setLoading(false);
            }
        };
        loadData();
    }, []);

    const dashboardRoute =
        user?.role === "instructor"
            ? "/instructor/dashboard"
            : user?.role === "admin"
            ? "/admin/dashboard"
            : "/student/dashboard";

    const filteredCourses = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return courses
            .filter((course) => {
                const matchesCategory =
                    !selectedCategoryId ||
                    String(course.category_id) === String(selectedCategoryId);
                if (!matchesCategory) return false;
                if (!q) return true;
                return (
                    (course.title || "").toLowerCase().includes(q) ||
                    (course.description || "").toLowerCase().includes(q) ||
                    (course.category_name || "").toLowerCase().includes(q) ||
                    (course.instructor_name || "").toLowerCase().includes(q)
                );
            })
            .slice(0, 8);
    }, [courses, searchQuery, selectedCategoryId]);

    const benefits = [
        {
            icon: Layers3,
            title: "Structured Learning",
            description: "Courses organized into modules and clear step-by-step programming lessons."
        },
        {
            icon: Code2,
            title: "Interactive Coding Practice",
            description: "Write and run HTML, CSS, and JavaScript safely inside the browser sandbox."
        },
        {
            icon: ClipboardCheck,
            title: "Quizzes & Assessments",
            description: "Practice with automatic exercise checking and instant quiz grading."
        },
        {
            icon: TrendingUp,
            title: "Progress Tracking",
            description: "Monitor lesson completion and resume directly from your last visited lesson."
        },
        {
            icon: Award,
            title: "Completion Certificates",
            description: "Receive downloadable A4 PDF certificates with public QR verification."
        }
    ];

    const steps = [
        { num: "1", title: "Explore courses", text: "Search topics and compare course curricula." },
        { num: "2", title: "Enroll in a course", text: "Join with one click from your student account." },
        { num: "3", title: "Learn through lessons", text: "Study clear explanations and code examples." },
        { num: "4", title: "Practice and complete assessments", text: "Solve coding challenges and pass quizzes." },
        { num: "5", title: "Earn a certificate", text: "Download your verified LearnHub PDF credential." }
    ];

    return (
        <div className="bg-[#F8FAFC]">
            {/* SECTION B — HERO */}
            <section className="lh-hero-surface border-b border-white/10 pb-8 pt-6 text-white sm:pb-12 sm:pt-10 lg:pt-14">
                <div className="mx-auto max-w-7xl px-3.5 sm:px-6 lg:px-8">
                    <div className="grid items-center gap-6 sm:gap-10 lg:grid-cols-12">
                        {/* Hero Copy */}
                        <div className="lg:col-span-5">
                            <h1 className="font-display text-3xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-[52px]">
                                Learn Skills.
                                <br />
                                Advance Your
                                <br />
                                <span className="text-[#FACC15]">Future.</span>
                            </h1>

                            <p className="mt-3.5 max-w-md text-sm leading-relaxed text-slate-300 sm:mt-5 sm:text-base">
                                LearnHub is an interactive e-learning platform where you study structured programming lessons, run real code in the browser, and earn verifiable certificates.
                            </p>

                            <div className="mt-5 flex flex-wrap items-center gap-2.5 sm:mt-7 sm:gap-3">
                                <Link
                                    to="/courses"
                                    className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#FACC15] px-4 py-2.5 text-sm font-bold text-[#07172D] transition hover:bg-[#FDE047] sm:px-5 sm:py-3"
                                >
                                    Explore Courses
                                    <ArrowRight size={16} />
                                </Link>
                                <Link
                                    to={isAuthenticated ? dashboardRoute : "/register"}
                                    className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-white/25 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/12 sm:px-5 sm:py-3"
                                >
                                    {isAuthenticated ? "My Workspace" : "Start Learning"}
                                    <span className="flex h-5 w-5 items-center justify-center rounded-full border border-white/40">
                                        <Play size={10} fill="currentColor" className="ml-0.5" />
                                    </span>
                                </Link>
                            </div>

                            {/* Compact Interactive Code Lab Card (below hero buttons) */}
                            <Link
                                to="/playground"
                                className="lh-glass-card group mt-4 flex items-center justify-between gap-3 rounded-xl p-3.5 transition hover:border-[#FACC15]/50 sm:mt-5 sm:gap-4 sm:p-4"
                            >
                                <div className="flex min-w-0 items-start gap-3">
                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FACC15]/15 text-[#FACC15] ring-1 ring-[#FACC15]/30">
                                        <Code2 size={18} />
                                    </div>
                                    <div className="min-w-0">
                                        <h2 className="text-sm font-bold text-white">
                                            Interactive Code Lab
                                        </h2>
                                        <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
                                            Practice HTML, CSS and JavaScript directly in your browser.
                                        </p>
                                    </div>
                                </div>
                                <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-bold text-[#FACC15] transition group-hover:bg-[#FACC15] group-hover:text-[#07172D]">
                                    Explore
                                    <ArrowRight size={13} />
                                </span>
                            </Link>
                        </div>

                        {/* Hero Visual (Clean, Unobstructed Developer Photograph) */}
                        <div className="lg:col-span-7">
                            <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#081931] shadow-2xl">
                                <img
                                    src={heroStudentImg}
                                    alt="Student coding on LearnHub"
                                    className="h-52 w-full object-cover object-center sm:h-[360px] lg:h-[420px]"
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* REAL PLATFORM STATISTICS (LIVE FROM MYSQL) */}
            {platformSummary && (
                <section className="border-b border-slate-200 bg-white py-4 sm:py-5">
                    <div className="mx-auto grid max-w-7xl grid-cols-2 gap-3 px-3.5 text-center sm:grid-cols-5 sm:gap-4 sm:px-6 lg:px-8">
                        <div>
                            <p className="font-display text-xl font-extrabold text-[#07172D] sm:text-2xl">
                                {platformSummary.publishedCourses}
                            </p>
                            <p className="text-[11px] font-semibold text-slate-500 sm:text-xs">Published Courses</p>
                        </div>
                        <div>
                            <p className="font-display text-xl font-extrabold text-[#07172D] sm:text-2xl">
                                {platformSummary.totalCategories}
                            </p>
                            <p className="text-[11px] font-semibold text-slate-500 sm:text-xs">Learning Categories</p>
                        </div>
                        <div>
                            <p className="font-display text-xl font-extrabold text-[#07172D] sm:text-2xl">
                                {platformSummary.totalLessons}
                            </p>
                            <p className="text-[11px] font-semibold text-slate-500 sm:text-xs">Structured Lessons</p>
                        </div>
                        <div>
                            <p className="font-display text-xl font-extrabold text-[#07172D] sm:text-2xl">
                                {platformSummary.totalExercises}
                            </p>
                            <p className="text-[11px] font-semibold text-slate-500 sm:text-xs">Coding Exercises</p>
                        </div>
                        <div className="col-span-2 sm:col-span-1">
                            <p className="font-display text-xl font-extrabold text-[#07172D] sm:text-2xl">
                                {platformSummary.totalQuizzes}
                            </p>
                            <p className="text-[11px] font-semibold text-slate-500 sm:text-xs">Course Quizzes</p>
                        </div>
                    </div>
                </section>
            )}

            {/* SECTION C — INTERACTIVE EXPLORE COURSES */}
            <section id="categories" className="mx-auto max-w-7xl px-3.5 py-9 sm:px-6 sm:py-14 lg:px-8">
                <div className="text-center">
                    <h2 className="font-display text-2xl font-extrabold tracking-tight text-[#07172D] sm:text-3xl">
                        Explore Courses
                    </h2>
                    <p className="mx-auto mt-1.5 max-w-xl text-xs text-slate-500 sm:mt-2 sm:text-sm">
                        Search by topic or select a category to discover published LearnHub courses.
                    </p>
                </div>

                {/* Interactive Search + Category Filter Bar */}
                <div className="mx-auto mt-7 max-w-3xl space-y-4">
                    <div className="relative">
                        <Search
                            size={18}
                            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            aria-label="Search courses"
                            placeholder="Search courses by title, topic, or instructor..."
                            className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-11 pr-10 text-sm text-slate-900 shadow-xs outline-none transition focus:border-[#0B1F3A] focus:ring-3 focus:ring-[#FACC15]/30"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery("")}
                                aria-label="Clear search"
                                className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                                <X size={16} />
                            </button>
                        )}
                    </div>

                    {categories.length > 0 && (
                        <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:justify-center sm:gap-2 sm:overflow-visible sm:pb-0">
                            <button
                                type="button"
                                onClick={() => setSelectedCategoryId("")}
                                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                                    selectedCategoryId === ""
                                        ? "bg-[#0B1F3A] text-[#FACC15]"
                                        : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                }`}
                            >
                                All Categories
                            </button>
                            {categories.map((cat) => (
                                <button
                                    key={cat.id}
                                    type="button"
                                    onClick={() => setSelectedCategoryId(String(cat.id))}
                                    className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                                        String(selectedCategoryId) === String(cat.id)
                                            ? "bg-[#FACC15] text-[#07172D]"
                                            : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                    }`}
                                >
                                    {cat.name}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* Courses Grid */}
                <div className="mt-6 sm:mt-9">
                    {loading ? (
                        <CardSkeleton count={4} />
                    ) : filteredCourses.length > 0 ? (
                        <div className="grid grid-cols-1 gap-4 min-[400px]:grid-cols-2 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
                            {filteredCourses.map((course) => (
                                <CourseCard key={course.id} course={course} />
                            ))}
                        </div>
                    ) : (
                        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
                            <BookOpen size={30} className="mx-auto text-slate-400" />
                            <p className="mt-3 text-sm font-bold text-slate-800">
                                No matching courses found
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                                Try another search keyword or clear the selected category.
                            </p>
                            {(searchQuery || selectedCategoryId) && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="mt-4"
                                    onClick={() => {
                                        setSearchQuery("");
                                        setSelectedCategoryId("");
                                    }}
                                >
                                    Reset Filters
                                </Button>
                            )}
                        </div>
                    )}
                </div>

                <div className="mt-10 text-center">
                    <Link
                        to="/courses"
                        className="inline-flex items-center gap-2 rounded-lg bg-[#0B1F3A] px-6 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-[#132E52]"
                    >
                        View All Courses
                        <ArrowRight size={16} />
                    </Link>
                </div>

                {/* Popular Categories Strip */}
                {categories.length > 0 && (
                    <div className="mt-14 border-t border-slate-200 pt-10">
                        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h3 className="font-display text-xl font-extrabold text-[#07172D]">
                                    Popular Categories
                                </h3>
                                <p className="mt-1 text-xs text-slate-500">
                                    Explore tracks across programming, databases, AI, security, and mobile apps.
                                </p>
                            </div>
                            <Link
                                to="/categories"
                                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B1F3A] underline decoration-[#FACC15] decoration-2 underline-offset-4 hover:text-[#1D4ED8]"
                            >
                                View All Categories <ArrowRight size={13} />
                            </Link>
                        </div>
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
                            {categories.slice(0, 6).map((cat) => (
                                <Link
                                    key={cat.id}
                                    to={`/courses?categoryId=${cat.id}`}
                                    className="group overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"
                                >
                                    {cat.image_url && (
                                        <div className="h-20 w-full overflow-hidden bg-[#0B1F3A] sm:h-24">
                                            <img
                                                src={cat.image_url}
                                                alt={cat.name}
                                                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                                            />
                                        </div>
                                    )}
                                    <div className="p-2.5 sm:p-3">
                                        <p className="truncate text-xs font-bold text-[#07172D] group-hover:text-blue-700">
                                            {cat.name}
                                        </p>
                                        <p className="mt-0.5 text-[11px] text-slate-500">
                                            {cat.course_count ?? 0}{" "}
                                            {(cat.course_count ?? 0) === 1 ? "course" : "courses"}
                                        </p>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </div>
                )}
            </section>

            {/* SECTION D — LEARNING BENEFITS */}
            <section
                id="about"
                className="border-y border-slate-200 bg-white px-4 py-14 sm:px-6 lg:px-8"
            >
                <div className="mx-auto max-w-7xl">
                    <div className="text-center">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#926B00]">
                            Why LearnHub
                        </p>
                        <h2 className="mt-1 font-display text-2xl font-extrabold text-[#07172D] sm:text-3xl">
                            Built Around Real Programming Practice
                        </h2>
                    </div>

                    <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
                        {benefits.map((item) => {
                            const Icon = item.icon;
                            return (
                                <div
                                    key={item.title}
                                    className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-5"
                                >
                                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0B1F3A] text-[#FACC15]">
                                        <Icon size={19} />
                                    </div>
                                    <h3 className="mt-4 text-sm font-bold text-[#07172D]">
                                        {item.title}
                                    </h3>
                                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                                        {item.description}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* SECTION E — HOW IT WORKS (5-STEP SEQUENCE) */}
            <section id="process" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
                <div className="text-center">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#926B00]">
                        How It Works
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-extrabold text-[#07172D] sm:text-3xl">
                        Start Learning in Five Simple Steps
                    </h2>
                </div>

                <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                    {steps.map((step) => (
                        <div
                            key={step.num}
                            className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
                        >
                            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FACC15] text-sm font-extrabold text-[#07172D]">
                                {step.num}
                            </div>
                            <h3 className="mt-3.5 text-sm font-bold text-[#07172D]">
                                {step.title}
                            </h3>
                            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                                {step.text}
                            </p>
                        </div>
                    ))}
                </div>

                {/* SECTION F — FINAL CALL TO ACTION */}
                <div className="lh-hero-surface mt-12 flex flex-col items-start justify-between gap-6 rounded-2xl border border-white/10 p-7 text-white shadow-xl sm:flex-row sm:items-center sm:px-10 sm:py-8">
                    <div className="flex items-center gap-4">
                        <div className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#FACC15] text-[#07172D] shadow-md sm:flex">
                            <GraduationCap size={28} />
                        </div>
                        <div>
                            <h2 className="font-display text-xl font-extrabold text-white sm:text-2xl">
                                Ready to Start Learning?
                            </h2>
                            <p className="mt-1 max-w-lg text-sm text-slate-300">
                                Browse our course catalog or create your student account to start coding right away.
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <Link
                            to={isAuthenticated ? dashboardRoute : "/register"}
                            className="inline-flex items-center gap-2 rounded-lg bg-[#FACC15] px-5 py-3 text-sm font-bold text-[#07172D] transition hover:bg-[#FDE047]"
                        >
                            {isAuthenticated ? "Open Dashboard" : "Create Account"}
                            <ArrowRight size={16} />
                        </Link>
                        <Link
                            to="/courses"
                            className="rounded-lg border border-white/25 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/12"
                        >
                            Explore Courses
                        </Link>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default Home;
