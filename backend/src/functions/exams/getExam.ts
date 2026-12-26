/**
 * Get Exam Lambda Function
 * Retrieves a single exam by ID
 */

import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { successResponse, errorResponse } from '../../utils/response.js';
import { examRepository } from '../../repositories/ExamRepository.js';
import { courseRepository } from '../../repositories/CourseRepository.js';
import { enrollmentRepository } from '../../repositories/EnrollmentRepository.js';
import { toExamOutput } from '../../models/Exam.js';
import { logger } from '../../utils/logger.js';

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    logger.info('Get exam request', { pathParameters: event.pathParameters });

    // Get user from request context
    const userId = event.requestContext.authorizer?.claims?.sub;
    const userRole = event.requestContext.authorizer?.claims?.['custom:role'];

    if (!userId) {
      return errorResponse(401, 'UNAUTHORIZED', 'User not authenticated');
    }

    // Get exam ID from path parameters
    const examId = event.pathParameters?.id;

    if (!examId) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Exam ID is required');
    }

    // Get exam from database
    const exam = await examRepository.getExamById(examId);

    if (!exam) {
      return errorResponse(404, 'EXAM_NOT_FOUND', 'Exam not found');
    }

    // Check access permissions
    if (userRole === 'STUDENT') {
      // Students can only see published exams for courses they're enrolled in
      if (!exam.isPublished) {
        return errorResponse(403, 'FORBIDDEN', 'This exam is not published yet');
      }

      // Check enrollment
      const enrollment = await enrollmentRepository.getEnrollment(exam.courseId, userId);
      if (!enrollment || enrollment.enrollmentStatus !== 'ACTIVE') {
        return errorResponse(403, 'FORBIDDEN', 'You must be enrolled in this course to view this exam');
      }
    } else if (userRole === 'INSTRUCTOR') {
      // Instructors can only see exams for their courses
      const course = await courseRepository.getCourseById(exam.courseId);
      if (!course || course.instructorId !== userId) {
        return errorResponse(403, 'FORBIDDEN', 'You can only view exams for your own courses');
      }
    }
    // Administrators can see all exams

    logger.info('Exam retrieved successfully', { examId });

    return successResponse(200, toExamOutput(exam));
  } catch (error: any) {
    logger.error('Get exam failed', error);
    return errorResponse(500, 'INTERNAL_ERROR', 'Failed to retrieve exam');
  }
}
