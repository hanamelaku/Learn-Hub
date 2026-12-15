# LearnHub — Interactive E-Learning Platform

**LearnHub** is a full-stack interactive programming e-learning platform built with React, Vite, Tailwind CSS, Monaco Editor, Node.js, Express, and MySQL (`elearning_db`). Students can browse and enroll in courses, study structured modules and lessons, write and run HTML/CSS/JavaScript safely in a sandboxed browser code playground, submit practical coding exercises for automatic evaluation, take timed or untimed quizzes, track progress, and earn downloadable PDF certificates with QR code verification.

---


## Key Features

### Student Experience
- **Authentication & Profile**: Student registration & login with **Google Sign-In (Google Identity Services + verified ID tokens)** or email/password, secure existing-account Google linking, JWT sessions, password reset flow, and profile/password management.
- **Course Discovery & Global Search**: Search courses, categories/topics, lessons, and exercises; filter by category and difficulty level.
- **Interactive Learning Environment**: Curriculum sidebar with module/lesson collapse, markdown & syntax-styled code blocks (`Try in Playground`), Previous/Next lesson navigation, lesson completion tracking, and automatic resume from the last visited lesson.
- **Online Code Playground (Monaco Editor)**: Split-pane HTML, CSS, and JavaScript editor with starter examples, `Run Code` button, `Reset`, live preview inside a sandboxed `<iframe sandbox="allow-scripts">`, and captured console output.
- **Practical Exercises & Automatic Evaluation**: Lesson-attached exercises with starter code, automatic checking (`html_element`, `html_text`, `html_attribute`, `css_contains`, `js_contains`, `regex_match`), clear per-test feedback, completion badges, and saved submission history.
- **Quizzes & Examinations**: Multiple-choice, true/false, and short-answer questions, automatic grading, live countdown timer (when configured), pass/fail evaluation, question-by-question answer breakdown, and full attempt history.
- **Certificates & Verification**: Automatic certificate issuance & Landscape A4 PDF generation (`pdfkit`) saved under `server/storage/certificates/` once all lessons, exercises, and published quizzes pass; QR code + public verification page (`/verify-certificate`).
- **Course Reviews**: Enrolled students can rate (1–5 stars), comment, update, and delete their course reviews.

### Instructor Studio
- **Dashboard & Analytics**: Real MySQL overview of courses, published/draft status, enrolled students, lessons, exercise submissions, and quiz attempts.
- **Course & Curriculum Management**: Create, edit, publish/unpublish, and delete courses, modules, and lessons.
- **Exercise & Quiz Management**: Create, list, and delete lesson exercises; review student submitted code and feedback; create quizzes, manage questions, publish/unpublish quizzes, and inspect student quiz attempts.
- **Student Progress Monitoring**: Filter enrolled students by course and review lesson progress and submissions.

### Administrator Control Center
- **Platform Overview**: Live statistics from MySQL for students, instructors, courses, lessons, enrollments, certificates, and submissions.
- **User & Role Management**: Search users by name or email, filter by role, create student/instructor/admin accounts, update roles securely, and delete users safely.
- **Course, Category, Certificate & Review Oversight**: Manage all published/draft courses, create/edit/delete categories, revoke or reinstate certificates, and moderate course reviews.

---

## Technology Stack

- **Frontend**: React 19, Vite, Tailwind CSS v4, React Router, Axios, Lucide React, `@monaco-editor/react`, `qrcode.react`
- **Backend**: Node.js, Express 5, MySQL (`mysql2`), JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `google-auth-library`, `pdfkit`, `qrcode`
- **Database**: MySQL (`elearning_db` — 16 relational tables with foreign keys and constraints)

---

## Project Structure

```text
e-learning-platform/
├── client/                     # React + Vite frontend
│   ├── src/
│   │   ├── components/         # CodeEditor, LessonContentRenderer, Navbar, CourseCard, CourseReviews
│   │   ├── context/            # AuthContext
│   │   ├── layouts/            # PublicLayout, StudentLayout, InstructorLayout, adminLayout
│   │   ├── pages/
│   │   │   ├── public/         # Home, Courses, CourseDetails, Playground, Login, Register, VerifyCertificate, Forgot/ResetPassword
│   │   │   ├── student/        # StudentDashboard, MyCourses, LearnCourse, LessonExercises, TakeQuiz, Assessments, Certificates, Profile
│   │   │   ├── instructor/     # InstructorDashboard, InstructorCourses, CourseForm, CourseContent, InstructorQuizzes, InstructorExerciseForm, InstructorStudents
│   │   │   └── admin/          # AdminDashboard, AdminUsers, AdminCourses, AdminCategories, AdminCertificates, AdminReviews
│   │   ├── routes/             # ProtectedRoute
│   │   └── services/           # Axios API service modules
│   └── package.json
├── server/                     # Node.js + Express REST API
│   ├── config/                 # MySQL connection pool (db.js)
│   ├── controllers/            # Business logic controllers
│   ├── middleware/             # JWT auth & role authorization
│   ├── routes/                 # Express REST routes
│   ├── utils/                  # Shared courseCompletion helper
│   ├── server.js               # Express entry point
│   └── package.json
├── database/
│   └── elearning_db.sql        # MySQL schema & data export
└── README.md
```

