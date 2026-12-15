import { createContext, useCallback, useContext, useState } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

const ToastContext = createContext(null);

export const ToastProvider = ({ children }) => {
    const [toasts, setToasts] = useState([]);

    const removeToast = useCallback((id) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    const addToast = useCallback((message, type = "info", duration = 4000) => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        setToasts((prev) => [...prev, { id, message, type }]);
        if (duration > 0) {
            setTimeout(() => removeToast(id), duration);
        }
    }, [removeToast]);

    const toast = {
        success: (msg) => addToast(msg, "success"),
        error: (msg) => addToast(msg, "error"),
        info: (msg) => addToast(msg, "info")
    };

    const styles = {
        success: "border-emerald-200 bg-white text-slate-900",
        error: "border-rose-200 bg-white text-slate-900",
        info: "border-blue-200 bg-white text-slate-900"
    };

    const icons = {
        success: <CheckCircle2 size={18} className="shrink-0 text-emerald-600" />,
        error: <AlertCircle size={18} className="shrink-0 text-rose-600" />,
        info: <Info size={18} className="shrink-0 text-blue-600" />
    };

    return (
        <ToastContext.Provider value={toast}>
            {children}
            <div
                aria-live="polite"
                className="pointer-events-none fixed bottom-5 right-5 z-[100] flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
            >
                {toasts.map((t) => (
                    <div
                        key={t.id}
                        className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-lg ${styles[t.type] || styles.info}`}
                    >
                        <div className="mt-0.5">{icons[t.type] || icons.info}</div>
                        <p className="flex-1 text-sm font-medium text-slate-800">{t.message}</p>
                        <button
                            type="button"
                            onClick={() => removeToast(t.id)}
                            aria-label="Dismiss notification"
                            className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        >
                            <X size={15} />
                        </button>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
};

export const useToast = () => {
    const ctx = useContext(ToastContext);
    if (!ctx) {
        return { success: () => {}, error: () => {}, info: () => {} };
    }
    return ctx;
};
