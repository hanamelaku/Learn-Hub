import { CheckCircle2, Circle, AlertCircle } from "lucide-react";
import { evaluatePasswordPolicy } from "../../utils/passwordPolicy";

const toneStyles = {
    neutral: { bar: "bg-slate-200", text: "text-slate-500" },
    danger: { bar: "bg-rose-500", text: "text-rose-700" },
    warning: { bar: "bg-amber-500", text: "text-amber-700" },
    info: { bar: "bg-blue-600", text: "text-blue-700" },
    success: { bar: "bg-emerald-600", text: "text-emerald-700" }
};

const PasswordStrengthChecklist = ({
    password = "",
    confirmPassword,
    compact = false
}) => {
    const policy = evaluatePasswordPolicy(password, confirmPassword);
    const tone = toneStyles[policy.strengthTone] || toneStyles.neutral;
    const showMatchRow =
        confirmPassword !== undefined &&
        (password.length > 0 || String(confirmPassword).length > 0);

    return (
        <div
            className={`rounded-lg border border-slate-200 bg-slate-50/90 ${
                compact ? "p-3" : "p-3.5"
            }`}
        >
            {/* Strength Meter Bar */}
            <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-600">Password strength</span>
                <span className={`font-bold ${tone.text}`}>
                    {policy.strengthLabel}
                </span>
            </div>
            <div className="mt-2 grid grid-cols-4 gap-1.5" aria-hidden="true">
                {[1, 2, 3, 4].map((seg) => (
                    <div
                        key={seg}
                        className={`h-1.5 rounded-full transition-colors duration-200 ${
                            seg <= policy.strengthSegments ? tone.bar : "bg-slate-200"
                        }`}
                    />
                ))}
            </div>

            {/* Live Requirements Checklist */}
            <ul className="mt-3 space-y-1.5">
                {policy.checks.map((rule) => (
                    <li
                        key={rule.id}
                        className={`flex items-center gap-2 text-xs transition-colors ${
                            rule.met ? "font-medium text-emerald-700" : "text-slate-600"
                        }`}
                    >
                        {rule.met ? (
                            <CheckCircle2 size={14} className="shrink-0 text-emerald-600" />
                        ) : (
                            <Circle size={14} className="shrink-0 text-slate-300" />
                        )}
                        <span>{rule.label}</span>
                    </li>
                ))}

                {showMatchRow && (
                    <li
                        className={`flex items-center gap-2 border-t border-slate-200/80 pt-1.5 text-xs font-medium ${
                            policy.passwordsMatch
                                ? "text-emerald-700"
                                : String(confirmPassword).length > 0
                                ? "text-rose-600"
                                : "text-slate-500"
                        }`}
                    >
                        {policy.passwordsMatch ? (
                            <>
                                <CheckCircle2 size={14} className="shrink-0 text-emerald-600" />
                                <span>Passwords match</span>
                            </>
                        ) : String(confirmPassword).length > 0 ? (
                            <>
                                <AlertCircle size={14} className="shrink-0 text-rose-600" />
                                <span>Passwords do not match</span>
                            </>
                        ) : (
                            <>
                                <Circle size={14} className="shrink-0 text-slate-300" />
                                <span>Confirm password must match</span>
                            </>
                        )}
                    </li>
                )}
            </ul>
        </div>
    );
};

export default PasswordStrengthChecklist;
