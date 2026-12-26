import React, { useEffect, useState } from 'react';
import { TrendingUp, TrendingDown, Minus, Award, BookOpen, Target } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import analyticsService, { StudentAnalytics as StudentAnalyticsData } from '../../services/analytics.service';

const StudentAnalytics: React.FC = () => {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState<StudentAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user?.userId) {
      fetchAnalytics();
    }
  }, [user]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await analyticsService.getStudentAnalytics(user!.userId);
      setAnalytics(data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error || !analytics) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
          {error || 'Analytics not available'}
        </div>
      </div>
    );
  }

  const { overview, performance, coursePerformance, strengths, areasForImprovement } = analytics;

  const getTrendIcon = () => {
    switch (performance.trend) {
      case 'IMPROVING':
        return <TrendingUp className="h-6 w-6 text-green-600" />;
      case 'DECLINING':
        return <TrendingDown className="h-6 w-6 text-red-600" />;
      default:
        return <Minus className="h-6 w-6 text-gray-600" />;
    }
  };

  const getTrendColor = () => {
    switch (performance.trend) {
      case 'IMPROVING':
        return 'text-green-600 bg-green-50';
      case 'DECLINING':
        return 'text-red-600 bg-red-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">My Performance Analytics</h1>
        <p className="text-gray-600 mt-2">Track your academic progress and identify areas for improvement</p>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Overall Average</p>
              <p className="text-3xl font-bold text-blue-600">{overview.overallAverage.toFixed(1)}%</p>
            </div>
            <Award className="h-8 w-8 text-blue-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Pass Rate</p>
              <p className="text-3xl font-bold text-green-600">{overview.passRate.toFixed(1)}%</p>
            </div>
            <Target className="h-8 w-8 text-green-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Exams Completed</p>
              <p className="text-3xl font-bold text-purple-600">{overview.totalExamsCompleted}</p>
            </div>
            <BookOpen className="h-8 w-8 text-purple-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className={`flex items-center justify-between p-3 rounded-lg ${getTrendColor()}`}>
            <div>
              <p className="text-sm font-medium">Trend</p>
              <p className="text-xl font-bold">{performance.trend}</p>
            </div>
            {getTrendIcon()}
          </div>
        </div>
      </div>

      {/* Progress Overview */}
      <div className="bg-white rounded-lg shadow p-6 mb-8">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Progress Overview</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div className="text-center">
            <p className="text-3xl font-bold text-blue-600">{overview.activeCourses}</p>
            <p className="text-sm text-gray-600">Active Courses</p>
          </div>
          <div className="text-center">
            <p className="text-3xl font-bold text-purple-600">{overview.totalExamsCompleted}</p>
            <p className="text-sm text-gray-600">Completed</p>
          </div>
          <div className="text-center">
            <p className="text-3xl font-bold text-yellow-600">{overview.examsPending}</p>
            <p className="text-sm text-gray-600">Pending</p>
          </div>
          <div className="text-center">
            <p className="text-3xl font-bold text-green-600">{overview.completionRate.toFixed(1)}%</p>
            <p className="text-sm text-gray-600">Completion Rate</p>
          </div>
        </div>
      </div>

      {/* Grade Distribution */}
      <div className="bg-white rounded-lg shadow p-6 mb-8">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Grade Distribution</h2>
        <div className="grid grid-cols-4 md:grid-cols-8 gap-4">
          {Object.entries(performance.gradeDistribution).map(([grade, count]) => (
            <div key={grade} className="text-center p-4 bg-gray-50 rounded-lg">
              <p className={`text-2xl font-bold ${
                grade.startsWith('A') ? 'text-green-600' :
                grade.startsWith('B') ? 'text-blue-600' :
                grade.startsWith('C') ? 'text-yellow-600' :
                grade.startsWith('D') ? 'text-orange-600' : 'text-red-600'
              }`}>
                {count}
              </p>
              <p className="text-sm text-gray-600">{grade}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Results */}
      <div className="bg-white rounded-lg shadow p-6 mb-8">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Recent Exam Results</h2>
        <div className="space-y-3">
          {performance.recentResults.slice(0, 5).map((result) => (
            <div
              key={result.examId}
              className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <div className="flex-1">
                <p className="font-medium text-gray-900">{result.examTitle}</p>
                <p className="text-sm text-gray-600">
                  {new Date(result.completedAt).toLocaleDateString()}
                </p>
              </div>
              <div className="text-right mr-4">
                <p className="text-sm text-gray-600">Score</p>
                <p className="font-medium text-gray-900">
                  {result.obtainedMarks}/{result.totalMarks}
                </p>
              </div>
              <div className="text-right mr-4">
                <p className="text-sm text-gray-600">Percentage</p>
                <p className={`text-lg font-bold ${
                  result.percentage >= 70 ? 'text-green-600' :
                  result.percentage >= 50 ? 'text-yellow-600' : 'text-red-600'
                }`}>
                  {result.percentage.toFixed(1)}%
                </p>
              </div>
              <div>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  result.grade.startsWith('A') ? 'bg-green-100 text-green-800' :
                  result.grade.startsWith('B') ? 'bg-blue-100 text-blue-800' :
                  result.grade.startsWith('C') ? 'bg-yellow-100 text-yellow-800' :
                  result.grade.startsWith('D') ? 'bg-orange-100 text-orange-800' :
                  'bg-red-100 text-red-800'
                }`}>
                  {result.grade}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Course Performance */}
      <div className="bg-white rounded-lg shadow p-6 mb-8">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Course-wise Performance</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Course
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Completed
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Pass/Fail
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Average %
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Progress
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {coursePerformance.map((course, index) => (
                <tr key={course.courseId} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <p className="text-sm font-medium text-gray-900">{course.courseName}</p>
                    <p className="text-xs text-gray-500">{course.courseCode}</p>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-900">
                    {course.examsCompleted}/{course.totalExams}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    <span className="text-sm">
                      <span className="text-green-600 font-medium">{course.examsPass}</span>
                      {' / '}
                      <span className="text-red-600 font-medium">{course.examsFail}</span>
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    <span className={`font-bold ${
                      course.averagePercentage >= 70 ? 'text-green-600' :
                      course.averagePercentage >= 50 ? 'text-yellow-600' :
                      course.averagePercentage > 0 ? 'text-red-600' : 'text-gray-400'
                    }`}>
                      {course.averagePercentage > 0 ? `${course.averagePercentage.toFixed(1)}%` : 'N/A'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full"
                        style={{
                          width: `${course.totalExams > 0 ? (course.examsCompleted / course.totalExams) * 100 : 0}%`
                        }}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Strengths and Areas for Improvement */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Strengths */}
        {strengths.length > 0 && (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Your Strengths</h2>
            <div className="space-y-3">
              {strengths.map((course) => (
                <div
                  key={course.courseId}
                  className="p-4 bg-green-50 border border-green-200 rounded-lg"
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-medium text-gray-900">{course.courseName}</p>
                      <p className="text-sm text-gray-600">Keep up the good work!</p>
                    </div>
                    <p className="text-2xl font-bold text-green-600">
                      {course.averagePercentage.toFixed(1)}%
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Areas for Improvement */}
        {areasForImprovement.length > 0 && (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Areas for Improvement</h2>
            <div className="space-y-3">
              {areasForImprovement.map((course) => (
                <div
                  key={course.courseId}
                  className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg"
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-medium text-gray-900">{course.courseName}</p>
                      <p className="text-sm text-gray-600">Consider additional study</p>
                    </div>
                    <p className="text-2xl font-bold text-yellow-600">
                      {course.averagePercentage.toFixed(1)}%
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentAnalytics;
