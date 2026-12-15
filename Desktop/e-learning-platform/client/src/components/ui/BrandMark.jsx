const BrandMark = ({
    subtitle = "Learn Anytime, Anywhere",
    tone = "dark",
    compact = false
}) => {
    const isLightBg = tone === "light";

    return (
        <div className="inline-flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0D2340] ring-1 ring-white/15">
                <svg
                    viewBox="0 0 36 36"
                    fill="none"
                    className="h-6 w-6"
                    aria-hidden="true"
                >
                    {/* Gold graduation cap */}
                    <path
                        d="M18 4L5.5 9.6L18 15.2L30.5 9.6L18 4Z"
                        fill="#FACC15"
                    />
                    <path
                        d="M11 12.6V17.4C11 19.2 14.1 20.6 18 20.6C21.9 20.6 25 19.2 25 17.4V12.6L18 15.8L11 12.6Z"
                        fill="#EAB308"
                    />
                    <path
                        d="M28.5 10.6V16.6"
                        stroke="#FACC15"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                    />
                    {/* Open white book base */}
                    <path
                        d="M7 22.8C10.4 21.8 14.4 22.4 18 24.4C21.6 22.4 25.6 21.8 29 22.8V30.4C25.6 29.4 21.6 30 18 32C14.4 30 10.4 29.4 7 30.4V22.8Z"
                        stroke="#FFFFFF"
                        strokeWidth="1.8"
                        strokeLinejoin="round"
                    />
                    <path
                        d="M18 24.4V31.8"
                        stroke="#FFFFFF"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                    />
                </svg>
            </div>

            <div className="leading-tight">
                <span
                    className={`block font-display text-lg font-extrabold tracking-tight ${
                        isLightBg ? "text-[#07172D]" : "text-white"
                    }`}
                >
                    Learn<span className="text-[#FACC15]">Hub</span>
                </span>
                {!compact && subtitle && (
                    <span
                        className={`block text-[10px] font-medium tracking-wide ${
                            isLightBg ? "text-slate-500" : "text-slate-300/80"
                        }`}
                    >
                        {subtitle}
                    </span>
                )}
            </div>
        </div>
    );
};

export default BrandMark;
