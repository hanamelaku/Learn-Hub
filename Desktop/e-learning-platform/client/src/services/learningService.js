import api from "./api";
import { downloadAuthenticatedPdf } from "../utils/pdfDownload";

const getModules = async (courseId) => {
    const response = await api.get(`/modules/course/${courseId}`);
    return response.data;
};

const getLessons = async (moduleId) => {
    const response = await api.get(`/lessons/module/${moduleId}`);
    return response.data;
};

const trackLessonAccess = async (lessonId) => {
    const response = await api.post(`/progress/lesson/${lessonId}/access`);
    return response.data;
};

const completeLesson = async (lessonId) => {
    const response = await api.patch(`/progress/lesson/${lessonId}/complete`);
    return response.data;
};

const getCourseProgress = async (courseId) => {
    const response = await api.get(`/progress/course/${courseId}`);
    return response.data;
};

const getExercises = async (lessonId) => {
    const response = await api.get(`/exercises/lesson/${lessonId}`);
    return response.data;
};

const getMyExerciseSubmissions = async (exerciseId) => {
    const response = await api.get(`/exercises/${exerciseId}/submissions/mine`);
    return response.data;
};

const submitExercise = async (exerciseId, submittedCode) => {
    const response = await api.post(`/exercises/${exerciseId}/submit`, {
        submittedCode
    });
    return response.data;
};

const getQuizzesByCourse = async (courseId) => {
    const response = await api.get(`/quizzes/course/${courseId}`);
    return response.data;
};

const startQuiz = async (quizId) => {
    const response = await api.post(`/quizzes/${quizId}/start`);
    return response.data;
};

const getQuiz = async (quizId) => {
    const response = await api.get(`/quizzes/${quizId}`);
    return response.data;
};

const submitQuiz = async (quizId, attemptId, answers) => {
    const response = await api.post(`/quizzes/${quizId}/submit`, {
        attemptId,
        answers
    });
    return response.data;
};

const getQuizHistory = async () => {
    const response = await api.get("/quizzes/history/mine");
    return response.data;
};

const downloadLessonPdf = async (lessonId, lessonTitle) => {
    const safeTitle = String(lessonTitle || `lesson-${lessonId}`)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 48) || `lesson-${lessonId}`;
    return downloadAuthenticatedPdf(
        `/lessons/${lessonId}/download-pdf`,
        `LearnHub-${safeTitle}.pdf`
    );
};

const learningService = {
    getModules,
    getLessons,
    downloadLessonPdf,
    trackLessonAccess,
    completeLesson,
    getCourseProgress,
    getExercises,
    getMyExerciseSubmissions,
    submitExercise,
    getQuizzesByCourse,
    startQuiz,
    getQuiz,
    submitQuiz,
    getQuizHistory
};

export default learningService;
