import { useEffect, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import authService from "../../services/authService";

const PLACEHOLDER_CLIENT_ID = "your_google_oauth_web_client_id.apps.googleusercontent.com";

const normalizeClientId = (raw) => {
    const cleaned = String(raw || "").trim().replace(/^['"]|['"]$/g, "");
    if (!cleaned || cleaned === PLACEHOLDER_CLIENT_ID) {
        return "";
    }
    return cleaned;
};

const GoogleLogo = () => (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
        <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
        />
        <path
            fill="#34A853"
            d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.09.73-2.48 1.16-4.22 1.16-3.24 0-5.99-2.19-6.97-5.14H1.02v3.14C3.03 21.14 7.19 24 12 24Z"
        />
        <path
            fill="#FBBC05"
            d="M5.03 14.01c-.25-.73-.39-1.51-.39-2.31s.14-1.58.39-2.31V6.25H1.02A11.98 11.98 0 0 0 0 11.7c0 1.94.46 3.77 1.02 5.45l4.01-3.14Z"
        />
        <path
            fill="#EA4335"
            d="M12 4.75c1.79 0 3.4.62 4.67 1.83l3.5-3.5C18.07 1.19 15.3 0 12 0 7.19 0 3.03 2.86 1.02 6.85l4.01 3.14c.98-2.95 3.73-5.24 6.97-5.24Z"
        />
    </svg>
);

let gsiLoadPromise = null;

const loadGoogleGsiScript = () => {
    if (typeof window !== "undefined" && window.google?.accounts?.id) {
        return Promise.resolve(window.google);
    }
    if (gsiLoadPromise) return gsiLoadPromise;

    gsiLoadPromise = new Promise((resolve, reject) => {
        const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
        if (existing) {
            if (window.google?.accounts?.id) {
                resolve(window.google);
                return;
            }
            existing.addEventListener("load", () => resolve(window.google));
            existing.addEventListener("error", () => {
                gsiLoadPromise = null;
                reject(new Error("Could not load Google Sign-In script."));
            });
            return;
        }
        const script = document.createElement("script");
        script.src = "https://accounts.google.com/gsi/client";
        script.async = true;
        script.defer = true;
        script.onload = () => resolve(window.google);
        script.onerror = () => {
            gsiLoadPromise = null;
            reject(new Error("Could not load Google Sign-In script."));
        };
        document.head.appendChild(script);
    });

    return gsiLoadPromise;
};

const GoogleAuthButton = ({
    mode = "signin",
    onCredential,
    onError,
    disabled = false
}) => {
    const buttonHostRef = useRef(null);
    const onCredentialRef = useRef(onCredential);
    const onErrorRef = useRef(onError);

    useEffect(() => {
        onCredentialRef.current = onCredential;
        onErrorRef.current = onError;
    }, [onCredential, onError]);

    const [clientId, setClientId] = useState(() =>
        normalizeClientId(import.meta.env.VITE_GOOGLE_CLIENT_ID)
    );
    const [gsiReady, setGsiReady] = useState(false);
    const [checkingConfig, setCheckingConfig] = useState(!clientId);
    const [configNotice, setConfigNotice] = useState("");

    const label = mode === "signup" ? "Sign up with Google" : "Continue with Google";

    useEffect(() => {
        let mounted = true;

        const resolveClientId = async () => {
            if (clientId) {
                setCheckingConfig(false);
                return;
            }
            try {
                const res = await authService.getGoogleConfig();
                const remoteId = normalizeClientId(res?.clientId);
                if (mounted && res?.configured && remoteId) {
                    setClientId(remoteId);
                    setConfigNotice("");
                }
            } catch {
                // Keep clientId empty if backend cannot provide one
            } finally {
                if (mounted) setCheckingConfig(false);
            }
        };

        resolveClientId();
        return () => {
            mounted = false;
        };
    }, [clientId]);

    useEffect(() => {
        let active = true;
        if (!clientId || !buttonHostRef.current) return;

        loadGoogleGsiScript()
            .then(() => {
                if (!active || !window.google?.accounts?.id || !buttonHostRef.current) return;

                window.google.accounts.id.initialize({
                    client_id: clientId,
                    callback: (response) => {
                        if (response?.credential) {
                            onCredentialRef.current?.(response.credential);
                        } else {
                            onErrorRef.current?.("Google did not return a valid credential.");
                        }
                    }
                });

                const hostWidth = buttonHostRef.current.offsetWidth || 340;
                const clampedWidth = Math.min(400, Math.max(220, hostWidth));

                buttonHostRef.current.innerHTML = "";
                window.google.accounts.id.renderButton(buttonHostRef.current, {
                    type: "standard",
                    theme: "outline",
                    size: "large",
                    shape: "rectangular",
                    text: mode === "signup" ? "signup_with" : "continue_with",
                    width: clampedWidth,
                    logo_alignment: "center"
                });
                setGsiReady(true);
                setConfigNotice("");
            })
            .catch(() => {
                if (active) {
                    setGsiReady(false);
                    setConfigNotice("Unable to load Google Identity Services. Check your internet connection.");
                }
            });

        return () => {
            active = false;
        };
    }, [clientId, mode]);

    const handleFallbackClick = () => {
        if (clientId) {
            if (window.google?.accounts?.id) {
                window.google.accounts.id.prompt();
            } else {
                setConfigNotice("Google Sign-In is still initializing or blocked in this browser.");
            }
            return;
        }

        const message =
            "Google Sign-In requires a Google OAuth 2.0 Web Client ID configured in GOOGLE_CLIENT_ID (server/.env) and VITE_GOOGLE_CLIENT_ID (client/.env).";
        setConfigNotice(message);
        onErrorRef.current?.(message);
    };

    return (
        <div className="space-y-2">
            {clientId && (
                <div
                    ref={buttonHostRef}
                    className={`flex min-h-[44px] w-full justify-center overflow-hidden rounded-lg ${
                        disabled ? "pointer-events-none opacity-60" : ""
                    }`}
                />
            )}

            {(!clientId || !gsiReady) && (
                <button
                    type="button"
                    disabled={disabled || checkingConfig}
                    onClick={handleFallbackClick}
                    className="flex w-full items-center justify-center gap-3 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-xs transition hover:border-[#0B1F3A] hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {checkingConfig ? (
                        <LoaderCircle size={17} className="animate-spin text-slate-500" />
                    ) : (
                        <GoogleLogo />
                    )}
                    <span>{label}</span>
                </button>
            )}

            {configNotice && (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
                    {configNotice}
                </p>
            )}
        </div>
    );
};

export default GoogleAuthButton;
