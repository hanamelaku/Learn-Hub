import { Routes, Route } from "react-router-dom";

import ForgotPassword from "./pages/public/ForgotPassword";
import ResetPassword from "./pages/public/ResetPassword";
// Layouts
import PublicLayout from "./layouts/PublicLayout";
import StudentLayout from "./layouts/StudentLayout";
import InstructorLayout from "./layouts/InstructorLayout";
import AdminLayout from "./layouts/adminLayout";

// Route protection
import ProtectedRoute from "./routes/ProtectedRoute";

// Public pages
import Home from "./pages/public/Home";
import Login from "./pages/public/Login";
import Register from "./pages/public/Register";
import Courses from "./pages/public/Courses";
import Categories from "./pages/public/Categories";
import About from "./pages/public/About";
import CourseDetails from "./pages/public/CourseDetails";
import VerifyCertificate from "./pages/public/VerifyCertificate";
import Playground from "./pages/public/Playground";

// Student pages
import StudentDashboard from "./pages/student/StudentDashboard";
import MyCourses from "./pages/student/MyCourses";
import LearnCourse from "./pages/student/LearnCourse";
import LessonExercises from "./pages/student/LessonExercises";
import TakeQuiz from "./pages/student/TakeQuiz";
import Assessments from "./pages/student/Assessments";
import Certificates from "./pages/student/Certificates";
import Profile from "./pages/student/Profile";

// Instructor pages
import InstructorDashboard from "./pages/instructor/InstructorDashboard";
import InstructorCourses from "./pages/instructor/InstructorCourses";
import CourseForm from "./pages/instructor/CourseForm";
import CourseContent from "./pages/instructor/CourseContent";
import InstructorQuizzes from "./pages/instructor/InstructorQuizzes";
import InstructorExerciseForm from "./pages/instructor/InstructorExerciseForm";
import InstructorStudents from "./pages/instructor/InstructorStudents";

// Admin pages
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminCategories from "./pages/admin/AdminCategories";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminCourses from "./pages/admin/AdminCourses";
import AdminCertificates from "./pages/admin/AdminCertificates";
import AdminReviews from "./pages/admin/AdminReviews";

const App = () => {
    return (
        <Routes>
            {/* Public pages */}
            <Route element={<PublicLayout />}>
                <Route path="/" element={<Home />} />
                <Route path="/courses" element={<Courses />} />
                <Route path="/categories" element={<Categories />} />
                <Route path="/about" element={<About />} />
                <Route path="/courses/:id" element={<CourseDetails />} />
                <Route path="/playground" element={<Playground />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/verify-certificate" element={<VerifyCertificate />} />
                <Route path="/verify-certificate/:code" element={<VerifyCertificate />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />
            </Route>

            {/* Student workspace */}
            <Route element={<ProtectedRoute allowedRoles={["student"]} />}>
                <Route element={<StudentLayout />}>
                    <Route path="/student/dashboard" element={<StudentDashboard />} />
                    <Route path="/student/my-courses" element={<MyCourses />} />
                    <Route path="/student/courses/:id/learn" element={<LearnCourse />} />
                    <Route
                        path="/student/courses/:courseId/lessons/:lessonId/exercises"
                        element={<LessonExercises />}
                    />
                    <Route path="/student/quizzes/:quizId" element={<TakeQuiz />} />
                    <Route path="/student/assessments" element={<Assessments />} />
                    <Route path="/student/certificates" element={<Certificates />} />
                    <Route path="/student/profile" element={<Profile />} />
                </Route>
            </Route>

            {/* Instructor workspace */}
            <Route element={<ProtectedRoute allowedRoles={["instructor"]} />}>
                <Route element={<InstructorLayout />}>
                    <Route path="/instructor/dashboard" element={<InstructorDashboard />} />
                    <Route path="/instructor/courses" element={<InstructorCourses />} />
                    <Route path="/instructor/courses/new" element={<CourseForm />} />
                    <Route path="/instructor/courses/:id/edit" element={<CourseForm />} />
                    <Route path="/instructor/courses/:id/content" element={<CourseContent />} />
                    <Route path="/instructor/quizzes" element={<InstructorQuizzes />} />
                    <Route path="/instructor/exercises/create" element={<InstructorExerciseForm />} />
                    <Route path="/instructor/students" element={<InstructorStudents />} />
                    <Route path="/instructor/profile" element={<Profile />} />
                </Route>
            </Route>

            {/* Admin workspace */}
            <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
                <Route element={<AdminLayout />}>
                    <Route path="/admin/dashboard" element={<AdminDashboard />} />
                    <Route path="/admin/users" element={<AdminUsers />} />
                    <Route path="/admin/courses" element={<AdminCourses />} />
                    <Route path="/admin/categories" element={<AdminCategories />} />
                    <Route path="/admin/certificates" element={<AdminCertificates />} />
                    <Route path="/admin/reviews" element={<AdminReviews />} />
                    <Route path="/admin/profile" element={<Profile />} />
                </Route>
            </Route>

            {/* 404 page */}
            <Route
                path="*"
                element={
                    <div className="lh-hero-surface flex min-h-screen items-center justify-center p-8 text-center text-white">
                        <div>
                            <h1 className="text-6xl font-extrabold text-[#FACC15]">
                                404
                            </h1>
                            <p className="mt-4 text-slate-300">
                                Page not found.
                            </p>
                        </div>
                    </div>
                }
            />
        </Routes>
    );
};

export default App;
