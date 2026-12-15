const ProgressBar = ({
    value = 0,
    label,
    showPercent = true,
    size = "md",
    tone = "gold",
    track = "light"
}) => {
    const pct = Math.max(0, Math.min(100, Number(value) || 0));
    const heights = { sm: "h-1.5", md: "h-2", lg: "h-2.5" };
    const tones = {
        gold: "bg-[#FACC15]",
        primary: "bg-[#FACC15]",
        navy: "bg-[#0B1F3A]",
        success: "bg-emerald-500",
        warning: "bg-amber-500"
    };

    const isDarkTrack = track === "dark";

    return (
        <div>
            {(label || showPercent) && (
                <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className={`font-medium ${isDarkTrack ? "text-slate-300" : "text-slate-600"}`}>
                        {label}
                    </span>
                    {showPercent && (
                        <span
                            className={`font-bold tabular-nums ${
                                isDarkTrack ? "text-[#FACC15]" : "text-[#0B1F3A]"
                            }`}
                        >
                            {pct}%
                        </span>
                    )}
                </div>
            )}
            <div
                className={`w-full overflow-hidden rounded-full ${
                    isDarkTrack ? "bg-white/15" : "bg-slate-200"
                } ${heights[size] || heights.md}`}
            >
                <div
                    className={`h-full rounded-full transition-all duration-300 ${tones[tone] || tones.gold}`}
                    style={{ width: `${pct}%` }}
                />
            </div>
        </div>
    );
};

export default ProgressBar;
