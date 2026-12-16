import { useState } from "react";
import { Link } from "react-router-dom";
import { Clock, BookOpen, Star, Code2, ArrowRight } from "lucide-react";
import { resolveCourseThumbnail } from "../../utils/courseThumbnail";

const levelStyle = {
    beginner: "bg-[#FACC15] text-[#07172D]",
    intermediate: "bg-[#0B1F3A] text-[#FACC15] ring-1 ring-[#FACC15]/30",
    advanced: "bg-[#07172D] text-white"
};

const CourseCard = ({ course }) => {
    const [imgFailed, setImgFailed] = useState(false);

    const level = (course.difficulty || "beginner").toLowerCase();
    const avgRating = Number(course.average_rating || 0);
    const reviewCount = Number(course.review_count || 0);
    const instructorName = course.instructor_name || "LearnHub Instructor";
    const summaryText =
        course.short_summary ||
        course.description ||
        "Structured lessons, interactive coding exercises, and quizzes.";

    const thumbnailSrc = resolveCourseThumbnail(course.thumbnail_url);
    const showImage = Boolean(thumbnailSrc) && !imgFailed;

    return (
        <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
            {/* Consistent 16:9 Thumbnail Zone with Graceful Fallback */}
            <Link
                to={`/courses/${course.id}`}
                className="relative block aspect-video w-full overflow-hidden bg-[#0B1F3A]"
            >
                {showImage ? (
                    <img
                        src={thumbnailSrc}
                        alt={course.title}
                        onError={() => setImgFailed(true)}
                        loading="lazy"
                        className="h-full w-full object-cover object-center transition duration-300 group-hover:scale-105"
                    />
                ) : (
                    <div className="lh-hero-surface flex h-full w-full flex-col justify-between p-4 text-white">
                        <div className="flex justify-end opacity-25">
                            <Code2 size={42} className="text-[#FACC15]" />
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#132C4E] text-[#FACC15] ring-1 ring-white/15">
                                <BookOpen size={15} />
                            </div>
                            <span className="truncate text-xs font-semibold tracking-wide text-slate-200">
                                {course.category_name || "Programming"}
                            </span>
                        </div>
                    </div>
                )}

                {/* Difficulty Badge */}
                <span
                    className={`absolute left-3 top-3 rounded-md px-2.5 py-0.5 text-[11px] font-bold capitalize shadow-xs ${
                        levelStyle[level] || levelStyle.beginner
                    }`}
                >
                    {course.difficulty || "Beginner"}
                </span>

                {/* Category Pill */}
                <span className="absolute bottom-2.5 left-3 max-w-[75%] truncate rounded-md bg-[#07172D]/85 px-2 py-0.5 text-[10px] font-semibold text-slate-100 backdrop-blur-xs ring-1 ring-white/15">
                    {course.category_name || "Course"}
                </span>
            </Link>

            {/* Card Body */}
            <div className="flex flex-1 flex-col p-4">
                <Link to={`/courses/${course.id}`} className="block">
                    <h3 className="line-clamp-2 text-[15px] font-bold leading-snug text-slate-900 transition group-hover:text-[#1D4ED8]">
                        {course.title}
                    </h3>
                </Link>

                <p className="mt-2 line-clamp-3 flex-1 text-xs leading-relaxed text-slate-600">
                    {summaryText}
                </p>

                {/* Instructor + Rating Row */}
                <div className="mt-4 flex items-center justify-between gap-2 text-xs">
                    <div className="flex min-w-0 items-center gap-2">
                        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0B1F3A] text-[10px] font-bold text-[#FACC15]">
                            {instructorName.charAt(0).toUpperCase()}
                        </div>
                        <span className="truncate font-medium text-slate-700">
                            {instructorName}
                        </span>
                    </div>

                    {reviewCount > 0 && (
                        <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-slate-700">
                            <Star size={13} className="text-[#FACC15]" fill="#FACC15" />
                            {avgRating.toFixed(1)}
                            <span className="font-normal text-slate-400">({reviewCount})</span>
                        </span>
                    )}
                </div>

                {/* Footer */}
                <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                        <Clock size={13} className="text-slate-400" />
                        {course.lesson_count ? `${course.lesson_count} Lessons` : `${course.duration_minutes || 0} min`}
                    </span>
                    <Link
                        to={`/courses/${course.id}`}
                        className="inline-flex items-center gap-1 font-bold text-[#1D4ED8] transition hover:text-[#0B1F3A]"
                    >
                        View Course
                        <ArrowRight size={13} />
                    </Link>
                </div>
            </div>
        </article>
    );
};

export default CourseCard;
