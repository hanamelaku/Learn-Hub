import api from "./api";

// Enroll the logged-in student in a course
const enrollCourse = async (courseId) => {
    const response = await api.post("/enrollments", {
        courseId
    });

    return response.data;
};

// Retrieve courses the student has joined
const getMyEnrollments = async () => {
    const response = await api.get("/enrollments/mine");

    return response.data;
};

const enrollmentService = {
    enrollCourse,
    getMyEnrollments
};

export default enrollmentService;