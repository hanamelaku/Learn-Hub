import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
    FolderKanban,
    FolderOpen,
    ArrowRight,
    BookOpen
} from "lucide-react";
import categoryService from "../../services/categoryService";
import courseService from "../../services/courseService";
import CourseCard from "../../components/courses/CourseCard";
import {
    Badge,
    Button,
    EmptyState,
    ErrorBanner,
    PageHeader,
    SearchInput
} from "../../components/ui";

const Categories = () => {
    const [categories, setCategories] = useState([]);
    const [courses, setCourses] = useState([]);
    const [search, setSearch] = useState("");
    const [selectedCategoryId, setSelectedCategoryId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadCategories = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const [catRes, courseRes] = await Promise.all([
                categoryService.getCategories(),
                courseService.getCourses().catch(() => ({ courses: [] }))
            ]);

            setCategories(catRes.categories || []);
            setCourses(courseRes.courses || []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                    "Unable to load categories from the server. Please try again."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadCategories();
    }, [loadCategories]);

    const courseCountByCategory = useMemo(() => {
        const counts = new Map();
        for (const course of courses) {
            const key = String(course.category_id || "");
            if (!key) continue;
            counts.set(key, (counts.get(key) || 0) + 1);
        }
        return counts;
    }, [courses]);

    const filteredCategories = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return categories;
        return categories.filter(
            (cat) =>
                (cat.name || "").toLowerCase().includes(q) ||
                (cat.description || "").toLowerCase().includes(q)
        );
    }, [categories, search]);

    const selectedCategory = useMemo(
        () => categories.find((c) => Number(c.id) === Number(selectedCategoryId)) || null,
        [categories, selectedCategoryId]
    );

    const selectedCategoryCourses = useMemo(() => {
        if (!selectedCategory) return [];
        return courses.filter(
            (course) => Number(course.category_id) === Number(selectedCategory.id)
        );
    }, [courses, selectedCategory]);

    return (
        <div className="min-h-[80vh] bg-[#F8FAFC] pb-16">
            <PageHeader
                title="Browse Categories"
                subtitle="Find learning paths that match your interests."
                breadcrumbs={[{ label: "Home", to: "/" }, { label: "Categories" }]}
                actions={
                    <Link
                        to="/courses"
                        className="inline-flex items-center gap-2 rounded-lg bg-[#FACC15] px-4 py-2 text-xs font-bold text-[#07172D] transition hover:bg-[#FDE047] sm:text-sm"
                    >
                        <BookOpen size={15} />
                        Explore All Courses
                    </Link>
                }
            />

            <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6 lg:px-8">
                {/* Search toolbar */}
                <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
                    <SearchInput
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        onClear={() => setSearch("")}
                        placeholder="Search categories by name or topic..."
                        className="w-full sm:max-w-md"
                    />
                    <p className="text-xs font-semibold text-slate-500">
                        {loading ? (
                            "Loading categories..."
                        ) : (
                            <>
                                Showing{" "}
                                <strong className="text-[#07172D]">{filteredCategories.length}</strong>{" "}
                                {filteredCategories.length === 1 ? "category" : "categories"}
                            </>
                        )}
                    </p>
                </div>

                {error && <ErrorBanner message={error} onRetry={loadCategories} />}

                {/* Categories Grid */}
                {loading ? (
                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {Array.from({ length: 6 }).map((_, idx) => (
                            <div
                                key={idx}
                                className="h-44 animate-pulse rounded-xl border border-slate-200 bg-white p-6"
                            >
                                <div className="h-11 w-11 rounded-lg bg-slate-200" />
                                <div className="mt-4 h-4 w-1/2 rounded bg-slate-200" />
                                <div className="mt-2 h-3 w-full rounded bg-slate-200" />
                                <div className="mt-2 h-3 w-2/3 rounded bg-slate-200" />
                            </div>
                        ))}
                    </div>
                ) : filteredCategories.length > 0 ? (
                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {filteredCategories.map((cat) => {
                            const count =
                                typeof cat.course_count === "number"
                                    ? cat.course_count
                                    : courseCountByCategory.get(String(cat.id)) || 0;
                            const isSelected = Number(selectedCategoryId) === Number(cat.id);

                            return (
                                <article
                                    key={cat.id}
                                    className={`flex flex-col justify-between overflow-hidden rounded-xl border bg-white shadow-xs transition ${
                                        isSelected
                                            ? "border-[#0B1F3A] ring-2 ring-[#FACC15]"
                                            : "border-slate-200 hover:border-slate-300 hover:shadow-md"
                                    }`}
                                >
                                    <div>
                                        {cat.image_url ? (
                                            <div className="relative h-36 w-full overflow-hidden bg-[#0B1F3A]">
                                                <img
                                                    src={cat.image_url}
                                                    alt={cat.name}
                                                    className="h-full w-full object-cover"
                                                />
                                                <Badge
                                                    variant={count > 0 ? "primary" : "neutral"}
                                                    className="absolute right-3 top-3 shadow-xs"
                                                >
                                                    {count} {count === 1 ? "course" : "courses"}
                                                </Badge>
                                            </div>
                                        ) : null}

                                        <div className="p-6">
                                            {!cat.image_url && (
                                                <div className="mb-4 flex items-start justify-between gap-3">
                                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0B1F3A] text-[#FACC15]">
                                                        <FolderKanban size={20} />
                                                    </div>
                                                    <Badge variant={count > 0 ? "primary" : "neutral"}>
                                                        {count} {count === 1 ? "course" : "courses"}
                                                    </Badge>
                                                </div>
                                            )}

                                            <h2 className="font-display text-lg font-bold text-[#07172D]">
                                                {cat.name}
                                            </h2>
                                            <p className="mt-1.5 text-sm leading-6 text-slate-600">
                                                {cat.description ||
                                                    `Explore structured courses, lessons, and practical exercises in ${cat.name}.`}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-6 py-4">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setSelectedCategoryId(isSelected ? null : cat.id)
                                            }
                                            className="text-xs font-bold text-[#0B1F3A] underline decoration-[#FACC15] decoration-2 underline-offset-4 hover:text-[#1D4ED8]"
                                        >
                                            {isSelected ? "Hide Preview" : "Preview Courses"}
                                        </button>

                                        <Link
                                            to={`/courses?categoryId=${cat.id}`}
                                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#132E52]"
                                        >
                                            Browse Courses
                                            <ArrowRight size={13} />
                                        </Link>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                ) : !error ? (
                    <EmptyState
                        icon={FolderOpen}
                        title={
                            categories.length === 0
                                ? "No categories available yet"
                                : "No categories match your search"
                        }
                        description={
                            categories.length === 0
                                ? "Course categories will appear here once configured by administrators."
                                : "Try a different keyword or reset the search bar."
                        }
                        action={
                            search ? (
                                <Button variant="outline" onClick={() => setSearch("")}>
                                    Clear Search
                                </Button>
                            ) : (
                                <Link
                                    to="/courses"
                                    className="inline-flex items-center gap-2 rounded-lg bg-[#FACC15] px-5 py-2.5 text-sm font-bold text-[#07172D]"
                                >
                                    Explore All Courses
                                </Link>
                            )
                        }
                    />
                ) : null}

                {/* Selected Category Courses Preview */}
                {selectedCategory && (
                    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
                        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                            <div>
                                <p className="text-xs font-bold uppercase tracking-wider text-[#926B00]">
                                    Category Courses
                                </p>
                                <h2 className="mt-1 font-display text-xl font-extrabold text-[#07172D]">
                                    {selectedCategory.name}
                                </h2>
                            </div>
                            <Link
                                to={`/courses?categoryId=${selectedCategory.id}`}
                                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1D4ED8] hover:text-[#0B1F3A]"
                            >
                                Open in Full Catalog <ArrowRight size={15} />
                            </Link>
                        </div>

                        {selectedCategoryCourses.length > 0 ? (
                            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                                {selectedCategoryCourses.map((course) => (
                                    <CourseCard key={course.id} course={course} />
                                ))}
                            </div>
                        ) : (
                            <EmptyState
                                icon={BookOpen}
                                title={`No published courses in ${selectedCategory.name} yet`}
                                description="Instructors haven't published courses under this category yet. Check back soon or explore other categories."
                            />
                        )}
                    </section>
                )}
            </div>
        </div>
    );
};

export default Categories;
