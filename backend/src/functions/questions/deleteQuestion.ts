/**
 * Delete Question Lambda Function
 * Removes a question from an exam
 */

import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { successResponse, errorResponse } from '../../utils/response.js';
import { questionRepository } from '../../repositories/QuestionRepository.js';
import { examRepository } from '../../repositories/ExamRepository.js';
import { courseRepository } from '../../repositories/CourseRepository.js';
import { logger } from '../../utils/logger.js';

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    logger.info('Delete question request', { pathParameters: event.pathParameters });

    // Get user from request context
    const userId = event.requestContext.authorizer?.claims?.sub;
    const userRole = event.requestContext.authorizer?.claims?.['custom:role'];

    if (!userId) {
      return errorResponse(401, 'UNAUTHORIZED', 'User not authenticated');
    }

    // Get parameters
    const examId = event.pathParameters?.examId;
    const questionId = event.pathParameters?.questionId;
    const questionNumber = event.pathParameters?.questionNumber;

    if (!examId || !questionId || !questionNumber) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Exam ID, question ID, and question number are required');
    }

    // Get exam
    const exam = await examRepository.getExamById(examId);
    if (!exam) {
      return errorResponse(404, 'EXAM_NOT_FOUND', 'Exam not found');
    }

    // Check if exam is published
    if (exam.isPublished) {
      return errorResponse(400, 'EXAM_PUBLISHED', 'Cannot delete questions from published exam');
    }

    // Check permissions
    if (userRole === 'INSTRUCTOR') {
      const course = await courseRepository.getCourseById(exam.courseId);
      if (!course || course.instructorId !== userId) {
        return errorResponse(403, 'FORBIDDEN', 'You can only delete questions from your own course exams');
      }
    } else if (userRole !== 'ADMINISTRATOR') {
      return errorResponse(403, 'FORBIDDEN', 'Only instructors and administrators can delete questions');
    }

    // Delete question
    await questionRepository.deleteQuestion(examId, parseInt(questionNumber), questionId);

    logger.info('Question deleted successfully', { examId, questionId });

    return successResponse(200, {}, 'Question deleted successfully');
  } catch (error: any) {
    logger.error('Delete question failed', error);
    return errorResponse(500, 'INTERNAL_ERROR', 'Failed to delete question');
  }
}