---

## Installation and Local Setup

### Prerequisites
- Node.js (v18+ recommended)
- XAMPP / MySQL Server running on port `3306`

### 1. Database Setup
1. Start **MySQL** in XAMPP.
2. Ensure the `elearning_db` database exists (or import `database/elearning_db.sql` via phpMyAdmin or MySQL CLI):
   ```sql
   CREATE DATABASE IF NOT EXISTS elearning_db CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
   ```
   Then import `database/elearning_db.sql`.

### 2. Backend Setup
```bash
cd server
npm install
```
Configure `server/.env` (see `server/.env.example`):
```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=elearning_db
JWT_SECRET=your_long_random_secret
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:5173
GOOGLE_CLIENT_ID=your_google_oauth_web_client_id.apps.googleusercontent.com
```
Start the backend server:
```bash
npm run dev
```
Verify API & database health at `http://localhost:5000/api/health`.

### 3. Frontend Setup
```bash
cd client
npm install
```
Configure `client/.env` (see `client/.env.example`):
```env
VITE_API_URL=http://localhost:5000/api
VITE_GOOGLE_CLIENT_ID=your_google_oauth_web_client_id.apps.googleusercontent.com
```
Start the Vite development server:
```bash
npm run dev
```
Open `http://localhost:5173` in your browser.

### 4. Google OAuth 2.0 Setup (Required for Real Google Sign-In)
1. Go to [Google Cloud Console](https://console.cloud.google.com/) and create or select a project.
2. Open **APIs & Services -> OAuth consent screen**, choose **External** (or Internal), add app name `LearnHub`, support email, and scopes `openid`, `email`, `profile`.
3. Open **APIs & Services -> Credentials -> Create Credentials -> OAuth client ID** -> **Web application**.
4. Under **Authorized JavaScript origins**, register `http://localhost:5173` (and your production frontend origin).
5. Copy the generated **Client ID** into both `GOOGLE_CLIENT_ID` (`server/.env`) and `VITE_GOOGLE_CLIENT_ID` (`client/.env`) — never expose any Client Secret in frontend code.
6. Restart the Express backend (`npm run dev`) and Vite dev server (`npm run dev`).

---

## Production Build & Deployment Notes

1. **Frontend Build**:
   ```bash
   cd client
   npm run build
   ```
   Outputs optimized static assets to `client/dist/`.
2. **Backend Production Start**:
   Set production environment variables (`PORT`, `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET`, `CLIENT_URL`) and run:
   ```bash
   cd server
   npm start
   ```
3. **Security Checklist**:
   - Set a strong, unique `JWT_SECRET` in production.
   - Set `CLIENT_URL` to your deployed frontend origin for CORS and certificate QR verification links.
   - Untrusted student code executes strictly in the browser inside `<iframe sandbox="allow-scripts">` and never on the Node.js server.

---

## Main REST API Endpoints

- **Auth & Profile**: `/api/auth/register`, `/api/auth/login`, `/api/auth/google`, `/api/auth/google/link`, `/api/auth/google/config`, `/api/profile/me`, `/api/profile/change-password`, `/api/password-reset/request`, `/api/password-reset/reset`
- **Courses, Modules & Lessons**: `/api/courses`, `/api/courses/search`, `/api/courses/global-search`, `/api/courses/:id`, `/api/modules`, `/api/lessons`, `/api/categories`
- **Enrollments & Progress**: `/api/enrollments`, `/api/enrollments/mine`, `/api/progress/lesson/:lessonId/access`, `/api/progress/lesson/:lessonId/complete`, `/api/progress/course/:courseId`
- **Exercises & Quizzes**: `/api/exercises`, `/api/exercises/:id/submit`, `/api/exercises/:id/submissions/mine`, `/api/quizzes`, `/api/quizzes/:quizId/start`, `/api/quizzes/:quizId/submit`, `/api/quizzes/history/mine`
- **Certificates & Reviews**: `/api/certificates/issue/:courseId`, `/api/certificates/mine`, `/api/certificates/:id/download`, `/api/certificates/verify/:code`, `/api/reviews`
- **Dashboards & Admin**: `/api/dashboard/student`, `/api/dashboard/instructor`, `/api/admin/stats`, `/api/admin/users`, `/api/admin/courses`, `/api/admin/certificates`, `/api/admin/reviews`
