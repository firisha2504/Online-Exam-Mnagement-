/**
 * List Exams Lambda Function
 * Lists exams with filtering options
 */

import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { paginatedResponse, errorResponse } from '../../utils/response.js';
import { examRepository } from '../../repositories/ExamRepository.js';
import { courseRepository } from '../../repositories/CourseRepository.js';
import { enrollmentRepository } from '../../repositories/EnrollmentRepository.js';
import { toExamOutput } from '../../models/Exam.js';
import type { ExamStatus } from '../../models/Exam.js';
import { logger } from '../../utils/logger.js';

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    logger.info('List exams request', { queryStringParameters: event.queryStringParameters });

    // Get user from request context
    const userId = event.requestContext.authorizer?.claims?.sub;
    const userRole = event.requestContext.authorizer?.claims?.['custom:role'];

    if (!userId) {
      return errorResponse(401, 'UNAUTHORIZED', 'User not authenticated');
    }

    // Parse query parameters
    const courseId = event.queryStringParameters?.courseId;
    const status = event.queryStringParameters?.status as ExamStatus | undefined;
    const limit = event.queryStringParameters?.limit ? parseInt(event.queryStringParameters.limit) : 20;
    const lastKey = event.queryStringParameters?.lastKey 
      ? JSON.parse(decodeURIComponent(event.queryStringParameters.lastKey))
      : undefined;

    // Validate limit
    if (limit < 1 || limit > 100) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Limit must be between 1 and 100');
    }

    let result;

    if (courseId) {
      // Get exams for a specific course
      
      // Check permissions for course access
      if (userRole === 'STUDENT') {
        // Students can only see published exams for enrolled courses
        const enrollment = await enrollmentRepository.getEnrollment(courseId, userId);
        if (!enrollment || enrollment.enrollmentStatus !== 'ACTIVE') {
          return errorResponse(403, 'FORBIDDEN', 'You must be enrolled in this course');
        }
        
        // Get published exams only
        result = await examRepository.getPublishedExamsForCourse(courseId, limit, lastKey);
      } else if (userRole === 'INSTRUCTOR') {
        // Verify instructor owns the course
        const course = await courseRepository.getCourseById(courseId);
        if (!course || course.instructorId !== userId) {
          return errorResponse(403, 'FORBIDDEN', 'You can only view exams for your own courses');
        }
        
        // Get all exams for the course
        result = await examRepository.getExamsByCourse(courseId, limit, lastKey);
      } else {
        // Admin can see all exams
        result = await examRepository.getExamsByCourse(courseId, limit, lastKey);
      }
    } else if (status) {
      // Get exams by status (Admin/Instructor only)
      if (userRole === 'STUDENT') {
        return errorResponse(403, 'FORBIDDEN', 'Students cannot filter exams by status');
      }
      
      result = await examRepository.getExamsByStatus(status, limit, lastKey);
      
      // For instructors, filter to only their courses
      if (userRole === 'INSTRUCTOR') {
        const courses = await courseRepository.getCoursesByInstructor(userId);
        const instructorCourseIds = new Set(courses.courses.map(c => c.courseId));
        result.exams = result.exams.filter(exam => instructorCourseIds.has(exam.courseId));
      }
    } else {
      return errorResponse(400, 'VALIDATION_ERROR', 'Either courseId or status parameter is required');
    }

    // Convert to output format
    const exams = result.exams.map(exam => toExamOutput(exam));

    logger.info('Exams retrieved successfully', { count: exams.length });

    return paginatedResponse(exams, result.lastEvaluatedKey);
  } catch (error: any) {
    logger.error('List exams failed', error);
    return errorResponse(500, 'INTERNAL_ERROR', 'Failed to list exams');
  }
}
