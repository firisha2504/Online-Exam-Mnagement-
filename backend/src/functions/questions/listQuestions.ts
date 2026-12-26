/**
 * List Questions Lambda Function
 * Gets all questions for an exam
 */

import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { successResponse, errorResponse } from '../../utils/response.js';
import { questionRepository } from '../../repositories/QuestionRepository.js';
import { examRepository } from '../../repositories/ExamRepository.js';
import { courseRepository } from '../../repositories/CourseRepository.js';
import { enrollmentRepository } from '../../repositories/EnrollmentRepository.js';
import { toQuestionOutputStudent, toQuestionOutputInstructor } from '../../models/Question.js';
import { logger } from '../../utils/logger.js';

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    logger.info('List questions request', { pathParameters: event.pathParameters });

    // Get user from request context
    const userId = event.requestContext.authorizer?.claims?.sub;
    const userRole = event.requestContext.authorizer?.claims?.['custom:role'];

    if (!userId) {
      return errorResponse(401, 'UNAUTHORIZED', 'User not authenticated');
    }

    // Get exam ID from path parameters
    const examId = event.pathParameters?.examId;

    if (!examId) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Exam ID is required');
    }

    // Get exam
    const exam = await examRepository.getExamById(examId);
    if (!exam) {
      return errorResponse(404, 'EXAM_NOT_FOUND', 'Exam not found');
    }

    // Check permissions
    let isInstructor = false;

    if (userRole === 'STUDENT') {
      // Students can only see questions for published exams in enrolled courses
      if (!exam.isPublished) {
        return errorResponse(403, 'FORBIDDEN', 'This exam is not published yet');
      }

      const enrollment = await enrollmentRepository.getEnrollment(exam.courseId, userId);
      if (!enrollment || enrollment.enrollmentStatus !== 'ACTIVE') {
        return errorResponse(403, 'FORBIDDEN', 'You must be enrolled in this course');
      }
    } else if (userRole === 'INSTRUCTOR') {
      const course = await courseRepository.getCourseById(exam.courseId);
      if (!course || course.instructorId !== userId) {
        return errorResponse(403, 'FORBIDDEN', 'You can only view questions for your own course exams');
      }
      isInstructor = true;
    } else {
      // Administrator
      isInstructor = true;
    }

    // Get questions
    const questions = userRole === 'STUDENT' 
      ? await questionRepository.getActiveQuestionsByExam(examId)
      : await questionRepository.getQuestionsByExam(examId);

    // Convert to appropriate output format
    const output = isInstructor
      ? questions.map(q => toQuestionOutputInstructor(q))
      : questions.map(q => toQuestionOutputStudent(q));

    logger.info('Questions retrieved successfully', { examId, count: questions.length });

    return successResponse(200, output);
  } catch (error: any) {
    logger.error('List questions failed', error);
    return errorResponse(500, 'INTERNAL_ERROR', 'Failed to list questions');
  }
}
