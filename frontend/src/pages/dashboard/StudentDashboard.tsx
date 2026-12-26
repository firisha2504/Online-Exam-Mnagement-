import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { courseService } from '../../services/course.service';
import { resultService } from '../../services/result.service';

interface DashboardStats {
  totalCourses: number;
  totalExams: number;
  completedExams: number;
  averageGrade: string;
}

export const StudentDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats>({
    totalCourses: 0,
    totalExams: 0,
    completedExams: 0,
    averageGrade: 'N/A'
  });
  const [recentCourses, setRecentCourses] = useState<any[]>([]);
  const [recentResults, setRecentResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Load enrolled courses
      const coursesData = await courseService.getMyCourses();
      const courses = coursesData.enrollments?.map((e: any) => e.course) || [];
      
      // Load results
      const resultsData = await resultService.getMyResults();
      const results = resultsData.results || [];
      
      // Calculate statistics
      const completedExams = results.filter(r => r.status === 'GRADED').length;
      const gradedResults = results.filter(r => r.status === 'GRADED');
      const avgPercentage = gradedResults.length > 0
        ? gradedResults.reduce((sum, r) => sum + r.percentage, 0) / gradedResults.length
        : 0;
      const avgGrade = avgPercentage >= 90 ? 'A' :
                      avgPercentage >= 80 ? 'B' :
                      avgPercentage >= 70 ? 'C' :
                      avgPercentage >= 60 ? 'D' : 
                      avgPercentage > 0 ? 'F' : 'N/A';

      setStats({
        totalCourses: courses.length,
        totalExams: results.length,
        completedExams,
        averageGrade: avgGrade
      });

      setRecentCourses(courses.slice(0, 4));
      setRecentResults(results.slice(0, 5));
    } catch (error) {
      console.error('Failed to load dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const getGradeColor = (grade: string) => {
    switch (grade) {
      case 'A': return 'text-green-600 bg-green-100';
      case 'B': return 'text-blue-600 bg-blue-100';
      case 'C': return 'text-yellow-600 bg-yellow-100';
      case 'D': return 'text-orange-600 bg-orange-100';
      case 'F': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4 max-w-7xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Welcome back, {user?.email || 'Student'}!
          </h1>
          <p className="text-gray-600 mt-2">Here's your academic overview</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Enrolled Courses</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{stats.totalCourses}</p>
              </div>
              <div className="bg-blue-100 p-3 rounded-full">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Exams</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{stats.totalExams}</p>
              </div>
              <div className="bg-purple-100 p-3 rounded-full">
                <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Completed Exams</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{stats.completedExams}</p>
              </div>
              <div className="bg-green-100 p-3 rounded-full">
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Average Grade</p>
                <p className={`text-3xl font-bold mt-2 ${stats.averageGrade !== 'N/A' ? getGradeColor(stats.averageGrade).split(' ')[0] : 'text-gray-900'}`}>
                  {stats.averageGrade}
                </p>
              </div>
              <div className="bg-yellow-100 p-3 rounded-full">
                <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* My Courses */}
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-900">My Courses</h2>
                <button
                  onClick={() => navigate('/my-courses')}
                  className="text-primary-600 hover:text-primary-700 text-sm font-medium"
                >
                  View All →
                </button>
              </div>
            </div>
            <div className="p-6">
              {recentCourses.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No courses enrolled yet</p>
              ) : (
                <div className="space-y-4">
                  {recentCourses.map((course) => (
                    <div
                      key={course.courseId}
                      onClick={() => navigate(`/courses/${course.courseId}`)}
                      className="p-4 border border-gray-200 rounded-lg hover:border-primary-500 cursor-pointer transition-colors"
                    >
                      <h3 className="font-semibold text-gray-900">{course.courseCode}</h3>
                      <p className="text-sm text-gray-600 mt-1">{course.title}</p>
                      <div className="flex items-center mt-2 text-xs text-gray-500">
                        <span>{course.instructorName}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Recent Results */}
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-900">Recent Results</h2>
                <button
                  onClick={() => navigate('/my-results')}
                  className="text-primary-600 hover:text-primary-700 text-sm font-medium"
                >
                  View All →
                </button>
              </div>
            </div>
            <div className="p-6">
              {recentResults.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No results available yet</p>
              ) : (
                <div className="space-y-4">
                  {recentResults.map((result) => (
                    <div
                      key={result.resultId}
                      onClick={() => navigate(`/results/${result.resultId}`)}
                      className="p-4 border border-gray-200 rounded-lg hover:border-primary-500 cursor-pointer transition-colors"
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900">{result.examTitle}</h3>
                          <p className="text-sm text-gray-600 mt-1">{result.courseCode}</p>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-sm font-semibold ${getGradeColor(result.grade)}`}>
                          {result.grade}
                        </span>
                      </div>
                      <div className="flex items-center justify-between mt-3 text-sm">
                        <span className="text-gray-600">
                          {result.marksObtained}/{result.totalMarks} marks
                        </span>
                        <span className="font-semibold text-gray-900">
                          {result.percentage.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-8 bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              onClick={() => navigate('/courses')}
              className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-colors text-center"
            >
              <svg className="w-8 h-8 text-gray-400 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              <p className="font-medium text-gray-900">Browse Courses</p>
              <p className="text-sm text-gray-500 mt-1">Find and enroll in courses</p>
            </button>

            <button
              onClick={() => navigate('/exams')}
              className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-colors text-center"
            >
              <svg className="w-8 h-8 text-gray-400 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              <p className="font-medium text-gray-900">View Exams</p>
              <p className="text-sm text-gray-500 mt-1">Check available exams</p>
            </button>

            <button
              onClick={() => navigate('/my-results')}
              className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-primary-500 hover:bg-primary-50 transition-colors text-center"
            >
              <svg className="w-8 h-8 text-gray-400 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              <p className="font-medium text-gray-900">My Results</p>
              <p className="text-sm text-gray-500 mt-1">View your exam results</p>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
