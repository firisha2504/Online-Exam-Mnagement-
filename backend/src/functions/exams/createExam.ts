/**
 * Create Exam Lambda Function
 * Creates a new exam for a course (Instructor/Admin only)
 */

import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { successResponse, errorResponse } from '../../utils/response.js';
import { examRepository } from '../../repositories/ExamRepository.js';
import { courseRepository } from '../../repositories/CourseRepository.js';
import { toExamOutput } from '../../models/Exam.js';
import { logger } from '../../utils/logger.js';
import { v4 as uuidv4 } from 'uuid';

interface CreateExamRequest {
  courseId: string;
  title: string;
  description: string;
  instructions: string;
  startTime: string; // ISO 8601 format
  endTime: string; // ISO 8601 format
  durationMinutes: number;
  totalMarks: number;
  passingMarks: number;
  randomizeQuestions?: boolean;
  showResultsImmediately?: boolean;
  allowReview?: boolean;
}

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    logger.info('Create exam request', { event });

    // Get user from request context
    const userId = event.requestContext.authorizer?.claims?.sub;
    const userRole = event.requestContext.authorizer?.claims?.['custom:role'];

    if (!userId) {
      return errorResponse(401, 'UNAUTHORIZED', 'User not authenticated');
    }

    // Parse request body
    const body: CreateExamRequest = JSON.parse(event.body || '{}');

    // Validate required fields
    if (!body.courseId || !body.title || !body.description || !body.instructions ||
        !body.startTime || !body.endTime || !body.durationMinutes || 
        !body.totalMarks || body.passingMarks === undefined) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Missing required fields');
    }

    // Validate dates
    const startTime = new Date(body.startTime);
    const endTime = new Date(body.endTime);

    if (isNaN(startTime.getTime()) || isNaN(endTime.getTime())) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Invalid date format');
    }

    if (endTime <= startTime) {
      return errorResponse(400, 'VALIDATION_ERROR', 'End time must be after start time');
    }

    if (body.durationMinutes <= 0 || body.durationMinutes > 1440) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Duration must be between 1 and 1440 minutes');
    }

    if (body.totalMarks <= 0) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Total marks must be greater than 0');
    }

    if (body.passingMarks < 0 || body.passingMarks > body.totalMarks) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Passing marks must be between 0 and total marks');
    }

    // Verify course exists
    const course = await courseRepository.getCourseById(body.courseId);

    if (!course) {
      return errorResponse(404, 'COURSE_NOT_FOUND', 'Course not found');
    }

    // Check permissions
    if (userRole === 'INSTRUCTOR') {
      // Instructor can only create exams for their own courses
      if (course.instructorId !== userId) {
        return errorResponse(403, 'FORBIDDEN', 'You can only create exams for your own courses');
      }
    } else if (userRole !== 'ADMINISTRATOR') {
      return errorResponse(403, 'FORBIDDEN', 'Only instructors and administrators can create exams');
    }

    // Generate exam ID
    const examId = uuidv4();

    // Create exam
    const exam = await examRepository.createExam({
      examId,
      courseId: body.courseId,
      courseName: course.courseName,
      title: body.title.trim(),
      description: body.description.trim(),
      instructions: body.instructions.trim(),
      startTime: startTime.toISOString(),
      endTime: endTime.toISOString(),
      durationMinutes: body.durationMinutes,
      totalMarks: body.totalMarks,
      passingMarks: body.passingMarks,
      createdBy: userId,
      randomizeQuestions: body.randomizeQuestions,
      showResultsImmediately: body.showResultsImmediately,
      allowReview: body.allowReview,
    });

    // Increment course exam count
    await courseRepository.incrementTotalExams(body.courseId);

    logger.info('Exam created successfully', { examId, courseId: body.courseId });

    return successResponse(201, toExamOutput(exam), 'Exam created successfully');
  } catch (error: any) {
    logger.error('Create exam failed', error);

    if (error.name === 'ConditionalCheckFailedException') {
      return errorResponse(409, 'EXAM_EXISTS', 'An exam with this ID already exists');
    }

    return errorResponse(500, 'INTERNAL_ERROR', 'Failed to create exam');
  }
}
