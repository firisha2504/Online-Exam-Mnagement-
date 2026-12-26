/**
 * Create Course Lambda Function
 * Creates a new course (Instructor/Admin only)
 */

import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { successResponse, errorResponse } from '../../utils/response.js';
import { courseRepository } from '../../repositories/CourseRepository.js';
import { userRepository } from '../../repositories/UserRepository.js';
import { toCourseOutput } from '../../models/Course.js';
import { logger } from '../../utils/logger.js';
import { v4 as uuidv4 } from 'uuid';

interface CreateCourseRequest {
  courseCode: string;
  courseName: string;
  description: string;
  instructorId?: string; // Optional - admin can assign, instructor uses their own ID
}

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    logger.info('Create course request', { event });

    // Get user from request context (set by auth middleware)
    const userId = event.requestContext.authorizer?.claims?.sub;
    const userRole = event.requestContext.authorizer?.claims?.['custom:role'];

    if (!userId) {
      return errorResponse(401, 'UNAUTHORIZED', 'User not authenticated');
    }

    // Parse request body
    const body: CreateCourseRequest = JSON.parse(event.body || '{}');

    // Validate required fields
    if (!body.courseCode || !body.courseName || !body.description) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Missing required fields: courseCode, courseName, description');
    }

    // Determine instructor ID
    let instructorId: string;
    let instructorName = '';

    if (userRole === 'ADMINISTRATOR') {
      // Admin can assign any instructor
      if (!body.instructorId) {
        return errorResponse(400, 'VALIDATION_ERROR', 'Administrator must specify instructorId');
      }

      instructorId = body.instructorId;

      // Verify instructor exists and has correct role
      const instructor = await userRepository.getUserById(instructorId);
      if (!instructor) {
        return errorResponse(404, 'INSTRUCTOR_NOT_FOUND', 'Specified instructor not found');
      }
      if (instructor.role !== 'INSTRUCTOR') {
        return errorResponse(400, 'INVALID_ROLE', 'Specified user is not an instructor');
      }
      instructorName = `${instructor.firstName} ${instructor.lastName}`;
    } else if (userRole === 'INSTRUCTOR') {
      // Instructor creates course for themselves
      instructorId = userId;
      const instructor = await userRepository.getUserById(userId);
      if (!instructor) {
        return errorResponse(404, 'USER_NOT_FOUND', 'Instructor profile not found');
      }
      instructorName = `${instructor.firstName} ${instructor.lastName}`;
    } else {
      return errorResponse(403, 'FORBIDDEN', 'Only instructors and administrators can create courses');
    }

    // Generate course ID
    const courseId = uuidv4();

    // Create course
    const course = await courseRepository.createCourse({
      courseId,
      courseCode: body.courseCode.trim().toUpperCase(),
      courseName: body.courseName.trim(),
      description: body.description.trim(),
      instructorId,
      instructorName,
    });

    logger.info('Course created successfully', { courseId, instructorId });

    return successResponse(201, toCourseOutput(course), 'Course created successfully');
  } catch (error: any) {
    logger.error('Create course failed', error);

    // Handle duplicate course code
    if (error.name === 'ConditionalCheckFailedException') {
      return errorResponse(409, 'COURSE_EXISTS', 'A course with this ID already exists');
    }

    return errorResponse(500, 'INTERNAL_ERROR', 'Failed to create course');
  }
}
