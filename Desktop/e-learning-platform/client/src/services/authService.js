import api from "./api";

// Register a new student
const register = async (userData) => {
    const response = await api.post("/auth/register", userData);
    return response.data;
};

// Login an existing user
const login = async (credentials) => {
    const response = await api.post("/auth/login", credentials);
    return response.data;
};

// Retrieve public Google OAuth Client ID configuration
const getGoogleConfig = async () => {
    const response = await api.get("/auth/google/config");
    return response.data;
};

// Authenticate or register using Google ID token
const googleAuth = async (credential) => {
    const response = await api.post("/auth/google", { credential });
    return response.data;
};

// Securely link an existing local account to Google after verifying current password
const linkGoogleAccount = async (credential, password) => {
    const response = await api.post("/auth/google/link", { credential, password });
    return response.data;
};

const authService = {
    register,
    login,
    getGoogleConfig,
    googleAuth,
    linkGoogleAccount
};

export default authService;
