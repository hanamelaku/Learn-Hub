import { useCallback, useEffect, useState } from "react";
import { Star, MessageSquare, Trash2, CheckCircle2 } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import reviewService from "../../services/reviewService";
import {
    Badge,
    Button,
    ConfirmDialog,
    EmptyState,
    ErrorBanner,
    Textarea
} from "../ui";

const CourseReviews = ({ courseId }) => {
    const { user, isAuthenticated } = useAuth();
    const toast = useToast();

    const [reviews, setReviews] = useState([]);
    const [summary, setSummary] = useState({
        average_rating: 0,
        total_reviews: 0
    });

    const [rating, setRating] = useState(5);
    const [comment, setComment] = useState("");
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [error, setError] = useState("");

    const isStudent = isAuthenticated && user?.role === "student";

    const myReview = reviews.find(
        (review) => Number(review.student_id) === Number(user?.id)
    );

    const loadReviews = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const data = await reviewService.getCourseReviews(courseId);

            setReviews(data.reviews || []);
            setSummary(data.summary || {
                average_rating: 0,
                total_reviews: 0
            });
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "We couldn't load the course reviews."
            );
        } finally {
            setLoading(false);
        }
    }, [courseId]);

    useEffect(() => {
        loadReviews();
    }, [loadReviews]);

    useEffect(() => {
        if (myReview) {
            setRating(Number(myReview.rating));
            setComment(myReview.comment || "");
        }
    }, [myReview]);

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            setSubmitting(true);
            setError("");

            const data = await reviewService.submitReview(
                Number(courseId),
                rating,
                comment.trim()
            );

            toast.success(data.message || "Your review has been saved.");
            await loadReviews();
        } catch (err) {
            const msg = err.response?.data?.message || "Unable to submit your review.";
            setError(msg);
            toast.error(msg);
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async () => {
        try {
            setDeleting(true);
            setError("");

            const data = await reviewService.deleteReview(courseId);

            toast.success(data.message || "Your review has been deleted.");
            setComment("");
            setRating(5);
            setConfirmOpen(false);

            await loadReviews();
        } catch (err) {
            const msg = err.response?.data?.message || "Unable to delete your review.";
            setError(msg);
            toast.error(msg);
        } finally {
            setDeleting(false);
        }
    };

    const avgRating = Number(summary.average_rating || 0);
    const totalReviews = Number(summary.total_reviews || 0);

    return (
        <section className="rounded-xl border border-slate-200 bg-white p-6 md:p-8">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-6">
                <div>
                    <div className="flex items-center gap-2">
                        <MessageSquare className="text-[#0B1F3A]" size={20} />
                        <h2 className="text-xl font-bold text-slate-900">
                            Student Reviews
                        </h2>
                    </div>
                    <p className="mt-1 text-sm text-slate-500">
                        Verified feedback from enrolled LearnHub students.
                    </p>
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <span className="text-3xl font-extrabold tabular-nums text-slate-900">
                        {avgRating.toFixed(1)}
                    </span>
                    <div>
                        <div className="flex text-amber-400">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <Star
                                    key={star}
                                    size={15}
                                    fill={star <= Math.round(avgRating) ? "currentColor" : "none"}
                                />
                            ))}
                        </div>
                        <p className="mt-0.5 text-xs font-medium text-slate-500">
                            {totalReviews} {totalReviews === 1 ? "review" : "reviews"}
                        </p>
                    </div>
                </div>
            </div>

            {error && (
                <div className="mb-5">
                    <ErrorBanner message={error} onRetry={loadReviews} />
                </div>
            )}

            {isStudent && (
                <form
                    onSubmit={handleSubmit}
                    className="mb-8 rounded-xl border border-slate-200 bg-slate-50/70 p-5"
                >
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-slate-900">
                            {myReview ? "Update your review" : "Share your experience"}
                        </h3>
                        {myReview && (
                            <Badge variant="success">
                                <CheckCircle2 size={12} /> Published
                            </Badge>
                        )}
                    </div>

                    <p className="mb-2 text-xs font-medium text-slate-600">
                        Select your rating
                    </p>

                    <div className="mb-4 flex gap-1.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                            <button
                                key={star}
                                type="button"
                                onClick={() => setRating(star)}
                                aria-label={`Rate ${star} stars`}
                                className="rounded p-1 text-amber-400 transition hover:scale-110 focus-visible:outline-2 focus-visible:outline-blue-600"
                            >
                                <Star
                                    size={24}
                                    fill={star <= rating ? "currentColor" : "none"}
                                />
                            </button>
                        ))}
                    </div>

                    <Textarea
                        id={`review-comment-${courseId}`}
                        label="Your review"
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        rows={3}
                        maxLength={1000}
                        placeholder="What did you enjoy about this course? What could be improved?"
                    />

                    <div className="mt-4 flex flex-wrap items-center gap-3">
                        <Button type="submit" loading={submitting}>
                            {myReview ? "Update Review" : "Submit Review"}
                        </Button>

                        {myReview && (
                            <Button
                                type="button"
                                variant="dangerOutline"
                                onClick={() => setConfirmOpen(true)}
                                disabled={deleting}
                            >
                                <Trash2 size={15} />
                                Delete Review
                            </Button>
                        )}
                    </div>
                </form>
            )}

            {!isAuthenticated && (
                <p className="mb-6 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                    Log in as a student and enroll in this course to share your review.
                </p>
            )}

            {isAuthenticated && !isStudent && (
                <p className="mb-6 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                    Course reviews can be submitted by enrolled students.
                </p>
            )}

            <div className="space-y-4">
                {loading ? (
                    <div className="space-y-3">
                        {[1, 2].map((i) => (
                            <div key={i} className="h-24 animate-pulse rounded-xl bg-slate-100" />
                        ))}
                    </div>
                ) : reviews.length === 0 ? (
                    <EmptyState
                        icon={MessageSquare}
                        title="No reviews yet"
                        description="Be the first enrolled student to share feedback on this course."
                    />
                ) : (
                    reviews.map((review, index) => (
                        <article
                            key={review.id || `${review.student_id}-${index}`}
                            className="rounded-xl border border-slate-100 bg-slate-50/50 p-4"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-2.5">
                                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0B1F3A] text-xs font-bold text-[#FACC15]">
                                        {(review.student_name || "S").charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <h4 className="text-sm font-bold text-slate-900">
                                                {review.student_name}
                                            </h4>
                                            {Number(review.student_id) === Number(user?.id) && (
                                                <Badge variant="info">You</Badge>
                                            )}
                                        </div>
                                        <p className="text-xs text-slate-400">
                                            {review.created_at
                                                ? new Date(review.created_at).toLocaleDateString()
                                                : ""}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex text-amber-400">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <Star
                                            key={star}
                                            size={15}
                                            fill={star <= Number(review.rating) ? "currentColor" : "none"}
                                        />
                                    ))}
                                </div>
                            </div>

                            {review.comment && (
                                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                                    {review.comment}
                                </p>
                            )}
                        </article>
                    ))
                )}
            </div>

            <ConfirmDialog
                open={confirmOpen}
                onClose={() => setConfirmOpen(false)}
                onConfirm={handleDelete}
                loading={deleting}
                title="Delete your review"
                message="Are you sure you want to remove your review from this course? You can always post a new one later."
                confirmLabel="Delete Review"
                variant="danger"
            />
        </section>
    );
};

export default CourseReviews;
