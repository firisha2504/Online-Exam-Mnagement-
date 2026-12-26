/**
 * Delete Exam Lambda Function
 * Archives an exam (soft delete)
 */

import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { successResponse, errorResponse } from '../../utils/response.js';
import { examRepository } from '../../repositories/ExamRepository.js';
import { courseRepository } from '../../repositories/CourseRepository.js';
import { attemptRepository } from '../../repositories/AttemptRepository.js';
import { logger } from '../../utils/logger.js';

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    logger.info('Delete exam request', { pathParameters: event.pathParameters });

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

    // Get exam from database
    const exam = await examRepository.getExamById(examId);

    if (!exam) {
      return errorResponse(404, 'EXAM_NOT_FOUND', 'Exam not found');
    }

    // Check permissions
    if (userRole === 'INSTRUCTOR') {
      const course = await courseRepository.getCourseById(exam.courseId);
      if (!course || course.instructorId !== userId) {
        return errorResponse(403, 'FORBIDDEN', 'You can only delete exams for your own courses');
      }
    } else if (userRole !== 'ADMINISTRATOR') {
      return errorResponse(403, 'FORBIDDEN', 'Only instructors and administrators can delete exams');
    }

    // Check if exam has attempts
    const attempts = await attemptRepository.getAttemptsByExam(examId, 1);
    if (attempts.attempts.length > 0) {
      // Cannot delete exam with attempts, only archive
      return errorResponse(400, 'HAS_ATTEMPTS', 'Cannot delete exam with student attempts. Archive instead.');
    }

    // Soft delete - archive the exam
    await examRepository.archiveExam(examId);

    logger.info('Exam archived successfully', { examId });

    return successResponse(200, {}, 'Exam archived successfully');
  } catch (error: any) {
    logger.error('Delete exam failed', error);
    return errorResponse(500, 'INTERNAL_ERROR', 'Failed to delete exam');
  }
}
