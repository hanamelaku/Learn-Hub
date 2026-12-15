import api from "./api";

const getDashboard = async () => {
    const response = await api.get("/dashboard/instructor");
    return response.data;
};

const getMyCourses = async () => {
    const response = await api.get("/courses/instructor/my-courses");
    return response.data;
};

const createCourse = async (courseData) => {
    const response = await api.post("/courses", courseData);
    return response.data;
};

const updateCourse = async (courseId, courseData) => {
    const response = await api.put(`/courses/${courseId}`, courseData);
    return response.data;
};

const updatePublication = async (courseId, isPublished) => {
    const response = await api.patch(`/courses/${courseId}/publish`, {
        isPublished
    });
    return response.data;
};

const deleteCourse = async (courseId) => {
    const response = await api.delete(`/courses/${courseId}`);
    return response.data;
};

const createModule = async (moduleData) => {
    const response = await api.post("/modules", moduleData);
    return response.data;
};

const getCourseModules = async (courseId) => {
    const response = await api.get(`/modules/course/${courseId}`);
    return response.data;
};

const updateModule = async (moduleId, moduleData) => {
    const response = await api.put(`/modules/${moduleId}`, moduleData);
    return response.data;
};

const deleteModule = async (moduleId) => {
    const response = await api.delete(`/modules/${moduleId}`);
    return response.data;
};

const createLesson = async (lessonData) => {
    const response = await api.post("/lessons", lessonData);
    return response.data;
};

const getModuleLessons = async (moduleId) => {
    const response = await api.get(`/lessons/module/${moduleId}`);
    return response.data;
};

const updateLesson = async (lessonId, lessonData) => {
    const response = await api.put(`/lessons/${lessonId}`, lessonData);
    return response.data;
};

const deleteLesson = async (lessonId) => {
    const response = await api.delete(`/lessons/${lessonId}`);
    return response.data;
};

const createQuiz = async (quizData) => {
    const response = await api.post("/quizzes", quizData);
    return response.data;
};

const getInstructorQuizzes = async () => {
    const response = await api.get("/quizzes/instructor/mine");
    return response.data;
};

const manageQuizDetails = async (quizId) => {
    const response = await api.get(`/quizzes/${quizId}/manage`);
    return response.data;
};

const updateQuiz = async (quizId, quizData) => {
    const response = await api.put(`/quizzes/${quizId}`, quizData);
    return response.data;
};

const deleteQuiz = async (quizId) => {
    const response = await api.delete(`/quizzes/${quizId}`);
    return response.data;
};

const addQuestion = async (quizId, questionData) => {
    const response = await api.post(
        `/quizzes/${quizId}/questions`,
        questionData
    );
    return response.data;
};

const updateQuestion = async (questionId, questionData) => {
    const response = await api.put(`/quizzes/questions/${questionId}`, questionData);
    return response.data;
};

const deleteQuestion = async (questionId) => {
    const response = await api.delete(`/quizzes/questions/${questionId}`);
    return response.data;
};

const updateQuizPublication = async (quizId, isPublished) => {
    const response = await api.patch(`/quizzes/${quizId}/publication`, {
        isPublished
    });
    return response.data;
};

const instructorService = {
    getDashboard,
    getMyCourses,
    createCourse,
    updateCourse,
    updatePublication,
    deleteCourse,
    createModule,
    getCourseModules,
    updateModule,
    deleteModule,
    createLesson,
    getModuleLessons,
    updateLesson,
    deleteLesson,
    createQuiz,
    getInstructorQuizzes,
    manageQuizDetails,
    updateQuiz,
    deleteQuiz,
    addQuestion,
    updateQuestion,
    deleteQuestion,
    updateQuizPublication
};

export default instructorService;
