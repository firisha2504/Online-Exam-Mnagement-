/**
 * My Courses Page
 * Shows courses the student is enrolled in
 */

import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { courseService } from '../../services/course.service';
import { useAuth } from '../../context/AuthContext';
import type { Enrollment } from '../../types';

export function MyCourses() {
  const { user } = useAuth();
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeOnly, setActiveOnly] = useState(true);

  useEffect(() => {
    loadMyCourses();
  }, [activeOnly]);

  const loadMyCourses = async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await courseService.getMyCourses({ activeOnly, limit: 50 });
      setEnrollments(result.enrollments);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to load courses');
    } finally {
      setLoading(false);
    }
  };

  if (user?.role !== 'STUDENT') {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          This page is only available to students
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-lg">Loading your courses...</div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">My Courses</h1>
        <p className="mt-2 text-sm text-gray-600">
          View and manage your enrolled courses
        </p>
      </div>

      {/* Filters */}
      <div className="mb-6 flex gap-4">
        <label className="flex items-center">
          <input
            type="checkbox"
            checked={activeOnly}
            onChange={(e) => setActiveOnly(e.target.checked)}
            className="mr-2"
          />
          <span className="text-sm text-gray-700">Show active enrollments only</span>
        </label>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-6">
          {error}
        </div>
      )}

      {/* Enrollments List */}
      {enrollments.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg shadow">
          <svg
            className="mx-auto h-12 w-12 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
            />
          </svg>
          <p className="mt-4 text-gray-500 text-lg">You are not enrolled in any courses yet</p>
          <Link
            to="/courses"
            className="inline-block mt-4 text-blue-600 hover:text-blue-700 font-medium"
          >
            Browse Available Courses
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="divide-y divide-gray-200">
            {enrollments.map((enrollment) => (
              <div key={enrollment.courseId} className="p-6 hover:bg-gray-50 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    {/* Enrollment Status Badge */}
                    <div className="mb-2">
                      <span
                        className={`inline-block text-xs font-semibold px-2.5 py-0.5 rounded ${
                          enrollment.enrollmentStatus === 'ACTIVE'
                            ? 'bg-green-100 text-green-800'
                            : enrollment.enrollmentStatus === 'COMPLETED'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {enrollment.enrollmentStatus}
                      </span>
                    </div>

                    {/* Course Link */}
                    <Link
                      to={`/courses/${enrollment.courseId}`}
                      className="text-lg font-semibold text-blue-600 hover:text-blue-700"
                    >
                      {enrollment.courseId}
                    </Link>

                    {/* Enrollment Date */}
                    <p className="mt-1 text-sm text-gray-500">
                      Enrolled on {new Date(enrollment.enrolledAt).toLocaleDateString()}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="ml-4">
                    <Link
                      to={`/courses/${enrollment.courseId}`}
                      className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors"
                    >
                      View Course
                      <svg
                        className="ml-2 w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 5l7 7-7 7"
                        />
                      </svg>
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Summary */}
      {enrollments.length > 0 && (
        <div className="mt-6 text-sm text-gray-500">
          <p>Total enrolled courses: {enrollments.length}</p>
        </div>
      )}
    </div>
  );
}
