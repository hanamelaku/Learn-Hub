import api from "./api";

const getCourses = async (filters = {}) => {
    const response = await api.get("/courses/search", {
        params: {
            q: filters.q || undefined,
            categoryId: filters.categoryId || undefined,
            difficulty: filters.difficulty || undefined
        }
    });

    return response.data;
};

const globalSearch = async (q) => {
    const response = await api.get("/courses/global-search", {
        params: { q }
    });
    return response.data;
};

const getCourseById = async (id) => {
    const response = await api.get(`/courses/${id}`);
    return response.data;
};

const getPlatformSummary = async () => {
    const response = await api.get("/courses/platform-summary");
    return response.data;
};

const courseService = {
    getCourses,
    globalSearch,
    getCourseById,
    getPlatformSummary
};

export default courseService;
