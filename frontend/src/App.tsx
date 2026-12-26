import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { PrivateRoute } from './routes/PrivateRoute';
import { RoleRoute } from './routes/RoleRoute';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import { CourseList } from './pages/courses/CourseList';
import { CourseDetails } from './pages/courses/CourseDetails';
import { CreateCourse } from './pages/courses/CreateCourse';
import { MyCourses } from './pages/student/MyCourses';
import { ExamList } from './pages/exams/ExamList';
import { CreateExam } from './pages/exams/CreateExam';
import { TakeExam } from './pages/exams/TakeExam';
import { GradeSubmission } from './pages/grading/GradeSubmission';
import { MyResults } from './pages/results/MyResults';
import { ResultDetailPage } from './pages/results/ResultDetail';
import { ExamResults } from './pages/results/ExamResults';
import { Dashboard } from './pages/dashboard/Dashboard';
import ExamAnalytics from './pages/analytics/ExamAnalytics';
import CourseAnalytics from './pages/analytics/CourseAnalytics';
import StudentAnalytics from './pages/analytics/StudentAnalytics';
import SystemAnalytics from './pages/analytics/SystemAnalytics';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />

          {/* Protected routes */}
          <Route element={<PrivateRoute />}>
            <Route path="/dashboard" element={<Dashboard />} />
            
            {/* Course routes - all authenticated users */}
            <Route path="/courses" element={<CourseList />} />
            <Route path="/courses/:id" element={<CourseDetails />} />
            
            {/* Course creation - Instructor and Admin only */}
            <Route element={<RoleRoute allowedRoles={['INSTRUCTOR', 'ADMINISTRATOR']} />}>
              <Route path="/courses/new" element={<CreateCourse />} />
            </Route>
            
            {/* Exam routes */}
            <Route path="/exams" element={<ExamList />} />
            
            {/* Exam creation - Instructor and Admin only */}
            <Route element={<RoleRoute allowedRoles={['INSTRUCTOR', 'ADMINISTRATOR']} />}>
              <Route path="/exams/new" element={<CreateExam />} />
            </Route>
            
            {/* Exam taking - Student only */}
            <Route element={<RoleRoute allowedRoles={['STUDENT']} />}>
              <Route path="/exams/:examId/take" element={<TakeExam />} />
            </Route>
            
            {/* Grading - Instructor and Admin only */}
            <Route element={<RoleRoute allowedRoles={['INSTRUCTOR', 'ADMINISTRATOR']} />}>
              <Route path="/submissions/:attemptId/grade" element={<GradeSubmission />} />
              <Route path="/exams/:examId/results" element={<ExamResults />} />
            </Route>
            
            {/* Results - Student only */}
            <Route element={<RoleRoute allowedRoles={['STUDENT']} />}>
              <Route path="/my-results" element={<MyResults />} />
              <Route path="/results/:resultId" element={<ResultDetailPage />} />
            </Route>
            
            {/* Student routes */}
            <Route element={<RoleRoute allowedRoles={['STUDENT']} />}>
              <Route path="/my-courses" element={<MyCourses />} />
            </Route>
            
            {/* Analytics routes */}
            <Route element={<RoleRoute allowedRoles={['INSTRUCTOR', 'ADMINISTRATOR']} />}>
              <Route path="/analytics/exams/:examId" element={<ExamAnalytics />} />
              <Route path="/analytics/courses/:courseId" element={<CourseAnalytics />} />
            </Route>
            
            <Route element={<RoleRoute allowedRoles={['ADMINISTRATOR']} />}>
              <Route path="/analytics/system" element={<SystemAnalytics />} />
            </Route>
            
            <Route element={<RoleRoute allowedRoles={['STUDENT']} />}>
              <Route path="/analytics/my-performance" element={<StudentAnalytics />} />
            </Route>
          </Route>

          {/* Default redirect */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
