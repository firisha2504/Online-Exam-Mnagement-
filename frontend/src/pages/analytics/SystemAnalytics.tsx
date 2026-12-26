import React, { useEffect, useState } from 'react';
import { Users, BookOpen, FileText, Activity, Award } from 'lucide-react';
import analyticsService, { SystemAnalytics as SystemAnalyticsData } from '../../services/analytics.service';

const SystemAnalytics: React.FC = () => {
  const [analytics, setAnalytics] = useState<SystemAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [timeRange, setTimeRange] = useState<'all' | 'month' | 'week'>('all');

  useEffect(() => {
    fetchAnalytics();
  }, [timeRange]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await analyticsService.getSystemAnalytics(timeRange);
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

  const { overview, examActivity, engagement, performance, topPerformingCourses, activityTrend } = analytics;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">System Analytics</h1>
          <p className="text-gray-600 mt-2">Comprehensive system-wide performance metrics</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setTimeRange('week')}
            className={`px-4 py-2 rounded-lg ${
              timeRange === 'week' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
            }`}
          >
            Last Week
          </button>
          <button
            onClick={() => setTimeRange('month')}
            className={`px-4 py-2 rounded-lg ${
              timeRange === 'month' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
            }`}
          >
            Last Month
          </button>
          <button
            onClick={() => setTimeRange('all')}
            className={`px-4 py-2 rounded-lg ${
              timeRange === 'all' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
            }`}
          >
            All Time
          </button>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Users</p>
              <p className="text-3xl font-bold text-gray-900">{overview.totalUsers}</p>
              <p className="text-xs text-gray-500 mt-1">
                {overview.students}S / {overview.instructors}I / {overview.admins}A
              </p>
            </div>
            <Users className="h-8 w-8 text-blue-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Active Courses</p>
              <p className="text-3xl font-bold text-purple-600">{overview.activeCourses}</p>
              <p className="text-xs text-gray-500 mt-1">
                {overview.totalCourses} total courses
              </p>
            </div>
            <BookOpen className="h-8 w-8 text-purple-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Published Exams</p>
              <p className="text-3xl font-bold text-green-600">{overview.publishedExams}</p>
              <p className="text-xs text-gray-500 mt-1">
                {overview.draftExams} drafts
              </p>
            </div>
            <FileText className="h-8 w-8 text-green-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Pass Rate</p>
              <p className="text-3xl font-bold text-orange-600">{performance.overallPassRate}%</p>
              <p className="text-xs text-gray-500 mt-1">
                {performance.totalPassed} passed
              </p>
            </div>
            <Award className="h-8 w-8 text-orange-600" />
          </div>
        </div>
      </div>

      {/* Exam Activity */}
      <div className="bg-white rounded-lg shadow p-6 mb-8">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Exam Activity</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div className="text-center">
            <p className="text-3xl font-bold text-blue-600">{examActivity.totalAttempts}</p>
            <p className="text-sm text-gray-600">Total Attempts</p>
          </div>
          <div className="text-center">
            <p className="text-3xl font-bold text-green-600">{examActivity.completedAttempts}</p>
            <p className="text-sm text-gray-600">Completed</p>
          </div>
          <div className="text-center">
            <p className="text-3xl font-bold text-yellow-600">{examActivity.inProgressAttempts}</p>
            <p className="text-sm text-gray-600">In Progress</p>
          </div>
          <div className="text-center">
            <p className="text-3xl font-bold text-purple-600">{examActivity.totalResults}</p>
            <p className="text-sm text-gray-600">Results Published</p>
          </div>
        </div>
      </div>

      {/* Engagement Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Engagement Metrics</h2>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-600">Enrollment Rate</span>
                <span className="font-medium">{engagement.enrollmentRate}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className="bg-blue-500 h-3 rounded-full"
                  style={{ width: `${engagement.enrollmentRate}%` }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-600">Participation Rate</span>
                <span className="font-medium">{engagement.participationRate}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className="bg-green-500 h-3 rounded-full"
                  style={{ width: `${engagement.participationRate}%` }}
                />
              </div>
            </div>
            <div className="pt-4 border-t grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Students with Enrollments</p>
                <p className="text-2xl font-bold text-blue-600">{engagement.studentsWithEnrollments}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Students with Attempts</p>
                <p className="text-2xl font-bold text-green-600">{engagement.studentsWithAttempts}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Performance Overview</h2>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <p className="text-3xl font-bold text-green-600">{performance.totalPassed}</p>
                <p className="text-sm text-gray-600">Passed</p>
              </div>
              <div className="text-center p-4 bg-red-50 rounded-lg">
                <p className="text-3xl font-bold text-red-600">{performance.totalFailed}</p>
                <p className="text-sm text-gray-600">Failed</p>
              </div>
            </div>
            <div className="pt-4 border-t">
              <p className="text-sm text-gray-600 mb-2">Average Score</p>
              <div className="flex items-center">
                <div className="flex-1">
                  <div className="w-full bg-gray-200 rounded-full h-4">
                    <div
                      className="bg-purple-500 h-4 rounded-full flex items-center justify-center text-xs text-white font-medium"
                      style={{ width: `${performance.averageScore}%` }}
                    >
                      {performance.averageScore > 20 && `${performance.averageScore.toFixed(1)}%`}
                    </div>
                  </div>
                </div>
                {performance.averageScore <= 20 && (
                  <span className="ml-2 text-sm font-medium text-purple-600">
                    {performance.averageScore.toFixed(1)}%
                  </span>
                )}
              </div>
            </div>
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

      {/* Activity Trend */}
      <div className="bg-white rounded-lg shadow p-6 mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-gray-900">Activity Trend (Last 30 Days)</h2>
          <Activity className="h-6 w-6 text-blue-600" />
        </div>
        <div className="h-64 flex items-end justify-between gap-1">
          {activityTrend.map((day, index) => {
            const maxAttempts = Math.max(...activityTrend.map(d => d.attempts), 1);
            const height = (day.attempts / maxAttempts) * 100;
            return (
              <div key={day.date} className="flex-1 flex flex-col items-center">
                <div
                  className="w-full bg-blue-500 rounded-t hover:bg-blue-600 transition-colors cursor-pointer"
                  style={{ height: `${height}%`, minHeight: day.attempts > 0 ? '4px' : '0' }}
                  title={`${day.date}: ${day.attempts} attempts`}
                />
                {index % 5 === 0 && (
                  <p className="text-xs text-gray-500 mt-1 transform rotate-45 origin-top-left">
                    {new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Top Performing Courses */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Top Performing Courses</h2>
        {topPerformingCourses.length > 0 ? (
          <div className="space-y-3">
            {topPerformingCourses.map((course, index) => (
              <div
                key={course.courseId}
                className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-50 to-white rounded-lg border border-blue-100"
              >
                <div className="flex items-center flex-1">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-white ${
                    index === 0 ? 'bg-yellow-500' :
                    index === 1 ? 'bg-gray-400' :
                    index === 2 ? 'bg-orange-600' : 'bg-blue-500'
                  }`}>
                    {index + 1}
                  </div>
                  <div className="ml-4 flex-1">
                    <p className="text-sm font-medium text-gray-900">{course.courseName}</p>
                    <p className="text-xs text-gray-500">
                      {course.courseCode} • {course.totalExams} exams • {course.totalResults} results
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-green-600">{course.averagePercentage.toFixed(1)}%</p>
                  <p className="text-xs text-gray-500">Average</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500 text-center py-8">No course data available</p>
        )}
      </div>
    </div>
  );
};

export default SystemAnalytics;
