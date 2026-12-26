/**
 * Course Details Page
 * View course information and manage enrollment
 */

import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { courseService } from '../../services/course.service';
import { useAuth } from '../../context/AuthContext';
import type { Course } from '../../types';

export function CourseDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [enrolling, setEnrolling] = useState(false);
  const [enrollmentStatus, setEnrollmentStatus] = useState<'NOT_ENROLLED' | 'ENROLLED' | 'CHECKING'>('CHECKING');

  useEffect(() => {
    if (id) {
      loadCourse();
      checkEnrollment();
    }
  }, [id]);

  const loadCourse = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await courseService.getCourse(id!);
      setCourse(data);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to load course');
    } finally {
      setLoading(false);
    }
  };

  const checkEnrollment = async () => {
    if (user?.role !== 'STUDENT') {
      setEnrollmentStatus('NOT_ENROLLED');
      return;
    }

    try {
      const result = await courseService.getMyCourses({ activeOnly: true });
      const enrolled = result.enrollments.some(e => e.courseId === id);
      setEnrollmentStatus(enrolled ? 'ENROLLED' : 'NOT_ENROLLED');
    } catch (err) {
      setEnrollmentStatus('NOT_ENROLLED');
    }
  };

  const handleEnroll = async () => {
    if (!id) return;

    try {
      setEnrolling(true);
      setError(null);
      await courseService.enrollInCourse(id);
      setEnrollmentStatus('ENROLLED');
      
      // Reload course to update student count
      await loadCourse();
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to enroll');
    } finally {
      setEnrolling(false);
    }
  };

  const handleDrop = async () => {
    if (!id || !confirm('Are you sure you want to drop from this course?')) return;

    try {
      setEnrolling(true);
      setError(null);
      await courseService.dropFromCourse(id);
      setEnrollmentStatus('NOT_ENROLLED');
      
      // Reload course to update student count
      await loadCourse();
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to drop from course');
    } finally {
      setEnrolling(false);
    }
  };

  const canEdit = user?.role === 'ADMINISTRATOR' || 
    (user?.role === 'INSTRUCTOR' && course?.instructorId === user.userId);

  const canViewStudents = user?.role === 'ADMINISTRATOR' || 
    (user?.role === 'INSTRUCTOR' && course?.instructorId === user.userId);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-lg">Loading course...</div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          Course not found
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Back Button */}
      <button
        onClick={() => navigate('/courses')}
        className="mb-6 text-blue-600 hover:text-blue-700 flex items-center"
      >
        <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back to Courses
      </button>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-6">
          {error}
        </div>
      )}

      {/* Course Header */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="p-6 sm:p-8">
          <div className="flex justify-between items-start mb-4">
            <div>
              <span className="inline-block bg-blue-100 text-blue-800 text-sm font-semibold px-3 py-1 rounded mb-3">
                {course.courseCode}
              </span>
              {!course.isActive && (
                <span className="inline-block bg-gray-100 text-gray-800 text-sm font-semibold px-3 py-1 rounded mb-3 ml-2">
                  Inactive
                </span>
              )}
            </div>
            {canEdit && (
              <Link
                to={`/courses/${course.courseId}/edit`}
                className="text-blue-600 hover:text-blue-700 flex items-center"
              >
                <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                Edit
              </Link>
            )}
          </div>

          <h1 className="text-3xl font-bold text-gray-900 mb-4">{course.courseName}</h1>

          <div className="flex items-center text-gray-600 mb-6">
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            <span className="font-medium">{course.instructorName}</span>
          </div>

          <div className="prose max-w-none mb-6">
            <p className="text-gray-700 whitespace-pre-line">{course.description}</p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-4 py-4 border-t border-gray-200">
            <div>
              <p className="text-sm text-gray-500">Enrolled Students</p>
              <p className="text-2xl font-semibold text-gray-900">{course.enrolledStudents}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Total Exams</p>
              <p className="text-2xl font-semibold text-gray-900">{course.totalExams}</p>
            </div>
          </div>

          {/* Action Buttons */}
          {user?.role === 'STUDENT' && course.isActive && (
            <div className="mt-6 pt-6 border-t border-gray-200">
              {enrollmentStatus === 'NOT_ENROLLED' && (
                <button
                  onClick={handleEnroll}
                  disabled={enrolling}
                  className="w-full bg-blue-600 text-white px-6 py-3 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium"
                >
                  {enrolling ? 'Enrolling...' : 'Enroll in Course'}
                </button>
              )}
              {enrollmentStatus === 'ENROLLED' && (
                <div>
                  <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded mb-4">
                    You are enrolled in this course
                  </div>
                  <button
                    onClick={handleDrop}
                    disabled={enrolling}
                    className="w-full bg-red-600 text-white px-6 py-3 rounded-md hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium"
                  >
                    {enrolling ? 'Dropping...' : 'Drop Course'}
                  </button>
                </div>
              )}
            </div>
          )}

          {canViewStudents && (
            <div className="mt-6 pt-6 border-t border-gray-200">
              <Link
                to={`/courses/${course.courseId}/students`}
                className="block w-full text-center bg-gray-100 text-gray-700 px-6 py-3 rounded-md hover:bg-gray-200 transition-colors font-medium"
              >
                View Enrolled Students
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Additional Info */}
      <div className="mt-6 text-sm text-gray-500">
        <p>Created on {new Date(course.createdAt).toLocaleDateString()}</p>
        {course.updatedAt && (
          <p>Last updated on {new Date(course.updatedAt).toLocaleDateString()}</p>
        )}
      </div>
    </div>
  );
}
