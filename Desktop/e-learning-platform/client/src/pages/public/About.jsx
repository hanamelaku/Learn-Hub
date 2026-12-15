import { Link } from "react-router-dom";
import { ArrowRight, Code2, Clock, TrendingUp, Target, Compass } from "lucide-react";
import { PageHeader } from "../../components/ui";

const About = () => {
    const features = [
        {
            icon: Clock,
            title: "Learn at Your Pace",
            description: "Study organized modules and lessons whenever your schedule allows."
        },
        {
            icon: Code2,
            title: "Practice with Real Code",
            description: "Write and run HTML, CSS, and JavaScript directly inside your browser."
        },
        {
            icon: TrendingUp,
            title: "Track Your Progress",
            description: "Complete lessons, exercises, and quizzes to earn verified certificates."
        }
    ];

    return (
        <div className="min-h-[80vh] bg-[#F8FAFC] pb-14">
            <PageHeader
                title="About LearnHub"
                subtitle="A practical learning platform designed to help people build real-world technology skills."
                breadcrumbs={[{ label: "Home", to: "/" }, { label: "About" }]}
            />

            <div className="mx-auto max-w-6xl space-y-10 px-4 sm:px-6 lg:px-8">
                {/* Three Compact Feature Cards */}
                <section className="grid gap-5 md:grid-cols-3">
                    {features.map((item) => {
                        const Icon = item.icon;
                        return (
                            <div
                                key={item.title}
                                className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
                            >
                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0B1F3A] text-[#FACC15]">
                                    <Icon size={19} />
                                </div>
                                <h2 className="mt-4 text-base font-bold text-[#07172D]">
                                    {item.title}
                                </h2>
                                <p className="mt-1.5 text-sm leading-6 text-slate-600">
                                    {item.description}
                                </p>
                            </div>
                        );
                    })}
                </section>

                {/* Mission & Vision */}
                <section className="grid gap-6 md:grid-cols-2">
                    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
                        <div className="flex items-center gap-2.5">
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-[#926B00] ring-1 ring-amber-200">
                                <Target size={18} />
                            </div>
                            <h2 className="font-display text-lg font-extrabold text-[#07172D]">
                                Our Mission
                            </h2>
                        </div>
                        <p className="mt-3 text-sm leading-relaxed text-slate-600">
                            Make practical technology education accessible through structured lessons and hands-on learning.
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
                        <div className="flex items-center gap-2.5">
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0B1F3A] text-[#FACC15]">
                                <Compass size={18} />
                            </div>
                            <h2 className="font-display text-lg font-extrabold text-[#07172D]">
                                Our Vision
                            </h2>
                        </div>
                        <p className="mt-3 text-sm leading-relaxed text-slate-600">
                            Help learners build the skills and confidence to create meaningful technology solutions.
                        </p>
                    </div>
                </section>

                {/* Final Call to Action */}
                <section className="lh-hero-surface flex flex-col items-start justify-between gap-5 rounded-2xl border border-white/10 p-7 text-white shadow-lg sm:flex-row sm:items-center sm:px-9">
                    <div>
                        <h2 className="font-display text-xl font-extrabold text-white sm:text-2xl">
                            Start building your future with LearnHub.
                        </h2>
                        <p className="mt-1 text-sm text-slate-300">
                            Browse interactive courses across web development, programming, databases, AI, and security.
                        </p>
                    </div>
                    <Link
                        to="/courses"
                        className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[#FACC15] px-5 py-3 text-sm font-bold text-[#07172D] transition hover:bg-[#FDE047]"
                    >
                        Explore Courses
                        <ArrowRight size={16} />
                    </Link>
                </section>
            </div>
        </div>
    );
};

export default About;
