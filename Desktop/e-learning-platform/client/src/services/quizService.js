
import api from "./api";

// Get published quizzes for a course
const getQuizzesByCourse = async (courseId) => {
    const response = await api.get(`/quizzes/course/${courseId}`);
    return response.data;
};

// Start a quiz attempt
const startQuiz = async (quizId) => {
    const response = await api.post(`/quizzes/${quizId}/start`);
    return response.data;
};

// Get quiz questions
const getQuiz = async (quizId) => {
    const response = await api.get(`/quizzes/${quizId}`);
    return response.data;
};

// Submit answers
const submitQuiz = async (quizId, attemptId, answers) => {
    const response = await api.post(`/quizzes/${quizId}/submit`, {
        attemptId,
        answers
    });

    return response.data;
};

// Get quiz history
const getQuizHistory = async () => {
    const response = await api.get("/quizzes/history/mine");
    return response.data;
};

const quizService = {
    getQuizzesByCourse,
    startQuiz,
    getQuiz,
    submitQuiz,
    getQuizHistory
};

export default quizService;
