import { useEffect } from "react";
import { Maximize2, Minimize2 } from "lucide-react";

export const WorkspaceToggleButton = ({
    isExpanded = false,
    onToggle,
    tone = "light",
    label,
    className = "",
    showLabel = false
}) => {
    const resolvedLabel =
        label || (isExpanded ? "Minimize panel" : "Expand panel");

    const baseStyle =
        tone === "dark"
            ? "border border-white/20 bg-white/10 text-[#FACC15] hover:bg-white/20"
            : "border border-slate-200 bg-white text-[#0B1F3A] hover:border-[#0B1F3A]/40 hover:bg-amber-50/80";

    return (
        <button
            type="button"
            onClick={onToggle}
            aria-expanded={isExpanded}
            aria-label={resolvedLabel}
            title={resolvedLabel}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition duration-150 focus:outline-none focus:ring-2 focus:ring-[#FACC15]/60 ${baseStyle} ${className}`}
        >
            {isExpanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            {showLabel && <span>{isExpanded ? "Minimize" : "Expand"}</span>}
        </button>
    );
};

export const ExpandablePanel = ({
    isExpanded = false,
    onToggle,
    title,
    subtitle,
    icon: Icon,
    headerActions,
    children,
    className = "",
    bodyClassName = "",
    showExpandLabel = false,
    onEscapeCollapse
}) => {
    useEffect(() => {
        if (!isExpanded || (!onEscapeCollapse && !onToggle)) return;
        const onKeyDown = (event) => {
            if (event.key === "Escape") {
                if (onEscapeCollapse) onEscapeCollapse();
                else onToggle?.();
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [isExpanded, onEscapeCollapse, onToggle]);

    return (
        <section
            className={`rounded-xl border bg-white transition-all duration-200 ${
                isExpanded
                    ? "border-[#0B1F3A]/30 shadow-md ring-1 ring-[#FACC15]/40"
                    : "border-slate-200 shadow-xs"
            } ${className}`}
        >
            {(title || onToggle || headerActions) && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                        {Icon && (
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0B1F3A] text-[#FACC15]">
                                <Icon size={16} />
                            </div>
                        )}
                        <div className="min-w-0">
                            {title && (
                                <h2 className="truncate text-base font-bold text-slate-900">
                                    {title}
                                </h2>
                            )}
                            {subtitle && (
                                <p className="truncate text-xs text-slate-500">{subtitle}</p>
                            )}
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        {headerActions}
                        {onToggle && (
                            <WorkspaceToggleButton
                                isExpanded={isExpanded}
                                onToggle={onToggle}
                                showLabel={showExpandLabel}
                                label={
                                    isExpanded
                                        ? `Minimize ${title || "section"}`
                                        : `Expand ${title || "section"}`
                                }
                            />
                        )}
                    </div>
                </div>
            )}

            <div className={bodyClassName}>{children}</div>
        </section>
    );
};
