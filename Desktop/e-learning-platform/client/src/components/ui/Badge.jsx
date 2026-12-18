const badgeVariants = {
    gold: "bg-[#FACC15] text-[#07172D] border-[#FACC15] font-bold",
    navy: "bg-[#0B1F3A] text-[#FACC15] border-[#0B1F3A] font-bold",
    neutral: "bg-slate-100 text-slate-700 border-slate-200",
    primary: "bg-blue-50 text-blue-700 border-blue-200",
    blue: "bg-blue-50 text-blue-700 border-blue-200",
    violet: "bg-violet-50 text-violet-700 border-violet-200",
    success: "bg-emerald-50 text-emerald-700 border-emerald-200",
    warning: "bg-amber-50 text-amber-800 border-amber-200",
    danger: "bg-rose-50 text-rose-700 border-rose-200",
    info: "bg-sky-50 text-sky-800 border-sky-200"
};

const Badge = ({ children, variant = "neutral", className = "" }) => (
    <span
        className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-0.5 text-xs font-semibold ${badgeVariants[variant] || badgeVariants.neutral} ${className}`}
    >
        {children}
    </span>
);

export default Badge;
