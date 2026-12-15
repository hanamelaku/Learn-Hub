import { LoaderCircle } from "lucide-react";

const variants = {
    primary: "bg-[#FACC15] text-[#07172D] hover:bg-[#FDE047] border border-transparent font-bold shadow-xs",
    secondary: "bg-[#0B1F3A] text-white hover:bg-[#132E52] border border-transparent font-semibold shadow-xs",
    navy: "bg-[#0B1F3A] text-white hover:bg-[#132E52] border border-transparent font-semibold shadow-xs",
    glass: "bg-white/5 text-white border border-white/25 hover:bg-white/12 font-semibold",
    outline: "bg-white text-slate-800 border border-slate-300 hover:bg-slate-50 hover:border-slate-400 font-semibold",
    ghost: "bg-transparent text-slate-600 border border-transparent hover:bg-slate-100 hover:text-slate-900 font-semibold",
    success: "bg-emerald-600 text-white hover:bg-emerald-700 border border-transparent font-semibold shadow-xs",
    danger: "bg-rose-600 text-white hover:bg-rose-700 border border-transparent font-semibold shadow-xs",
    dangerOutline: "bg-white text-rose-600 border border-rose-200 hover:bg-rose-50 font-semibold"
};

const sizes = {
    sm: "px-3 py-1.5 text-xs gap-1.5 rounded-lg",
    md: "px-4 py-2.5 text-sm gap-2 rounded-lg",
    lg: "px-6 py-3 text-sm gap-2 rounded-lg"
};

const Button = ({
    children,
    variant = "primary",
    size = "md",
    loading = false,
    disabled = false,
    className = "",
    type = "button",
    ...props
}) => {
    return (
        <button
            type={type}
            disabled={disabled || loading}
            className={`inline-flex items-center justify-center transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EAB308] disabled:cursor-not-allowed disabled:opacity-55 ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
            {...props}
        >
            {loading && <LoaderCircle size={16} className="shrink-0 animate-spin" />}
            {children}
        </button>
    );
};

export default Button;
