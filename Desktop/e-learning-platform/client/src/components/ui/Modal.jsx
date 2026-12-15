import { useEffect } from "react";
import { X, AlertTriangle } from "lucide-react";
import Button from "./Button";

export const Modal = ({ open, onClose, title, subtitle, children, maxWidth = "max-w-lg" }) => {
    useEffect(() => {
        if (!open) return;
        const onKey = (e) => {
            if (e.key === "Escape") onClose?.();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open, onClose]);

    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
            role="dialog"
            aria-modal="true"
        >
            <div className={`w-full ${maxWidth} overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl`}>
                <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
                    <div>
                        <h3 className="text-lg font-bold text-slate-900">{title}</h3>
                        {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close modal"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                        <X size={18} />
                    </button>
                </div>
                <div className="max-h-[80vh] overflow-y-auto p-5">{children}</div>
            </div>
        </div>
    );
};

export const ConfirmDialog = ({
    open,
    onClose,
    onConfirm,
    title = "Confirm action",
    message,
    confirmLabel = "Confirm",
    variant = "danger",
    loading = false
}) => (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
        <div className="flex items-start gap-3">
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                variant === "danger" ? "bg-rose-50 text-rose-600" : "bg-[#0B1F3A] text-[#FACC15]"
            }`}>
                <AlertTriangle size={20} />
            </div>
            <p className="text-sm leading-6 text-slate-600">{message}</p>
        </div>
        <div className="mt-6 flex justify-end gap-2.5">
            <Button variant="outline" onClick={onClose} disabled={loading}>
                Cancel
            </Button>
            <Button variant={variant} onClick={onConfirm} loading={loading}>
                {confirmLabel}
            </Button>
        </div>
    </Modal>
);
