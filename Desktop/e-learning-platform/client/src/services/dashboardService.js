
import api from "./api";

const getStudentDashboard = async () => {
    const response = await api.get("/dashboard/student");
    return response.data;
};

const dashboardService = {
    getStudentDashboard
};

export default dashboardService;
