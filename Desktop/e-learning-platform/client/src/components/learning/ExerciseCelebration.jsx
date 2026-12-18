import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Award, CheckCircle2, Sparkles } from "lucide-react";

const CONFETTI_COLORS = [
    "#FACC15",
    "#10B981",
    "#2563EB",
    "#F43F5E",
    "#8B5CF6",
    "#0EA5E9",
    "#0B1F3A"
];

// Deterministic precomputed particles avoid impure random calls during React render.
const CONFETTI_PIECES = Array.from({ length: 40 }, (_, index) => {
    const left = 2 + ((index * 23) % 96);
    const delay = ((index * 7) % 10) * 0.045;
    const duration = 2.1 + ((index * 11) % 7) * 0.18;
    const drift = ((index % 2 === 0 ? 1 : -1) * (16 + ((index * 13) % 52)));
    const rotation = (index % 2 === 0 ? 1 : -1) * (360 + ((index * 67) % 360));
    const width = index % 3 === 0 ? 8 : index % 3 === 1 ? 10 : 7;
    const height = index % 3 === 2 ? 7 : 13;
    const borderRadius = index % 3 === 2 ? "9999px" : "2px";

    return {
        id: index,
        color: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
        left: `${left}%`,
        delay: `${delay.toFixed(2)}s`,
        duration: `${duration.toFixed(2)}s`,
        drift: `${drift}px`,
        rotation: `${rotation}deg`,
        width: `${width}px`,
        height: `${height}px`,
        borderRadius
    };
});

export const ConfettiOverlay = ({ burstId, onComplete }) => {
    useEffect(() => {
        if (!burstId) return undefined;

        const prefersReducedMotion =
            typeof window !== "undefined" &&
            window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

        const timeoutMs = prefersReducedMotion ? 50 : 3500;
        const timer = window.setTimeout(() => {
            onComplete?.();
        }, timeoutMs);

        return () => window.clearTimeout(timer);
    }, [burstId, onComplete]);

    if (!burstId) return null;

    if (
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
    ) {
        return null;
    }

    return (
        <div
            key={burstId}
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
        >
            {CONFETTI_PIECES.map((piece) => (
                <span
                    key={piece.id}
                    className="lh-confetti-piece"
                    style={{
                        left: piece.left,
                        width: piece.width,
                        height: piece.height,
                        borderRadius: piece.borderRadius,
                        backgroundColor: piece.color,
                        "--confetti-delay": piece.delay,
                        "--confetti-duration": piece.duration,
                        "--confetti-drift": piece.drift,
                        "--confetti-rot": piece.rotation
                    }}
                />
            ))}
        </div>
    );
};

export const ExerciseCelebrationBanner = ({
    passedCount = 0,
    totalTests = 0,
    courseCompleted = false,
    nextExercise = null,
    onSelectNextExercise,
    courseReturnTo,
    courseReturnLabel = "Return to Course",
    onReturnAction
}) => {
    return (
        <div
            role="status"
            aria-live="polite"
            className="lh-celebration-pop relative overflow-hidden rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-amber-50/70 p-4 shadow-sm sm:p-5"
        >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3.5">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-white shadow-xs sm:h-14 sm:w-14">
                        <span className="text-3xl sm:text-4xl" role="img" aria-label="Celebration">
                            🎉
                        </span>
                    </div>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-display text-lg font-extrabold text-slate-900 sm:text-xl">
                                Excellent Work!
                            </h3>
                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-100/80 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                                <CheckCircle2 size={13} />
                                {passedCount} / {totalTests} checks passed
                            </span>
                        </div>
                        <p className="mt-1 text-sm font-semibold text-slate-800">
                            Congratulations! You&apos;ve successfully completed this exercise.
                        </p>
                        <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800 sm:text-sm">
                            <Sparkles size={14} className="shrink-0 text-[#D97706]" />
                            Keep learning. You&apos;re getting better every day!
                        </p>
                    </div>
                </div>

                {(nextExercise || courseCompleted || courseReturnTo || onReturnAction) && (
                    <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                        {nextExercise && onSelectNextExercise && (
                            <button
                                type="button"
                                onClick={() => onSelectNextExercise(nextExercise)}
                                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0B1F3A] px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#132E52]"
                            >
                                Next Exercise
                                <ArrowRight size={14} />
                            </button>
                        )}
                        {courseCompleted && (
                            <Link
                                to="/student/certificates"
                                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#FACC15] px-3.5 py-2 text-xs font-bold text-[#07172D] shadow-xs transition hover:bg-[#FDE047]"
                            >
                                <Award size={14} />
                                View Certificate
                            </Link>
                        )}
                        {onReturnAction ? (
                            <button
                                type="button"
                                onClick={onReturnAction}
                                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                            >
                                {courseReturnLabel}
                            </button>
                        ) : courseReturnTo ? (
                            <Link
                                to={courseReturnTo}
                                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                            >
                                {courseReturnLabel}
                            </Link>
                        ) : null}
                    </div>
                )}
            </div>
        </div>
    );
};
