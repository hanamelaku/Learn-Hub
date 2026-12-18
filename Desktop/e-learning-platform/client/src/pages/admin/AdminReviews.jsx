import { useEffect, useState } from "react";
import { MessageSquare, Star, Trash2, RefreshCw } from "lucide-react";
import adminService from "../../services/adminService";
import { useToast } from "../../context/ToastContext";
import { PageHeader, Badge, Button, EmptyState, ErrorBanner, ConfirmDialog } from "../../components/ui";

const AdminReviews = () => {
    const toast = useToast();
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [error, setError] = useState("");

    const loadReviews = async () => {
        try {
            setLoading(true);
            setError("");
            const data = await adminService.getAllReviews();
            setReviews(data.reviews || []);
        } catch (err) {
            setError(err.response?.data?.message || "Unable to load reviews.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadReviews();
    }, []);

    const confirmDelete = async () => {
        if (!deleteTarget) return;
        try {
            setDeleting(true);
            setError("");
            const res = await adminService.deleteReview(deleteTarget.id);
            toast.success(res.message || "Review removed.");
            setDeleteTarget(null);
            await loadReviews();
        } catch (err) {
            setError(err.response?.data?.message || "Unable to delete review.");
        } finally {
            setDeleting(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 pb-14">
            <PageHeader
                eyebrow="Content Moderation"
                title="Course Reviews"
                subtitle="Inspect student ratings and remove inappropriate or spam course reviews."
                actions={
                    <Button variant="outline" onClick={loadReviews} disabled={loading}>
                        <RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Refresh
                    </Button>
                }
            />

            <div className="mx-auto max-w-6xl space-y-5 px-3.5 sm:px-6 lg:px-8">
                {error && <ErrorBanner message={error} onRetry={loadReviews} />}

                {loading ? (
                    <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                        Loading reviews...
                    </div>
                ) : reviews.length === 0 ? (
                    <EmptyState
                        icon={MessageSquare}
                        title="No student course reviews yet"
                        description="Reviews submitted by enrolled students will appear here."
                    />
                ) : (
                    <div className="space-y-3">
                        {reviews.map((review) => (
                            <div
                                key={review.id}
                                className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5"
                            >
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2.5">
                                        <span className="font-bold text-slate-900">{review.student_name}</span>
                                        <span className="text-xs text-slate-500">{review.student_email}</span>
                                        <Badge variant="primary">{review.course_title}</Badge>
                                    </div>
                                    <div className="mt-2 flex text-amber-400">
                                        {[1, 2, 3, 4, 5].map((star) => (
                                            <Star key={star} size={14} fill={star <= review.rating ? "currentColor" : "none"} />
                                        ))}
                                    </div>
                                    <p className="mt-2 text-sm text-slate-700">
                                        {review.comment || "(No written comment)"}
                                    </p>
                                    <p className="mt-2 text-xs text-slate-400">
                                        {new Date(review.created_at).toLocaleString()}
                                    </p>
                                </div>
                                <Button variant="dangerOutline" size="sm" onClick={() => setDeleteTarget(review)}>
                                    <Trash2 size={14} /> Remove
                                </Button>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <ConfirmDialog
                open={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                onConfirm={confirmDelete}
                loading={deleting}
                title="Remove Review?"
                confirmLabel="Remove Review"
                message={`Remove the course review written by ${deleteTarget?.student_name}?`}
            />
        </div>
    );
};

export default AdminReviews;
