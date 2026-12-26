/**
 * Update Exam Lambda Function
 * Updates exam details (Instructor/Admin only)
 */

import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { successResponse, errorResponse } from '../../utils/response.js';
import { examRepository } from '../../repositories/ExamRepository.js';
import { courseRepository } from '../../repositories/CourseRepository.js';
import { toExamOutput } from '../../models/Exam.js';
import type { ExamStatus } from '../../models/Exam.js';
import { logger } from '../../utils/logger.js';

interface UpdateExamRequest {
  title?: string;
  description?: string;
  instructions?: string;
  startTime?: string;
  endTime?: string;
  durationMinutes?: number;
  totalMarks?: number;
  passingMarks?: number;
  randomizeQuestions?: boolean;
  showResultsImmediately?: boolean;
  allowReview?: boolean;
  isPublished?: boolean;
  status?: ExamStatus;
}

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    logger.info('Update exam request', { pathParameters: event.pathParameters });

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

    // Get existing exam
    const exam = await examRepository.getExamById(examId);

    if (!exam) {
      return errorResponse(404, 'EXAM_NOT_FOUND', 'Exam not found');
    }

    // Check permissions
    if (userRole === 'INSTRUCTOR') {
      // Instructor can only update their own course exams
      const course = await courseRepository.getCourseById(exam.courseId);
      if (!course || course.instructorId !== userId) {
        return errorResponse(403, 'FORBIDDEN', 'You can only update exams for your own courses');
      }
    } else if (userRole !== 'ADMINISTRATOR') {
      return errorResponse(403, 'FORBIDDEN', 'Only instructors and administrators can update exams');
    }

    // Parse request body
    const body: UpdateExamRequest = JSON.parse(event.body || '{}');

    // Validate at least one field to update
    if (Object.keys(body).length === 0) {
      return errorResponse(400, 'VALIDATION_ERROR', 'No fields to update');
    }

    // Prepare updates
    const updates: any = {};

    if (body.title) {
      updates.title = body.title.trim();
    }

    if (body.description) {
      updates.description = body.description.trim();
    }

    if (body.instructions) {
      updates.instructions = body.instructions.trim();
    }

    if (body.startTime) {
      const startTime = new Date(body.startTime);
      if (isNaN(startTime.getTime())) {
        return errorResponse(400, 'VALIDATION_ERROR', 'Invalid start time format');
      }
      updates.startTime = startTime.toISOString();
    }

    if (body.endTime) {
      const endTime = new Date(body.endTime);
      if (isNaN(endTime.getTime())) {
        return errorResponse(400, 'VALIDATION_ERROR', 'Invalid end time format');
      }
      updates.endTime = endTime.toISOString();
    }

    if (body.durationMinutes !== undefined) {
      if (body.durationMinutes <= 0 || body.durationMinutes > 1440) {
        return errorResponse(400, 'VALIDATION_ERROR', 'Duration must be between 1 and 1440 minutes');
      }
      updates.durationMinutes = body.durationMinutes;
    }

    if (body.totalMarks !== undefined) {
      if (body.totalMarks <= 0) {
        return errorResponse(400, 'VALIDATION_ERROR', 'Total marks must be greater than 0');
      }
      updates.totalMarks = body.totalMarks;
    }

    if (body.passingMarks !== undefined) {
      const totalMarks = body.totalMarks || exam.totalMarks;
      if (body.passingMarks < 0 || body.passingMarks > totalMarks) {
        return errorResponse(400, 'VALIDATION_ERROR', 'Passing marks must be between 0 and total marks');
      }
      updates.passingMarks = body.passingMarks;
    }

    if (body.randomizeQuestions !== undefined) {
      updates.randomizeQuestions = body.randomizeQuestions;
    }

    if (body.showResultsImmediately !== undefined) {
      updates.showResultsImmediately = body.showResultsImmediately;
    }

    if (body.allowReview !== undefined) {
      updates.allowReview = body.allowReview;
    }

    if (body.isPublished !== undefined) {
      updates.isPublished = body.isPublished;
    }

    if (body.status !== undefined) {
      // Validate status transitions
      const validStatuses: ExamStatus[] = ['DRAFT', 'SCHEDULED', 'ACTIVE', 'COMPLETED', 'ARCHIVED'];
      if (!validStatuses.includes(body.status)) {
        return errorResponse(400, 'VALIDATION_ERROR', 'Invalid exam status');
      }
      updates.status = body.status;
    }

    // Update exam
    const updatedExam = await examRepository.updateExam(examId, updates);

    if (!updatedExam) {
      return errorResponse(404, 'EXAM_NOT_FOUND', 'Exam not found');
    }

    logger.info('Exam updated successfully', { examId });

    return successResponse(200, toExamOutput(updatedExam), 'Exam updated successfully');
  } catch (error: any) {
    logger.error('Update exam failed', error);
    return errorResponse(500, 'INTERNAL_ERROR', 'Failed to update exam');
  }
}
