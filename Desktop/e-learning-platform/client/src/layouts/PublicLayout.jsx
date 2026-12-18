import { Outlet } from "react-router-dom";
import { Home, BookOpen, LayoutGrid, LayoutDashboard, LogIn } from "lucide-react";
import Navbar from "../components/navigation/Navbar";
import Footer from "../components/navigation/Footer";
import MobileBottomNav from "../components/navigation/MobileBottomNav";
import { useAuth } from "../context/AuthContext";

const dashboardPath = {
    student: "/student/dashboard",
    instructor: "/instructor/dashboard",
    admin: "/admin/dashboard"
};

const PublicLayout = () => {
    const { isAuthenticated, user } = useAuth();

    const mobileItems = [
        { label: "Home", to: "/", icon: Home, end: true },
        { label: "Courses", to: "/courses", icon: BookOpen },
        { label: "Categories", to: "/categories", icon: LayoutGrid },
        isAuthenticated
            ? {
                  label: "Dashboard",
                  to: dashboardPath[user?.role] || "/student/dashboard",
                  icon: LayoutDashboard
              }
            : { label: "Log In", to: "/login", icon: LogIn }
    ];

    return (
        <div className="min-h-screen pb-16 md:pb-0">
            <Navbar />

            <main className="min-h-[70vh]">
                <Outlet />
            </main>

            <Footer />
            <MobileBottomNav
                items={mobileItems}
                breakpointClass="md:hidden"
                ariaLabel="Public mobile navigation"
            />
        </div>
    );
};

export default PublicLayout;