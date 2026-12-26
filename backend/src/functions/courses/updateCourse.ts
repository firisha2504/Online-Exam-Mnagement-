/**
 * Update Course Lambda Function
 * Updates course details (Instructor/Admin only)
 */

import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { successResponse, errorResponse } from '../../utils/response.js';
import { courseRepository } from '../../repositories/CourseRepository.js';
import { userRepository } from '../../repositories/UserRepository.js';
import { toCourseOutput } from '../../models/Course.js';
import { logger } from '../../utils/logger.js';

interface UpdateCourseRequest {
  courseName?: string;
  description?: string;
  instructorId?: string;
  isActive?: boolean;
}

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    logger.info('Update course request', { pathParameters: event.pathParameters });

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

    // Get existing course
    const course = await courseRepository.getCourseById(courseId);

    if (!course) {
      return errorResponse(404, 'COURSE_NOT_FOUND', 'Course not found');
    }

    // Check permissions
    if (userRole === 'INSTRUCTOR') {
      // Instructor can only update their own courses
      if (course.instructorId !== userId) {
        return errorResponse(403, 'FORBIDDEN', 'You can only update your own courses');
      }
    } else if (userRole !== 'ADMINISTRATOR') {
      return errorResponse(403, 'FORBIDDEN', 'Only instructors and administrators can update courses');
    }

    // Parse request body
    const body: UpdateCourseRequest = JSON.parse(event.body || '{}');

    // Validate at least one field to update
    if (!body.courseName && !body.description && !body.instructorId && body.isActive === undefined) {
      return errorResponse(400, 'VALIDATION_ERROR', 'No fields to update');
    }

    // Prepare updates
    const updates: any = {};

    if (body.courseName) {
      updates.courseName = body.courseName.trim();
    }

    if (body.description) {
      updates.description = body.description.trim();
    }

    if (body.isActive !== undefined) {
      updates.isActive = body.isActive;
    }

    // Handle instructor change (admin only)
    if (body.instructorId) {
      if (userRole !== 'ADMINISTRATOR') {
        return errorResponse(403, 'FORBIDDEN', 'Only administrators can reassign courses');
      }

      // Verify new instructor exists and has correct role
      const newInstructor = await userRepository.getUserById(body.instructorId);
      if (!newInstructor) {
        return errorResponse(404, 'INSTRUCTOR_NOT_FOUND', 'Specified instructor not found');
      }
      if (newInstructor.role !== 'INSTRUCTOR') {
        return errorResponse(400, 'INVALID_ROLE', 'Specified user is not an instructor');
      }

      updates.instructorId = body.instructorId;
      updates.instructorName = `${newInstructor.firstName} ${newInstructor.lastName}`;
    }

    // Update course
    const updatedCourse = await courseRepository.updateCourse(courseId, updates);

    if (!updatedCourse) {
      return errorResponse(404, 'COURSE_NOT_FOUND', 'Course not found');
    }

    logger.info('Course updated successfully', { courseId });

    return successResponse(200, toCourseOutput(updatedCourse), 'Course updated successfully');
  } catch (error: any) {
    logger.error('Update course failed', error);
    return errorResponse(500, 'INTERNAL_ERROR', 'Failed to update course');
  }
}
