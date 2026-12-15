import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

const PasswordField = ({
    id,
    label,
    name,
    value,
    onChange,
    placeholder = "",
    required = false,
    helper = "",
    error = "",
    autoComplete,
    className = ""
}) => {
    const [visible, setVisible] = useState(false);

    return (
        <div className={className}>
            {label && (
                <label
                    htmlFor={id}
                    className="mb-1.5 block text-sm font-semibold text-slate-700"
                >
                    {label} {required && <span className="text-rose-600">*</span>}
                </label>
            )}
            <div className="relative">
                <input
                    id={id}
                    name={name}
                    type={visible ? "text" : "password"}
                    value={value}
                    onChange={onChange}
                    placeholder={placeholder}
                    required={required}
                    autoComplete={autoComplete}
                    className={`w-full rounded-lg border bg-white py-2.5 pl-3.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition ${
                        error
                            ? "border-rose-400 focus:border-rose-500 focus:ring-3 focus:ring-rose-200"
                            : "border-slate-300 focus:border-[#0B1F3A] focus:ring-3 focus:ring-[#FACC15]/30"
                    }`}
                />
                <button
                    type="button"
                    onClick={() => setVisible((prev) => !prev)}
                    aria-label={visible ? `Hide ${label || "password"}` : `Show ${label || "password"}`}
                    title={visible ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                    {visible ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
            </div>
            {error && <p className="mt-1 text-xs font-medium text-rose-600">{error}</p>}
            {helper && !error && <p className="mt-1 text-xs text-slate-500">{helper}</p>}
        </div>
    );
};

export default PasswordField;
