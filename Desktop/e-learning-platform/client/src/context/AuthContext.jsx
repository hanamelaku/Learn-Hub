import { createContext, useContext, useState } from "react";
import authService from "../services/authService";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(() => {
        try {
            const savedUser = localStorage.getItem("user");
            return savedUser ? JSON.parse(savedUser) : null;
        } catch {
            return null;
        }
    });

    const [token, setToken] = useState(() => {
        return localStorage.getItem("token") || null;
    });

    const persistSession = (data) => {
        setUser(data.user);
        setToken(data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        localStorage.setItem("token", data.token);
        return data;
    };

    // Register a student
    const register = async (userData) => {
        return await authService.register(userData);
    };

    // Login a user with email & password
    const login = async (credentials) => {
        const data = await authService.login(credentials);
        return persistSession(data);
    };

    // Register or sign in with verified Google ID token
    const googleLogin = async (credential) => {
        const data = await authService.googleAuth(credential);
        return persistSession(data);
    };

    // Securely link existing password-based account to Google and start session
    const linkGoogleAccount = async (credential, password) => {
        const data = await authService.linkGoogleAccount(credential, password);
        return persistSession(data);
    };

    // Sync updated profile user fields
    const updateUser = (partialUser) => {
        setUser((prev) => {
            if (!prev) return prev;
            const next = { ...prev, ...partialUser };
            localStorage.setItem("user", JSON.stringify(next));
            return next;
        });
    };

    // Logout a user
    const logout = () => {
        setUser(null);
        setToken(null);

        localStorage.removeItem("user");
        localStorage.removeItem("token");
    };

    const value = {
        user,
        token,
        isAuthenticated: Boolean(token),
        register,
        login,
        googleLogin,
        linkGoogleAccount,
        updateUser,
        logout
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

// Custom hook for accessing authentication
export const useAuth = () => {
    return useContext(AuthContext);
};
