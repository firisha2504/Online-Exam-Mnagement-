/**
 * Enroll Student Lambda Function
 * Enrolls a student in a course
 */

import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { successResponse, errorResponse } from '../../utils/response.js';
import { enrollmentRepository } from '../../repositories/EnrollmentRepository.js';
import { courseRepository } from '../../repositories/CourseRepository.js';
import { userRepository } from '../../repositories/UserRepository.js';
import { toEnrollmentOutput } from '../../models/Enrollment.js';
import { logger } from '../../utils/logger.js';

interface EnrollStudentRequest {
  studentId?: string; // Optional - admin/instructor can enroll any student
}

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    logger.info('Enroll student request', { pathParameters: event.pathParameters });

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

    // Parse request body
    const body: EnrollStudentRequest = JSON.parse(event.body || '{}');

    // Determine student ID
    let studentId: string;

    if (userRole === 'STUDENT') {
      // Student can only enroll themselves
      studentId = userId;
    } else if (userRole === 'INSTRUCTOR' || userRole === 'ADMINISTRATOR') {
      // Instructor/Admin can enroll any student
      if (!body.studentId) {
        return errorResponse(400, 'VALIDATION_ERROR', 'Student ID is required');
      }
      studentId = body.studentId;
    } else {
      return errorResponse(403, 'FORBIDDEN', 'Invalid user role');
    }

    // Verify course exists and is active
    const course = await courseRepository.getCourseById(courseId);

    if (!course) {
      return errorResponse(404, 'COURSE_NOT_FOUND', 'Course not found');
    }

    if (!course.isActive) {
      return errorResponse(400, 'COURSE_INACTIVE', 'Cannot enroll in inactive course');
    }

    // Verify student exists
    const student = await userRepository.getUserById(studentId);

    if (!student) {
      return errorResponse(404, 'STUDENT_NOT_FOUND', 'Student not found');
    }

    if (student.role !== 'STUDENT') {
      return errorResponse(400, 'INVALID_ROLE', 'User is not a student');
    }

    // Check if already enrolled
    const existingEnrollment = await enrollmentRepository.getEnrollment(courseId, studentId);

    if (existingEnrollment && existingEnrollment.enrollmentStatus === 'ACTIVE') {
      return errorResponse(409, 'ALREADY_ENROLLED', 'Student is already enrolled in this course');
    }

    // Create enrollment
    const enrollment = await enrollmentRepository.enrollStudent({
      courseId,
      studentId,
      studentName: `${student.firstName} ${student.lastName}`,
      studentEmail: student.email,
    });

    // Increment enrolled students count
    await courseRepository.incrementEnrolledStudents(courseId);

    logger.info('Student enrolled successfully', { courseId, studentId });

    return successResponse(201, toEnrollmentOutput(enrollment), 'Enrolled successfully');
  } catch (error: any) {
    logger.error('Enroll student failed', error);

    // Handle duplicate enrollment
    if (error.name === 'ConditionalCheckFailedException') {
      return errorResponse(409, 'ALREADY_ENROLLED', 'Student is already enrolled in this course');
    }

    return errorResponse(500, 'INTERNAL_ERROR', 'Failed to enroll student');
  }
}
