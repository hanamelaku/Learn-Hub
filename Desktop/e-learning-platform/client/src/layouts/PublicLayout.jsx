import { Outlet } from "react-router-dom";
import Navbar from "../components/navigation/Navbar";
import Footer from "../components/navigation/Footer";

const PublicLayout = () => {
    return (
        <div className="min-h-screen">
            <Navbar />

            <main className="min-h-[70vh]">
                <Outlet />
            </main>

            <Footer />
        </div>
    );
};

export default PublicLayout;