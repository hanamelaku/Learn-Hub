import { AlertCircle, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import Button from "./Button";

export const EmptyState = ({ icon: Icon, title, description, action }) => (
    <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center sm:px-6 sm:py-14">
        {Icon && (
            <div className="mx-auto mb-3.5 flex h-11 w-11 items-center justify-center rounded-xl bg-[#0B1F3A] text-[#FACC15] sm:mb-4 sm:h-12 sm:w-12">
                <Icon size={21} />
            </div>
        )}
        <h3 className="text-sm font-bold text-slate-900 sm:text-base">{title}</h3>
        {description && (
            <p className="mx-auto mt-1.5 max-w-md text-xs text-slate-500 sm:text-sm">{description}</p>
        )}
        {action && <div className="mt-4 sm:mt-5">{action}</div>}
    </div>
);

export const ErrorBanner = ({ message, onRetry }) => {
    if (!message) return null;
    return (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <div className="flex items-center gap-2.5">
                <AlertCircle size={17} className="shrink-0 text-rose-600" />
                <span>{message}</span>
            </div>
            {onRetry && (
                <Button variant="outline" size="sm" onClick={onRetry}>
                    <RefreshCw size={13} /> Retry
                </Button>
            )}
        </div>
    );
};

export const CardSkeleton = ({ count = 4 }) => (
    <div className="grid grid-cols-1 gap-4 min-[400px]:grid-cols-2 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: count }).map((_, idx) => (
            <div key={idx} className="animate-pulse overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="h-32 bg-slate-200 sm:h-40" />
                <div className="space-y-2.5 p-3.5 sm:space-y-3 sm:p-4">
                    <div className="h-4 w-3/4 rounded bg-slate-200" />
                    <div className="h-3 w-full rounded bg-slate-200" />
                    <div className="h-3 w-2/3 rounded bg-slate-200" />
                    <div className="h-8 w-full rounded-lg bg-slate-200" />
                </div>
            </div>
        ))}
    </div>
);

export const StatCard = ({ label, value, helper, icon: Icon, tone = "navy", className = "" }) => {
    const tones = {
        navy: "bg-[#0B1F3A] text-[#FACC15]",
        gold: "bg-[#FACC15]/20 text-[#926B00]",
        blue: "bg-blue-50 text-blue-700",
        violet: "bg-violet-50 text-violet-700",
        emerald: "bg-emerald-50 text-emerald-700",
        amber: "bg-[#FACC15]/20 text-[#926B00]",
        slate: "bg-slate-100 text-slate-700",
        rose: "bg-rose-50 text-rose-700"
    };

    return (
        <div className={`rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs sm:p-5 ${className}`}>
            <div className="flex items-start justify-between gap-2.5 sm:gap-3">
                <div className="min-w-0">
                    <p className="truncate text-[11px] font-semibold uppercase tracking-wide text-slate-500 sm:text-xs">
                        {label}
                    </p>
                    <p className="mt-1 text-xl font-extrabold tabular-nums text-[#07172D] sm:mt-2 sm:text-3xl">
                        {value}
                    </p>
                </div>
                {Icon && (
                    <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg sm:h-10 sm:w-10 ${tones[tone] || tones.navy}`}>
                        <Icon size={17} className="sm:h-5 sm:w-5" />
                    </div>
                )}
            </div>
            {helper && <p className="mt-1.5 truncate text-[11px] text-slate-500 sm:mt-2.5 sm:text-xs">{helper}</p>}
        </div>
    );
};

export const Pagination = ({ page, totalPages, onPageChange }) => {
    if (totalPages <= 1) return null;
    return (
        <div className="mt-8 flex items-center justify-center gap-2">
            <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => onPageChange(page - 1)}
            >
                <ChevronLeft size={15} /> Previous
            </Button>
            <span className="px-3 text-xs font-semibold text-slate-600">
                Page {page} of {totalPages}
            </span>
            <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => onPageChange(page + 1)}
            >
                Next <ChevronRight size={15} />
            </Button>
        </div>
    );
};
