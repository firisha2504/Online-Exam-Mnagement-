/**
 * Course Service
 * API client for course and enrollment operations
 */

import api from './api';
import type { Course, Enrollment, CreateCourseData, UpdateCourseData, ApiResponse } from '../types';

export interface ListCoursesParams {
  instructorId?: string;
  activeOnly?: boolean;
  limit?: number;
  lastKey?: string;
}

export interface ListEnrollmentsParams {
  activeOnly?: boolean;
  limit?: number;
  lastKey?: string;
}

export const courseService = {
  /**
   * Create a new course (Instructor/Admin only)
   */
  async createCourse(data: CreateCourseData): Promise<Course> {
    const response = await api.post<ApiResponse<Course>>('/courses', data);
    return response.data.data!;
  },

  /**
   * Get a single course by ID
   */
  async getCourse(courseId: string): Promise<Course> {
    const response = await api.get<ApiResponse<Course>>(`/courses/${courseId}`);
    return response.data.data!;
  },

  /**
   * Update course details (Instructor/Admin only)
   */
  async updateCourse(courseId: string, updates: UpdateCourseData): Promise<Course> {
    const response = await api.put<ApiResponse<Course>>(`/courses/${courseId}`, updates);
    return response.data.data!;
  },

  /**
   * List courses with optional filters
   */
  async listCourses(params?: ListCoursesParams): Promise<{
    courses: Course[];
    lastEvaluatedKey?: string;
    hasMore: boolean;
  }> {
    const queryParams = new URLSearchParams();
    
    if (params?.instructorId) {
      queryParams.append('instructorId', params.instructorId);
    }
    if (params?.activeOnly) {
      queryParams.append('activeOnly', 'true');
    }
    if (params?.limit) {
      queryParams.append('limit', params.limit.toString());
    }
    if (params?.lastKey) {
      queryParams.append('lastKey', encodeURIComponent(params.lastKey));
    }

    const response = await api.get<ApiResponse<Course[]>>(
      `/courses${queryParams.toString() ? `?${queryParams.toString()}` : ''}`
    );

    return {
      courses: response.data.data || [],
      lastEvaluatedKey: response.data.pagination?.lastEvaluatedKey,
      hasMore: response.data.pagination?.hasMore || false,
    };
  },

  /**
   * Enroll in a course (Student self-enrolls, Instructor/Admin can enroll any student)
   */
  async enrollInCourse(courseId: string, studentId?: string): Promise<Enrollment> {
    const response = await api.post<ApiResponse<Enrollment>>(
      `/courses/${courseId}/enroll`,
      studentId ? { studentId } : {}
    );
    return response.data.data!;
  },

  /**
   * Drop from a course (Student only)
   */
  async dropFromCourse(courseId: string): Promise<void> {
    await api.delete(`/courses/${courseId}/enroll`);
  },

  /**
   * Get my enrolled courses (Student only)
   */
  async getMyCourses(params?: ListEnrollmentsParams): Promise<{
    enrollments: Enrollment[];
    lastEvaluatedKey?: string;
    hasMore: boolean;
  }> {
    const queryParams = new URLSearchParams();
    
    if (params?.activeOnly) {
      queryParams.append('activeOnly', 'true');
    }
    if (params?.limit) {
      queryParams.append('limit', params.limit.toString());
    }
    if (params?.lastKey) {
      queryParams.append('lastKey', encodeURIComponent(params.lastKey));
    }

    const response = await api.get<ApiResponse<Enrollment[]>>(
      `/my-courses${queryParams.toString() ? `?${queryParams.toString()}` : ''}`
    );

    return {
      enrollments: response.data.data || [],
      lastEvaluatedKey: response.data.pagination?.lastEvaluatedKey,
      hasMore: response.data.pagination?.hasMore || false,
    };
  },

  /**
   * Get students enrolled in a course (Instructor/Admin only)
   */
  async getCourseStudents(courseId: string, params?: ListEnrollmentsParams): Promise<{
    enrollments: Enrollment[];
    lastEvaluatedKey?: string;
    hasMore: boolean;
  }> {
    const queryParams = new URLSearchParams();
    
    if (params?.limit) {
      queryParams.append('limit', params.limit.toString());
    }
    if (params?.lastKey) {
      queryParams.append('lastKey', encodeURIComponent(params.lastKey));
    }

    const response = await api.get<ApiResponse<Enrollment[]>>(
      `/courses/${courseId}/students${queryParams.toString() ? `?${queryParams.toString()}` : ''}`
    );

    return {
      enrollments: response.data.data || [],
      lastEvaluatedKey: response.data.pagination?.lastEvaluatedKey,
      hasMore: response.data.pagination?.hasMore || false,
    };
  },
};
