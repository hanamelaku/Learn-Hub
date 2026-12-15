import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";

const PageHeader = ({ title, subtitle, eyebrow, breadcrumbs = [], actions }) => (
    <div className="lh-hero-surface mb-5 border-b border-white/10 text-white">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-5 lg:px-8">
            {breadcrumbs.length > 0 && (
                <nav
                    aria-label="Breadcrumb"
                    className="mb-1.5 flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-400"
                >
                    {breadcrumbs.map((crumb, idx) => (
                        <span key={idx} className="inline-flex items-center gap-1.5">
                            {idx > 0 && <ChevronRight size={12} className="text-slate-500" />}
                            {crumb.to ? (
                                <Link to={crumb.to} className="transition hover:text-[#FACC15]">
                                    {crumb.label}
                                </Link>
                            ) : (
                                <span className="text-slate-200">{crumb.label}</span>
                            )}
                        </span>
                    ))}
                </nav>
            )}

            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="min-w-0">
                    {eyebrow && (
                        <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-[#FACC15]">
                            {eyebrow}
                        </p>
                    )}
                    <h1 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                        {title}
                    </h1>
                    {subtitle && (
                        <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-300 sm:text-sm">
                            {subtitle}
                        </p>
                    )}
                </div>
                {actions && (
                    <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>
                )}
            </div>
        </div>
    </div>
);

export default PageHeader;
