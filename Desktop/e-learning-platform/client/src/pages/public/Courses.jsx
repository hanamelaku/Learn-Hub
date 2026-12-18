import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
    BookOpen,
    Code2,
    FileText,
    ArrowRight,
    SlidersHorizontal
} from "lucide-react";

import courseService from "../../services/courseService";
import categoryService from "../../services/categoryService";
import CourseCard from "../../components/courses/CourseCard";
import {
    Button,
    SearchInput,
    Select,
    PageHeader,
    CardSkeleton,
    EmptyState,
    ErrorBanner,
    Pagination,
    Badge
} from "../../components/ui";

const PAGE_SIZE = 9;

const Courses = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const [courses, setCourses] = useState([]);
    const [matchedLessons, setMatchedLessons] = useState([]);
    const [matchedExercises, setMatchedExercises] = useState([]);
    const [categories, setCategories] = useState([]);

    const [search, setSearch] = useState(searchParams.get("q") || "");
    const [categoryId, setCategoryId] = useState(searchParams.get("categoryId") || "");
    const [difficulty, setDifficulty] = useState(searchParams.get("difficulty") || "");
    const [sortBy, setSortBy] = useState("newest");
    const [page, setPage] = useState(1);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        categoryService
            .getCategories()
            .then((data) => setCategories(data.categories || []))
            .catch(() => {});
    }, []);

    const fetchCourses = async () => {
        try {
            setLoading(true);
            setError("");

            const trimmedSearch = search.trim();
            const [data, globalRes] = await Promise.all([
                courseService.getCourses({
                    q: trimmedSearch,
                    categoryId,
                    difficulty
                }),
                trimmedSearch
                    ? courseService.globalSearch(trimmedSearch).catch(() => ({ lessons: [], exercises: [] }))
                    : Promise.resolve({ lessons: [], exercises: [] })
            ]);

            setCourses(data.courses || []);
            setMatchedLessons(globalRes.lessons || []);
            setMatchedExercises(globalRes.exercises || []);
            setPage(1);
        } catch (err) {
            setError(err.response?.data?.message || "Unable to load courses. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCourses();
    }, [search, categoryId, difficulty]);

    const sortedCourses = useMemo(() => {
        const list = [...courses];
        if (sortBy === "popular") {
            return list.sort((a, b) => Number(b.enrollment_count || 0) - Number(a.enrollment_count || 0));
        }
        if (sortBy === "title_asc") {
            return list.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
        }
        if (sortBy === "duration_asc") {
            return list.sort((a, b) => Number(a.duration_minutes || 0) - Number(b.duration_minutes || 0));
        }
        if (sortBy === "duration_desc") {
            return list.sort((a, b) => Number(b.duration_minutes || 0) - Number(a.duration_minutes || 0));
        }
        return list;
    }, [courses, sortBy]);

    const totalPages = Math.max(1, Math.ceil(sortedCourses.length / PAGE_SIZE));
    const paginatedCourses = sortedCourses.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    const clearFilters = () => {
        setSearch("");
        setCategoryId("");
        setDifficulty("");
        setSortBy("newest");
        setSearchParams({}, { replace: true });
    };

    const hasFilters = Boolean(search || categoryId || difficulty);

    return (
        <div className="min-h-screen bg-slate-50">
            <PageHeader
                title="Explore Courses"
                subtitle="Discover practical courses and develop your technology skills."
                breadcrumbs={[{ label: "Home", to: "/" }, { label: "Explore Courses" }]}
            />

            <div className="mx-auto max-w-7xl px-3.5 pb-14 sm:px-6 sm:pb-16 lg:px-8">
                {/* Filter & Search Toolbar */}
                <div className="mb-5 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs sm:mb-6 sm:p-5">
                    <div className="grid grid-cols-1 gap-2.5 sm:gap-3 md:grid-cols-12">
                        <div className="md:col-span-5">
                            <SearchInput
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                onClear={() => setSearch("")}
                                placeholder="Search courses, topics, lessons..."
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 md:col-span-7 md:grid-cols-3 md:gap-3">
                            <div>
                                <Select
                                    aria-label="Filter by category"
                                    value={categoryId}
                                    onChange={(e) => setCategoryId(e.target.value)}
                                >
                                    <option value="">All Categories</option>
                                    {categories.map((cat) => (
                                        <option key={cat.id} value={cat.id}>
                                            {cat.name}
                                        </option>
                                    ))}
                                </Select>
                            </div>

                            <div>
                                <Select
                                    aria-label="Filter by difficulty"
                                    value={difficulty}
                                    onChange={(e) => setDifficulty(e.target.value)}
                                >
                                    <option value="">All Levels</option>
                                    <option value="beginner">Beginner</option>
                                    <option value="intermediate">Intermediate</option>
                                    <option value="advanced">Advanced</option>
                                </Select>
                            </div>

                            <div className="col-span-2 md:col-span-1">
                                <Select
                                    aria-label="Sort courses"
                                    value={sortBy}
                                    onChange={(e) => setSortBy(e.target.value)}
                                >
                                    <option value="newest">Sort: Newest</option>
                                    <option value="popular">Sort: Most Popular</option>
                                    <option value="title_asc">Title: A–Z</option>
                                    <option value="duration_asc">Duration: Shortest</option>
                                    <option value="duration_desc">Duration: Longest</option>
                                </Select>
                            </div>
                        </div>
                    </div>

                    {/* Quick category chips (horizontally scrollable on small phones) */}
                    {categories.length > 0 && (
                        <div className="mt-3.5 flex items-center gap-1.5 overflow-x-auto border-t border-slate-100 pt-3 pb-0.5 sm:mt-4 sm:flex-wrap sm:gap-2 sm:overflow-visible sm:pt-3.5">
                            <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-slate-500">
                                <SlidersHorizontal size={13} /> Topics:
                            </span>
                            <button
                                type="button"
                                onClick={() => setCategoryId("")}
                                className={`shrink-0 rounded-md px-2.5 py-1.5 text-xs font-semibold transition ${
                                    !categoryId
                                        ? "bg-[#0B1F3A] text-[#FACC15]"
                                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                }`}
                            >
                                All
                            </button>
                            {categories.map((cat) => (
                                <button
                                    key={cat.id}
                                    type="button"
                                    onClick={() => setCategoryId(String(cat.id))}
                                    className={`shrink-0 rounded-md px-2.5 py-1.5 text-xs font-semibold transition ${
                                        String(categoryId) === String(cat.id)
                                            ? "bg-[#FACC15] font-bold text-[#07172D]"
                                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                    }`}
                                >
                                    {cat.name}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* Results bar */}
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-slate-600">
                        {loading ? (
                            "Searching courses..."
                        ) : (
                            <>
                                Showing <strong className="text-slate-900">{sortedCourses.length}</strong>{" "}
                                {sortedCourses.length === 1 ? "course" : "courses"}
                            </>
                        )}
                    </p>
                    {hasFilters && (
                        <Button variant="ghost" size="sm" onClick={clearFilters}>
                            Clear all filters
                        </Button>
                    )}
                </div>

                {error && (
                    <div className="mb-6">
                        <ErrorBanner message={error} onRetry={fetchCourses} />
                    </div>
                )}

                {loading ? (
                    <CardSkeleton count={6} />
                ) : paginatedCourses.length > 0 ? (
                    <>
                        <div className="grid grid-cols-1 gap-4 min-[400px]:grid-cols-2 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
                            {paginatedCourses.map((course) => (
                                <CourseCard key={course.id} course={course} />
                            ))}
                        </div>
                        <Pagination
                            page={page}
                            totalPages={totalPages}
                            onPageChange={(next) => {
                                setPage(next);
                                window.scrollTo({ top: 0, behavior: "smooth" });
                            }}
                        />
                    </>
                ) : !error ? (
                    <EmptyState
                        icon={BookOpen}
                        title="No matching courses found"
                        description="Try clearing your filters or searching for a different programming topic."
                        action={
                            hasFilters ? (
                                <Button onClick={clearFilters}>Clear Filters</Button>
                            ) : null
                        }
                    />
                ) : null}

                {/* Matching Lessons & Exercises when searching */}
                {!loading && search.trim() && (matchedLessons.length > 0 || matchedExercises.length > 0) && (
                    <div className="mt-10 grid gap-6 md:grid-cols-2">
                        {matchedLessons.length > 0 && (
                            <div className="rounded-xl border border-slate-200 bg-white p-5">
                                <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
                                    <FileText size={18} className="text-[#0B1F3A]" />
                                    Matching Lessons ({matchedLessons.length})
                                </h3>
                                <div className="space-y-2.5">
                                    {matchedLessons.map((lesson) => (
                                        <Link
                                            key={lesson.id}
                                            to={`/courses/${lesson.course_id}`}
                                            className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 transition hover:border-[#0B1F3A]/40 hover:bg-amber-50/40"
                                        >
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-semibold text-slate-800">
                                                    {lesson.title}
                                                </p>
                                                <p className="mt-0.5 truncate text-xs text-slate-500">
                                                    {lesson.course_title} · {lesson.module_title}
                                                </p>
                                            </div>
                                            <ArrowRight size={15} className="shrink-0 text-[#0B1F3A]" />
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        )}

                        {matchedExercises.length > 0 && (
                            <div className="rounded-xl border border-slate-200 bg-white p-5">
                                <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
                                    <Code2 size={18} className="text-[#0B1F3A]" />
                                    Matching Exercises ({matchedExercises.length})
                                </h3>
                                <div className="space-y-2.5">
                                    {matchedExercises.map((ex) => (
                                        <Link
                                            key={ex.id}
                                            to={`/courses/${ex.course_id}`}
                                            className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 transition hover:border-[#0B1F3A]/40 hover:bg-amber-50/40"
                                        >
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-semibold text-slate-800">
                                                    {ex.title}
                                                </p>
                                                <p className="mt-0.5 truncate text-xs text-slate-500">
                                                    {ex.course_title} · {ex.lesson_title}
                                                </p>
                                            </div>
                                            <Badge variant="neutral" className="capitalize">
                                                {ex.difficulty}
                                            </Badge>
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Courses;
