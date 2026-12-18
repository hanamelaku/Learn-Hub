import { Link, useLocation } from "react-router-dom";

const MobileBottomNav = ({
    items = [],
    breakpointClass = "lg:hidden",
    ariaLabel = "Mobile navigation"
}) => {
    const location = useLocation();

    if (!items.length) return null;

    return (
        <nav
            aria-label={ariaLabel}
            className={`fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/90 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md shadow-[0_-4px_18px_rgba(7,23,45,0.06)] ${breakpointClass}`}
        >
            <div
                className="mx-auto grid max-w-lg"
                style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
            >
                {items.map((item) => {
                    const Icon = item.icon;
                    const active = item.end
                        ? location.pathname === item.to
                        : location.pathname === item.to ||
                          location.pathname.startsWith(`${item.to}/`);

                    return (
                        <Link
                            key={item.to}
                            to={item.to}
                            aria-current={active ? "page" : undefined}
                            className={`relative flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] transition ${
                                active
                                    ? "font-bold text-blue-700"
                                    : "font-medium text-slate-500 hover:text-slate-900"
                            }`}
                        >
                            {active && (
                                <span
                                    aria-hidden="true"
                                    className="absolute top-0 h-0.5 w-8 rounded-full bg-gradient-to-r from-blue-600 to-violet-600"
                                />
                            )}
                            <span
                                className={`flex h-7 w-10 items-center justify-center rounded-full transition ${
                                    active ? "bg-blue-50 text-blue-700" : ""
                                }`}
                            >
                                <Icon size={18} strokeWidth={active ? 2.3 : 1.9} />
                            </span>
                            <span className="max-w-full truncate leading-tight">{item.label}</span>
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
};

export default MobileBottomNav;
