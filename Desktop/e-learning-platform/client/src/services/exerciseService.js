import api from "./api";

const createExercise = async (exerciseData) => {
    const response = await api.post("/exercises", exerciseData);
    return response.data;
};

const getExercisesByLesson = async (lessonId) => {
    const response = await api.get(`/exercises/lesson/${lessonId}`);
    return response.data;
};

const submitExercise = async (exerciseId, submittedCode, executionSnapshot = null) => {
    const response = await api.post(
        `/exercises/${exerciseId}/submit`,
        { submittedCode, executionSnapshot }
    );
    return response.data;
};

const getMyExerciseSubmissions = async (exerciseId) => {
    const response = await api.get(`/exercises/${exerciseId}/submissions/mine`);
    return response.data;
};

const getAllMySubmissions = async () => {
    const response = await api.get("/exercises/submissions/mine");
    return response.data;
};

const getInstructorExercises = async () => {
    const response = await api.get("/exercises/instructor/mine");
    return response.data;
};

const updateExercise = async (exerciseId, data) => {
    const response = await api.put(`/exercises/${exerciseId}`, data);
    return response.data;
};

const deleteExercise = async (exerciseId) => {
    const response = await api.delete(`/exercises/${exerciseId}`);
    return response.data;
};

const getExerciseSubmissionsForInstructor = async (exerciseId) => {
    const response = await api.get(`/exercises/${exerciseId}/submissions`);
    return response.data;
};

const exerciseService = {
    createExercise,
    getExercisesByLesson,
    submitExercise,
    getMyExerciseSubmissions,
    getAllMySubmissions,
    getInstructorExercises,
    updateExercise,
    deleteExercise,
    getExerciseSubmissionsForInstructor
};

export default exerciseService;
