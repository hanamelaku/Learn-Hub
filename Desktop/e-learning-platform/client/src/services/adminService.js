import api from "./api";

const getPlatformStats = async () => {
    const response = await api.get("/admin/stats");
    return response.data;
};

const getUsers = async (filters = {}) => {
    const response = await api.get("/admin/users", {
        params: {
            q: filters.q || undefined,
            role: filters.role || undefined
        }
    });
    return response.data;
};

const createUser = async (userData) => {
    const response = await api.post("/admin/users", userData);
    return response.data;
};

const updateUserRole = async (userId, role) => {
    const response = await api.patch(`/admin/users/${userId}/role`, { role });
    return response.data;
};

const deleteUser = async (userId) => {
    const response = await api.delete(`/admin/users/${userId}`);
    return response.data;
};

const getAllCourses = async (filters = {}) => {
    const response = await api.get("/admin/courses", {
        params: {
            q: filters.q || undefined,
            status: filters.status || undefined
        }
    });
    return response.data;
};

const toggleCoursePublication = async (courseId, isPublished) => {
    const response = await api.patch(`/courses/${courseId}/publish`, { isPublished });
    return response.data;
};

const deleteCourse = async (courseId) => {
    const response = await api.delete(`/courses/${courseId}`);
    return response.data;
};

const getAllCertificates = async () => {
    const response = await api.get("/admin/certificates");
    return response.data;
};

const updateCertificateStatus = async (certId, status) => {
    const response = await api.patch(`/admin/certificates/${certId}/status`, { status });
    return response.data;
};

const getAllReviews = async () => {
    const response = await api.get("/admin/reviews");
    return response.data;
};

const deleteReview = async (reviewId) => {
    const response = await api.delete(`/admin/reviews/${reviewId}`);
    return response.data;
};

const adminService = {
    getPlatformStats,
    getUsers,
    createUser,
    updateUserRole,
    deleteUser,
    getAllCourses,
    toggleCoursePublication,
    deleteCourse,
    getAllCertificates,
    updateCertificateStatus,
    getAllReviews,
    deleteReview
};

export default adminService;
