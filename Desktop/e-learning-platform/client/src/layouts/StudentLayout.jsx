import { useState } from "react";
import { Outlet, NavLink, Link, useLocation, useNavigate } from "react-router-dom";
import {
    LayoutDashboard,
    BookOpen,
    Award,
    UserRound,
    LogOut,
    Menu,
    X,
    ClipboardList,
    Code2,
    Compass
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { BrandMark } from "../components/ui";
import MobileBottomNav from "../components/navigation/MobileBottomNav";

const bottomNavItems = [
    { label: "Home", to: "/student/dashboard", icon: LayoutDashboard, end: true },
    { label: "Courses", to: "/student/my-courses", icon: BookOpen },
    { label: "Quizzes", to: "/student/assessments", icon: ClipboardList },
    { label: "Certs", to: "/student/certificates", icon: Award },
    { label: "Profile", to: "/student/profile", icon: UserRound }
];

const navigationItems = [
    { name: "Dashboard", path: "/student/dashboard", icon: LayoutDashboard },
    { name: "My Courses", path: "/student/my-courses", icon: BookOpen },
    { name: "Quizzes & Submissions", path: "/student/assessments", icon: ClipboardList },
    { name: "Certificates", path: "/student/certificates", icon: Award },
    { name: "Code Playground", path: "/playground", icon: Code2 },
    { name: "My Profile", path: "/student/profile", icon: UserRound }
];

const StudentLayout = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const isFocusWorkspace =
        location.pathname.includes("/learn") ||
        location.pathname.includes("/exercises") ||
        location.pathname.startsWith("/student/quizzes/");

    const handleLogout = () => {
        logout();
        navigate("/login");
    };

    const renderSidebar = () => (
        <div className="flex h-full flex-col">
            <div className="flex h-16 items-center border-b border-white/10 px-5">
                <Link to="/">
                    <BrandMark subtitle="Student Portal" tone="dark" />
                </Link>
            </div>

            <nav aria-label="Student navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
                <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Learning
                </p>
                {navigationItems.map((item) => {
                    const Icon = item.icon;
                    return (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            onClick={() => setSidebarOpen(false)}
                            className={({ isActive }) =>
                                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                                    isActive
                                        ? "bg-[#FACC15] font-bold text-[#07172D] shadow-xs"
                                        : "font-medium text-slate-300 hover:bg-white/8 hover:text-white"
                                }`
                            }
                        >
                            <Icon size={17} />
                            <span>{item.name}</span>
                        </NavLink>
                    );
                })}

                <div className="my-4 border-t border-white/10 pt-4">
                    <Link
                        to="/courses"
                        onClick={() => setSidebarOpen(false)}
                        className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-white/8 hover:text-[#FACC15]"
                    >
                        <Compass size={17} />
                        <span>Browse Course Catalog</span>
                    </Link>
                </div>
            </nav>

            <div className="border-t border-white/10 p-4">
                <div className="mb-3 flex items-center gap-3 rounded-lg border border-white/10 bg-[#0B1F3A] px-3 py-2.5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FACC15] text-sm font-extrabold text-[#07172D]">
                        {user?.name?.charAt(0)?.toUpperCase() || "S"}
                    </div>
                    <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white">{user?.name || "Student"}</p>
                        <p className="truncate text-xs text-slate-400">{user?.email || "Student"}</p>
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
            {/* Mobile Header */}
            <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between border-b border-white/10 bg-[#07172D] px-4 lg:hidden">
                <Link to="/">
                    <BrandMark compact tone="dark" />
                </Link>
                <button
                    type="button"
                    onClick={() => setSidebarOpen(!sidebarOpen)}
                    className="rounded-lg border border-white/20 p-2 text-white hover:bg-white/10"
                    aria-label="Toggle navigation"
                >
                    {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
                </button>
            </header>

            {sidebarOpen && (
                <div
                    onClick={() => setSidebarOpen(false)}
                    className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden"
                />
            )}

            <aside
                className={`fixed inset-y-0 left-0 z-40 w-64 border-r border-white/10 bg-[#07172D] transition-transform duration-200 ${
                    sidebarOpen ? "translate-x-0" : "-translate-x-full"
                } lg:translate-x-0`}
            >
                {renderSidebar()}
            </aside>

            <div className={`min-h-screen pt-14 lg:pl-64 lg:pt-0 ${isFocusWorkspace ? "" : "pb-16 lg:pb-0"}`}>
                <main className="min-h-screen">
                    <Outlet />
                </main>
            </div>

            {!isFocusWorkspace && (
                <MobileBottomNav
                    items={bottomNavItems}
                    breakpointClass="lg:hidden"
                    ariaLabel="Student mobile navigation"
                />
            )}
        </div>
    );
};

export default StudentLayout;
