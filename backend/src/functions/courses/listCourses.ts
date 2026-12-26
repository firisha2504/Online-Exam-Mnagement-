/**
 * List Courses Lambda Function
 * Lists courses with pagination and filtering
 */

import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { paginatedResponse, errorResponse } from '../../utils/response.js';
import { courseRepository } from '../../repositories/CourseRepository.js';
import { toCourseOutput } from '../../models/Course.js';
import { logger } from '../../utils/logger.js';

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    logger.info('List courses request', { queryStringParameters: event.queryStringParameters });

    // Get user from request context
    const userId = event.requestContext.authorizer?.claims?.sub;

    if (!userId) {
      return errorResponse(401, 'UNAUTHORIZED', 'User not authenticated');
    }

    // Parse query parameters
    const instructorId = event.queryStringParameters?.instructorId;
    const activeOnly = event.queryStringParameters?.activeOnly === 'true';
    const limit = event.queryStringParameters?.limit ? parseInt(event.queryStringParameters.limit) : 20;
    const lastKey = event.queryStringParameters?.lastKey 
      ? JSON.parse(decodeURIComponent(event.queryStringParameters.lastKey))
      : undefined;

    // Validate limit
    if (limit < 1 || limit > 100) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Limit must be between 1 and 100');
    }

    let result;

    // Different query based on filters
    if (instructorId) {
      // Get courses by instructor
      result = await courseRepository.getCoursesByInstructor(instructorId, limit, lastKey);
    } else if (activeOnly) {
      // Get only active courses
      result = await courseRepository.getActiveCourses(limit, lastKey);
    } else {
      // Get all courses
      result = await courseRepository.getAllCourses(limit, lastKey);
    }

    // Convert to output format
    const courses = result.courses.map(course => toCourseOutput(course));

    logger.info('Courses retrieved successfully', { count: courses.length });

    return paginatedResponse(courses, result.lastEvaluatedKey);
  } catch (error: any) {
    logger.error('List courses failed', error);
    return errorResponse(500, 'INTERNAL_ERROR', 'Failed to list courses');
  }
}
