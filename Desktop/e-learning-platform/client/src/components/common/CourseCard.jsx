
import { Link } from "react-router-dom";
import {
    Clock,
    User,
    BookOpen,
    ArrowUpRight,
    GraduationCap
} from "lucide-react";

const CourseCard = ({ course }) => {
    const difficultyColors = {
        Beginner: "bg-emerald-50 text-emerald-700",
        Intermediate: "bg-amber-50 text-amber-700",
        Advanced: "bg-rose-50 text-rose-700"
    };

    const difficultyStyle =
        difficultyColors[course.difficulty] ||
        "bg-blue-50 text-blue-700";

    return (
        <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-2 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-950/10">

            {/* Course image */}
            <div className="relative h-48 overflow-hidden bg-gradient-to-br from-blue-100 via-indigo-100 to-violet-100">

                {course.thumbnail_url ? (
                    <img
                        src={course.thumbnail_url}
                        alt={course.title}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                    />
                ) : (
                    <div className="flex h-full items-center justify-center">
                        <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-white/70 text-blue-600 shadow-sm">
                            <BookOpen size={38} />
                        </div>
                    </div>
                )}

                <div className="absolute left-4 top-4">
                    <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${difficultyStyle}`}>
                        {course.difficulty || "All levels"}
                    </span>
                </div>

                <div className="absolute right-4 top-4 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm">
                    {course.category_name || "General"}
                </div>
            </div>

            {/* Course information */}
            <div className="flex flex-1 flex-col p-5">

                <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600">
                    <GraduationCap size={16} />
                    LearnHub Course
                </div>

                <h3 className="mb-3 text-xl font-bold leading-snug text-slate-900 transition group-hover:text-blue-700">
                    {course.title}
                </h3>

                <p className="mb-5 line-clamp-3 flex-1 text-sm leading-7 text-slate-500">
                    {course.description || "Explore this course and develop valuable new skills."}
                </p>

                {/* Course details */}
                <div className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-slate-100 pt-4 text-sm text-slate-500">

                    <div className="flex items-center gap-2">
                        <Clock size={16} className="text-blue-500" />
                        <span>{course.duration_minutes || 0} min</span>
                    </div>

                    <div className="flex min-w-0 items-center gap-2">
                        <User size={16} className="shrink-0 text-violet-500" />
                        <span className="truncate">
                            {course.instructor_name || "Instructor"}
                        </span>
                    </div>

                </div>

                {/* View course */}
                <Link
                    to={`/courses/${course.id}`}
                    className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/20 transition hover:from-blue-700 hover:to-violet-700"
                >
                    View Course
                    <ArrowUpRight
                        size={17}
                        className="transition group-hover:translate-x-1 group-hover:-translate-y-1"
                    />
                </Link>

            </div>
        </article>
    );
};

export default CourseCard;
