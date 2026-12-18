import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
    Menu,
    X,
    LogOut,
    LayoutDashboard,
    BookOpen,
    ChevronRight
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { BrandMark } from "../ui";

const Navbar = () => {
    const { user, isAuthenticated, logout } = useAuth();
    const [menuOpen, setMenuOpen] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();

    const dashboardPath = {
        student: "/student/dashboard",
        instructor: "/instructor/dashboard",
        admin: "/admin/dashboard"
    };

    const handleLogout = () => {
        logout();
        setMenuOpen(false);
        navigate("/");
    };

    const closeMenu = () => setMenuOpen(false);
    const isActive = (path) => location.pathname === path;

    const navLinkClass = (path) =>
        `relative inline-flex items-center gap-1.5 py-2 text-sm font-medium transition ${
            isActive(path)
                ? "text-[#FACC15] font-semibold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:rounded-full after:bg-[#FACC15]"
                : "text-slate-200 hover:text-white"
        }`;

    return (
        <header className="sticky top-0 z-40 border-b border-white/10 bg-[#07172D]/95 backdrop-blur-md">
            <nav
                aria-label="Primary navigation"
                className="mx-auto flex h-14 max-w-7xl items-center justify-between px-3.5 sm:px-6 md:h-17 lg:px-8"
            >
                <Link to="/" onClick={closeMenu} className="shrink-0">
                    <BrandMark subtitle="Learn Anytime, Anywhere" tone="dark" />
                </Link>

                {/* Desktop center navigation links */}
                <div className="hidden items-center gap-7 md:flex">
                    <Link to="/" className={navLinkClass("/")}>
                        Home
                    </Link>
                    <Link to="/courses" className={navLinkClass("/courses")}>
                        Explore Courses
                    </Link>
                    <Link to="/categories" className={navLinkClass("/categories")}>
                        Categories
                    </Link>
                    <Link to="/about" className={navLinkClass("/about")}>
                        About
                    </Link>
                </div>

                {/* Desktop right actions */}
                <div className="hidden items-center gap-3 md:flex">
                    {isAuthenticated ? (
                        <>
                            {user?.role === "student" && (
                                <Link
                                    to="/student/my-courses"
                                    className="rounded-lg border border-white/20 bg-white/5 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-white/12"
                                >
                                    My Courses
                                </Link>
                            )}
                            <Link
                                to={dashboardPath[user?.role] || "/"}
                                className="inline-flex items-center gap-2 rounded-lg bg-[#FACC15] px-4 py-2 text-sm font-bold text-[#07172D] transition hover:bg-[#FDE047]"
                            >
                                <LayoutDashboard size={15} />
                                Dashboard
                            </Link>

                            <div className="flex items-center gap-2.5 border-l border-white/15 pl-3">
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#132C4E] text-xs font-bold text-[#FACC15] ring-1 ring-[#FACC15]/35">
                                    {user?.name?.charAt(0)?.toUpperCase() || "U"}
                                </div>
                                <div className="max-w-28 leading-tight">
                                    <p className="truncate text-xs font-semibold text-white">{user?.name}</p>
                                    <p className="text-[11px] capitalize text-slate-400">{user?.role}</p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={handleLogout}
                                aria-label="Log out"
                                className="rounded-lg border border-white/15 p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
                            >
                                <LogOut size={15} />
                            </button>
                        </>
                    ) : (
                        <>
                            <Link
                                to="/login"
                                className="rounded-lg border border-white/25 bg-white/5 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/12"
                            >
                                Log In
                            </Link>
                            <Link
                                to="/register"
                                className="inline-flex items-center gap-1 rounded-lg bg-[#FACC15] px-4 py-2 text-sm font-bold text-[#07172D] transition hover:bg-[#FDE047]"
                            >
                                Sign Up
                            </Link>
                        </>
                    )}
                </div>

                {/* Mobile toggle */}
                <button
                    type="button"
                    onClick={() => setMenuOpen(!menuOpen)}
                    className="rounded-lg border border-white/20 p-2 text-white hover:bg-white/10 md:hidden"
                    aria-label="Toggle navigation"
                    aria-expanded={menuOpen}
                >
                    {menuOpen ? <X size={20} /> : <Menu size={20} />}
                </button>
            </nav>

            {/* Mobile drawer */}
            {menuOpen && (
                <div className="max-h-[calc(100vh-3.5rem)] overflow-y-auto border-t border-white/10 bg-[#07172D] px-4 py-3.5 shadow-xl md:hidden">
                    <div className="flex flex-col gap-1">
                        <Link
                            to="/"
                            onClick={closeMenu}
                            className={`rounded-lg px-3 py-2.5 text-sm font-medium ${
                                isActive("/") ? "bg-[#112A4A] text-[#FACC15]" : "text-slate-200 hover:bg-white/5"
                            }`}
                        >
                            Home
                        </Link>
                        <Link
                            to="/courses"
                            onClick={closeMenu}
                            className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium ${
                                isActive("/courses") ? "bg-[#112A4A] text-[#FACC15]" : "text-slate-200 hover:bg-white/5"
                            }`}
                        >
                            <BookOpen size={16} /> Explore Courses
                        </Link>
                        <Link
                            to="/categories"
                            onClick={closeMenu}
                            className={`rounded-lg px-3 py-2.5 text-sm font-medium ${
                                isActive("/categories") ? "bg-[#112A4A] text-[#FACC15]" : "text-slate-200 hover:bg-white/5"
                            }`}
                        >
                            Categories
                        </Link>
                        <Link
                            to="/about"
                            onClick={closeMenu}
                            className={`rounded-lg px-3 py-2.5 text-sm font-medium ${
                                isActive("/about") ? "bg-[#112A4A] text-[#FACC15]" : "text-slate-200 hover:bg-white/5"
                            }`}
                        >
                            About
                        </Link>

                        <div className="my-2 border-t border-white/10" />

                        {isAuthenticated ? (
                            <>
                                {user?.role === "student" && (
                                    <Link
                                        to="/student/my-courses"
                                        onClick={closeMenu}
                                        className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/5"
                                    >
                                        My Courses
                                    </Link>
                                )}
                                <Link
                                    to={dashboardPath[user?.role] || "/"}
                                    onClick={closeMenu}
                                    className="flex items-center justify-center gap-2 rounded-lg bg-[#FACC15] px-3 py-2.5 text-sm font-bold text-[#07172D]"
                                >
                                    <LayoutDashboard size={16} /> Go to Dashboard
                                    <ChevronRight size={15} />
                                </Link>
                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-rose-300 hover:bg-rose-500/10"
                                >
                                    <LogOut size={16} /> Log Out
                                </button>
                            </>
                        ) : (
                            <div className="grid grid-cols-2 gap-2 pt-1">
                                <Link
                                    to="/login"
                                    onClick={closeMenu}
                                    className="rounded-lg border border-white/25 py-2.5 text-center text-sm font-semibold text-white"
                                >
                                    Log In
                                </Link>
                                <Link
                                    to="/register"
                                    onClick={closeMenu}
                                    className="rounded-lg bg-[#FACC15] py-2.5 text-center text-sm font-bold text-[#07172D]"
                                >
                                    Sign Up
                                </Link>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </header>
    );
};

export default Navbar;
