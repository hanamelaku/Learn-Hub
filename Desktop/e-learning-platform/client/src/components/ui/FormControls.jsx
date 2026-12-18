import { Search, X } from "lucide-react";

const baseInputClass =
    "min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-base text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-[#0B1F3A] focus:ring-3 focus:ring-[#FACC15]/30 disabled:bg-slate-50 disabled:text-slate-500 sm:text-sm";

export const Input = ({ label, id, error, helper, className = "", required, ...props }) => (
    <div className={className}>
        {label && (
            <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-slate-700">
                {label}
                {required && <span className="ml-1 text-rose-600">*</span>}
            </label>
        )}
        <input
            id={id}
            required={required}
            className={`${baseInputClass} ${error ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15" : ""}`}
            {...props}
        />
        {helper && !error && <p className="mt-1.5 text-xs text-slate-500">{helper}</p>}
        {error && <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>}
    </div>
);

export const Textarea = ({ label, id, error, helper, className = "", required, ...props }) => (
    <div className={className}>
        {label && (
            <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-slate-700">
                {label}
                {required && <span className="ml-1 text-rose-600">*</span>}
            </label>
        )}
        <textarea
            id={id}
            required={required}
            className={`${baseInputClass} ${error ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15" : ""}`}
            {...props}
        />
        {helper && !error && <p className="mt-1.5 text-xs text-slate-500">{helper}</p>}
        {error && <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>}
    </div>
);

export const Select = ({ label, id, error, helper, className = "", children, required, ...props }) => (
    <div className={className}>
        {label && (
            <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-slate-700">
                {label}
                {required && <span className="ml-1 text-rose-600">*</span>}
            </label>
        )}
        <select
            id={id}
            required={required}
            className={`${baseInputClass} ${error ? "border-rose-400 focus:border-rose-500" : ""}`}
            {...props}
        >
            {children}
        </select>
        {helper && !error && <p className="mt-1.5 text-xs text-slate-500">{helper}</p>}
        {error && <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>}
    </div>
);

export const SearchInput = ({ value, onChange, placeholder = "Search...", className = "", onClear }) => (
    <div className={`relative ${className}`}>
        <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
            type="text"
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white py-2 pl-10 pr-9 text-base text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-[#0B1F3A] focus:ring-3 focus:ring-[#FACC15]/30 sm:text-sm"
        />
        {value && onClear && (
            <button
                type="button"
                onClick={onClear}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
                <X size={15} />
            </button>
        )}
    </div>
);
