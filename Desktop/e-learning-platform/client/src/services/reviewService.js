
import api from "./api";

const getCourseReviews = async (courseId) => {
    const response = await api.get(`/reviews/course/${courseId}`);
    return response.data;
};

const submitReview = async (courseId, rating, comment) => {
    const response = await api.post("/reviews", {
        courseId,
        rating,
        comment
    });

    return response.data;
};

const deleteReview = async (courseId) => {
    const response = await api.delete(`/reviews/course/${courseId}`);
    return response.data;
};

const reviewService = {
    getCourseReviews,
    submitReview,
    deleteReview
};

export default reviewService;
