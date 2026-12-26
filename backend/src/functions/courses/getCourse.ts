/**
 * Get Course Lambda Function
 * Retrieves a single course by ID
 */

import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { successResponse, errorResponse } from '../../utils/response.js';
import { courseRepository } from '../../repositories/CourseRepository.js';
import { toCourseOutput } from '../../models/Course.js';
import { logger } from '../../utils/logger.js';

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    logger.info('Get course request', { pathParameters: event.pathParameters });

    // Get course ID from path parameters
    const courseId = event.pathParameters?.id;

    if (!courseId) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Course ID is required');
    }

    // Get course from database
    const course = await courseRepository.getCourseById(courseId);

    if (!course) {
      return errorResponse(404, 'COURSE_NOT_FOUND', 'Course not found');
    }

    logger.info('Course retrieved successfully', { courseId });

    return successResponse(200, toCourseOutput(course));
  } catch (error: any) {
    logger.error('Get course failed', error);
    return errorResponse(500, 'INTERNAL_ERROR', 'Failed to retrieve course');
  }
}
