import { useState } from "react";
import { NavLink, Link, Outlet, useNavigate } from "react-router-dom";
import {
    LayoutDashboard,
    BookOpen,
    PlusCircle,
    ClipboardList,
    LogOut,
    Menu,
    X,
    Code2,
    Users,
    UserRound
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { BrandMark } from "../components/ui";
import MobileBottomNav from "../components/navigation/MobileBottomNav";

const bottomNavItems = [
    { label: "Home", to: "/instructor/dashboard", icon: LayoutDashboard, end: true },
    { label: "Courses", to: "/instructor/courses", icon: BookOpen },
    { label: "Quizzes", to: "/instructor/quizzes", icon: ClipboardList },
    { label: "Students", to: "/instructor/students", icon: Users },
    { label: "Profile", to: "/instructor/profile", icon: UserRound }
];

const links = [
    { label: "Dashboard", path: "/instructor/dashboard", icon: LayoutDashboard },
    { label: "My Courses", path: "/instructor/courses", icon: BookOpen },
    { label: "Create Course", path: "/instructor/courses/new", icon: PlusCircle },
    { label: "Quiz Manager", path: "/instructor/quizzes", icon: ClipboardList },
    { label: "Exercise Manager", path: "/instructor/exercises/create", icon: Code2 },
    { label: "Students & Progress", path: "/instructor/students", icon: Users },
    { label: "My Profile", path: "/instructor/profile", icon: UserRound }
];

const InstructorLayout = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [menuOpen, setMenuOpen] = useState(false);

    const handleLogout = () => {
        logout();
        navigate("/");
    };

    const renderSidebar = () => (
        <div className="flex h-full flex-col">
            <div className="flex h-16 items-center border-b border-white/10 px-5">
                <Link to="/">
                    <BrandMark subtitle="Instructor Studio" tone="dark" />
                </Link>
            </div>

            <nav aria-label="Instructor navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
                <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Teaching Workspace
                </p>
                {links.map((item) => {
                    const Icon = item.icon;
                    return (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            end
                            onClick={() => setMenuOpen(false)}
                            className={({ isActive }) =>
                                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                                    isActive
                                        ? "bg-[#FACC15] font-bold text-[#07172D] shadow-xs"
                                        : "font-medium text-slate-300 hover:bg-white/8 hover:text-white"
                                }`
                            }
                        >
                            <Icon size={17} />
                            <span>{item.label}</span>
                        </NavLink>
                    );
                })}
            </nav>

            <div className="border-t border-white/10 p-4">
                <div className="mb-3 flex items-center gap-3 rounded-lg border border-white/10 bg-[#0B1F3A] px-3 py-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FACC15] text-sm font-extrabold text-[#07172D]">
                        {user?.name?.charAt(0)?.toUpperCase() || "I"}
                    </div>
                    <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white">{user?.name || "Instructor"}</p>
                        <p className="truncate text-xs text-slate-400">{user?.email || "Instructor"}</p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition hover:bg-rose-500/10 hover:text-rose-300"
                >
                    <LogOut size={16} />
                    Log Out
                </button>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-slate-50">
            <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between border-b border-white/10 bg-[#07172D] px-4 lg:hidden">
                <Link to="/">
                    <BrandMark compact tone="dark" />
                </Link>
                <button
                    type="button"
                    onClick={() => setMenuOpen(!menuOpen)}
                    className="rounded-lg border border-white/20 p-2 text-white hover:bg-white/10"
                    aria-label="Toggle navigation"
                >
                    {menuOpen ? <X size={20} /> : <Menu size={20} />}
                </button>
            </header>

            {menuOpen && (
                <div onClick={() => setMenuOpen(false)} className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden" />
            )}

            <aside
                className={`fixed inset-y-0 left-0 z-40 w-64 border-r border-white/10 bg-[#07172D] transition-transform duration-200 ${
                    menuOpen ? "translate-x-0" : "-translate-x-full"
                } lg:translate-x-0`}
            >
                {renderSidebar()}
            </aside>

            <div className="min-h-screen pt-14 pb-16 lg:pl-64 lg:pt-0 lg:pb-0">
                <main className="min-h-screen">
                    <Outlet />
                </main>
            </div>

            <MobileBottomNav
                items={bottomNavItems}
                breakpointClass="lg:hidden"
                ariaLabel="Instructor mobile navigation"
            />
        </div>
    );
};

export default InstructorLayout;
