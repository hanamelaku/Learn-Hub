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
        <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md">
            {/* Compact Thumbnail Zone with Graceful Fallback */}
            <Link
                to={`/courses/${course.id}`}
                className="relative block aspect-[16/10] w-full overflow-hidden bg-[#0B1F3A] sm:aspect-video"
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
                    className={`absolute left-2.5 top-2.5 rounded-md px-2 py-0.5 text-[10px] font-bold capitalize shadow-xs sm:left-3 sm:top-3 sm:px-2.5 sm:text-[11px] ${
                        levelStyle[level] || levelStyle.beginner
                    }`}
                >
                    {course.difficulty || "Beginner"}
                </span>

                {/* Category Pill */}
                <span className="absolute bottom-2 left-2.5 max-w-[78%] truncate rounded-md bg-[#07172D]/85 px-2 py-0.5 text-[10px] font-semibold text-slate-100 backdrop-blur-xs ring-1 ring-white/15 sm:bottom-2.5 sm:left-3">
                    {course.category_name || "Course"}
                </span>
            </Link>

            {/* Card Body */}
            <div className="flex flex-1 flex-col p-3.5 sm:p-4">
                <Link to={`/courses/${course.id}`} className="block">
                    <h3 className="line-clamp-2 text-sm font-bold leading-snug text-slate-900 transition group-hover:text-blue-700 sm:text-[15px]">
                        {course.title}
                    </h3>
                </Link>

                <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-relaxed text-slate-600">
                    {summaryText}
                </p>

                {/* Instructor + Rating Row */}
                <div className="mt-3 flex items-center justify-between gap-2 text-xs sm:mt-3.5">
                    <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                        <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-violet-600 text-[10px] font-bold text-white sm:h-6 sm:w-6">
                            {instructorName.charAt(0).toUpperCase()}
                        </div>
                        <span className="truncate font-medium text-slate-700">
                            {instructorName}
                        </span>
                    </div>

                    {reviewCount > 0 && (
                        <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-slate-700">
                            <Star size={12} className="text-[#FACC15]" fill="#FACC15" />
                            {avgRating.toFixed(1)}
                            <span className="hidden font-normal text-slate-400 sm:inline">({reviewCount})</span>
                        </span>
                    )}
                </div>

                {/* Footer */}
                <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs sm:mt-3 sm:pt-3">
                    <span className="inline-flex items-center gap-1 font-medium text-slate-600">
                        <Clock size={12} className="text-slate-400 sm:h-[13px] sm:w-[13px]" />
                        {course.lesson_count ? `${course.lesson_count} Lessons` : `${course.duration_minutes || 0} min`}
                    </span>
                    <Link
                        to={`/courses/${course.id}`}
                        className="inline-flex items-center gap-1 font-bold text-blue-700 transition hover:text-violet-700"
                    >
                        View
                        <ArrowRight size={13} />
                    </Link>
                </div>
            </div>
        </article>
    );
};

export default CourseCard;
