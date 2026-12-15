
import api from "./api";

const requestPasswordReset = async (email) => {
    const response = await api.post("/password-reset/request", {
        email
    });

    return response.data;
};

const verifyPasswordResetOtp = async (email, otp) => {
    const response = await api.post("/password-reset/verify-otp", {
        email,
        otp
    });

    return response.data;
};

const resetPassword = async (resetToken, newPassword, confirmPassword) => {
    const response = await api.post("/password-reset/reset", {
        resetToken,
        newPassword,
        confirmPassword
    });

    return response.data;
};

export default {
    requestPasswordReset,
    verifyPasswordResetOtp,
    resetPassword
};
