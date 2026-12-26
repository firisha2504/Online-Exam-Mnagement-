/**
 * Drop Enrollment Lambda Function
 * Allows a student to drop from a course
 */

import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { successResponse, errorResponse } from '../../utils/response.js';
import { enrollmentRepository } from '../../repositories/EnrollmentRepository.js';
import { courseRepository } from '../../repositories/CourseRepository.js';
import { logger } from '../../utils/logger.js';

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    logger.info('Drop enrollment request', { pathParameters: event.pathParameters });

    // Get user from request context
    const userId = event.requestContext.authorizer?.claims?.sub;
    const userRole = event.requestContext.authorizer?.claims?.['custom:role'];

    if (!userId) {
      return errorResponse(401, 'UNAUTHORIZED', 'User not authenticated');
    }

    // Get course ID from path parameters
    const courseId = event.pathParameters?.id;

    if (!courseId) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Course ID is required');
    }

    // Students can only drop their own enrollment
    if (userRole === 'STUDENT') {
      // Check if enrolled
      const enrollment = await enrollmentRepository.getEnrollment(courseId, userId);

      if (!enrollment) {
        return errorResponse(404, 'NOT_ENROLLED', 'You are not enrolled in this course');
      }

      if (enrollment.enrollmentStatus !== 'ACTIVE') {
        return errorResponse(400, 'INVALID_STATUS', `Cannot drop enrollment with status: ${enrollment.enrollmentStatus}`);
      }

      // Drop enrollment
      await enrollmentRepository.dropEnrollment(courseId, userId);

      // Decrement enrolled students count
      await courseRepository.decrementEnrolledStudents(courseId);

      logger.info('Enrollment dropped successfully', { courseId, studentId: userId });

      return successResponse(200, {}, 'Dropped from course successfully');
    } else {
      return errorResponse(403, 'FORBIDDEN', 'Only students can drop enrollments');
    }
  } catch (error: any) {
    logger.error('Drop enrollment failed', error);
    return errorResponse(500, 'INTERNAL_ERROR', 'Failed to drop enrollment');
  }
}
