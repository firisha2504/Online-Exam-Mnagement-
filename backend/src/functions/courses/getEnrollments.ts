/**
 * Get Enrollments Lambda Function
 * Gets students enrolled in a course OR courses for a student
 */

import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { paginatedResponse, errorResponse } from '../../utils/response.js';
import { enrollmentRepository } from '../../repositories/EnrollmentRepository.js';
import { toEnrollmentOutput } from '../../models/Enrollment.js';
import { logger } from '../../utils/logger.js';

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    logger.info('Get enrollments request', { 
      pathParameters: event.pathParameters,
      queryStringParameters: event.queryStringParameters 
    });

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

    // Parse query parameters
    const limit = event.queryStringParameters?.limit ? parseInt(event.queryStringParameters.limit) : 50;
    const lastKey = event.queryStringParameters?.lastKey 
      ? JSON.parse(decodeURIComponent(event.queryStringParameters.lastKey))
      : undefined;

    // Validate limit
    if (limit < 1 || limit > 100) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Limit must be between 1 and 100');
    }

    // Only instructors and admins can view course enrollments
    if (userRole !== 'INSTRUCTOR' && userRole !== 'ADMINISTRATOR') {
      return errorResponse(403, 'FORBIDDEN', 'Only instructors and administrators can view course enrollments');
    }

    // Get students enrolled in course
    const result = await enrollmentRepository.getStudentsInCourse(courseId, limit, lastKey);

    // Convert to output format
    const enrollments = result.enrollments.map(enrollment => toEnrollmentOutput(enrollment));

    logger.info('Enrollments retrieved successfully', { courseId, count: enrollments.length });

    return paginatedResponse(enrollments, result.lastEvaluatedKey);
  } catch (error: any) {
    logger.error('Get enrollments failed', error);
    return errorResponse(500, 'INTERNAL_ERROR', 'Failed to retrieve enrollments');
  }
}
