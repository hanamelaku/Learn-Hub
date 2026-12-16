import axios from "axios";

const resolveApiBaseUrl = () => {
    const raw = String(import.meta.env.VITE_API_URL || "")
        .trim()
        .replace(/^['"]|['"]$/g, "")
        .replace(/\/+$/, "");
    if (!raw) {
        return import.meta.env.DEV ? "http://localhost:5000/api" : "/api";
    }
    return raw.endsWith("/api") ? raw : `${raw}/api`;
};

const api = axios.create({
    baseURL: resolveApiBaseUrl(),
    headers: {
        "Content-Type": "application/json"
    }
});

// Automatically attach the JWT token to requests
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("token");

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Handle expired/invalid tokens cleanly
api.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error.response?.status;
        const url = error.config?.url || "";
        if (
            status === 401 &&
            !url.includes("/auth/login") &&
            !url.includes("/profile/change-password")
        ) {
            const hadToken = Boolean(localStorage.getItem("token"));
            if (hadToken) {
                localStorage.removeItem("token");
                localStorage.removeItem("user");
                if (window.location.pathname !== "/login") {
                    window.location.href = "/login";
                }
            }
        }
        return Promise.reject(error);
    }
);

export default api;
