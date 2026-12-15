import { Link } from "react-router-dom";
import { BookOpen, Code2, Award } from "lucide-react";
import { BrandMark } from "../ui";

const Footer = () => {
    const year = 2026;
    return (
        <footer className="border-t border-white/10 bg-[#061326] text-slate-300">
            <div className="mx-auto grid max-w-7xl gap-10 px-6 py-12 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                    <Link to="/">
                        <BrandMark subtitle="Learn Anytime, Anywhere" tone="dark" />
                    </Link>
                    <p className="mt-4 text-sm leading-6 text-slate-400">
                        An interactive programming learning platform where students study structured lessons, practice live code in the browser, pass quizzes, and earn downloadable PDF certificates.
                    </p>
                </div>

                <div>
                    <h3 className="mb-4 text-xs font-bold uppercase tracking-wider text-[#FACC15]">
                        Course Discovery
                    </h3>
                    <ul className="space-y-2.5 text-sm">
                        <li>
                            <Link to="/courses" className="inline-flex items-center gap-2 transition hover:text-[#FACC15]">
                                <BookOpen size={14} /> Explore All Courses
                            </Link>
                        </li>
                        <li>
                            <Link to="/playground" className="inline-flex items-center gap-2 transition hover:text-[#FACC15]">
                                <Code2 size={14} /> Interactive Code Playground
                            </Link>
                        </li>
                        <li>
                            <Link to="/verify-certificate" className="inline-flex items-center gap-2 transition hover:text-[#FACC15]">
                                <Award size={14} /> Verify a Certificate
                            </Link>
                        </li>
                    </ul>
                </div>

                <div>
                    <h3 className="mb-4 text-xs font-bold uppercase tracking-wider text-[#FACC15]">
                        About LearnHub
                    </h3>
                    <ul className="space-y-2.5 text-sm">
                        <li>
                            <Link to="/categories" className="transition hover:text-[#FACC15]">
                                Learning Categories
                            </Link>
                        </li>
                        <li>
                            <Link to="/about" className="transition hover:text-[#FACC15]">
                                About LearnHub
                            </Link>
                        </li>
                        <li>
                            <a href="/#process" className="transition hover:text-[#FACC15]">
                                How It Works
                            </a>
                        </li>
                    </ul>
                </div>

                <div>
                    <h3 className="mb-4 text-xs font-bold uppercase tracking-wider text-[#FACC15]">
                        Account
                    </h3>
                    <ul className="space-y-2.5 text-sm">
                        <li>
                            <Link to="/login" className="transition hover:text-[#FACC15]">
                                Log In
                            </Link>
                        </li>
                        <li>
                            <Link to="/register" className="transition hover:text-[#FACC15]">
                                Sign Up
                            </Link>
                        </li>
                        <li>
                            <Link to="/forgot-password" className="transition hover:text-[#FACC15]">
                                Forgot Password
                            </Link>
                        </li>
                    </ul>
                </div>
            </div>

            <div className="border-t border-white/10 px-6 py-5">
                <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 text-xs text-slate-400 sm:flex-row">
                    <p>© {year} LearnHub Interactive E-Learning Platform. All rights reserved.</p>
                    <p className="text-slate-300">Learn. Practice. Assess. Certify.</p>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
