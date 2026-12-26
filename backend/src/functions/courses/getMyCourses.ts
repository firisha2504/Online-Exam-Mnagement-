/**
 * Get My Courses Lambda Function
 * Gets courses for the authenticated student
 */

import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { paginatedResponse, errorResponse } from '../../utils/response.js';
import { enrollmentRepository } from '../../repositories/EnrollmentRepository.js';
import { toEnrollmentOutput } from '../../models/Enrollment.js';
import { logger } from '../../utils/logger.js';

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    logger.info('Get my courses request', { queryStringParameters: event.queryStringParameters });

    // Get user from request context
    const userId = event.requestContext.authorizer?.claims?.sub;
    const userRole = event.requestContext.authorizer?.claims?.['custom:role'];

    if (!userId) {
      return errorResponse(401, 'UNAUTHORIZED', 'User not authenticated');
    }

    if (userRole !== 'STUDENT') {
      return errorResponse(403, 'FORBIDDEN', 'Only students can access this endpoint');
    }

    // Parse query parameters
    const activeOnly = event.queryStringParameters?.activeOnly === 'true';
    const limit = event.queryStringParameters?.limit ? parseInt(event.queryStringParameters.limit) : 20;
    const lastKey = event.queryStringParameters?.lastKey 
      ? JSON.parse(decodeURIComponent(event.queryStringParameters.lastKey))
      : undefined;

    // Validate limit
    if (limit < 1 || limit > 100) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Limit must be between 1 and 100');
    }

    // Get student's enrollments
    let result;

    if (activeOnly) {
      result = await enrollmentRepository.getActiveEnrollmentsForStudent(userId, limit, lastKey);
    } else {
      result = await enrollmentRepository.getCoursesForStudent(userId, limit, lastKey);
    }

    // Convert to output format
    const enrollments = result.enrollments.map(enrollment => toEnrollmentOutput(enrollment));

    logger.info('My courses retrieved successfully', { studentId: userId, count: enrollments.length });

    return paginatedResponse(enrollments, result.lastEvaluatedKey);
  } catch (error: any) {
    logger.error('Get my courses failed', error);
    return errorResponse(500, 'INTERNAL_ERROR', 'Failed to retrieve courses');
  }
}
