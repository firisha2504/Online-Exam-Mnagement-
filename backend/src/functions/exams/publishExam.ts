/**
 * Publish Exam Lambda Function
 * Publishes an exam to make it visible to students
 */

import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { successResponse, errorResponse } from '../../utils/response.js';
import { examRepository } from '../../repositories/ExamRepository.js';
import { questionRepository } from '../../repositories/QuestionRepository.js';
import { courseRepository } from '../../repositories/CourseRepository.js';
import { toExamOutput } from '../../models/Exam.js';
import { logger } from '../../utils/logger.js';

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    logger.info('Publish exam request', { pathParameters: event.pathParameters });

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
        return errorResponse(403, 'FORBIDDEN', 'You can only publish exams for your own courses');
      }
    } else if (userRole !== 'ADMINISTRATOR') {
      return errorResponse(403, 'FORBIDDEN', 'Only instructors and administrators can publish exams');
    }

    // Check if exam already published
    if (exam.isPublished) {
      return errorResponse(400, 'ALREADY_PUBLISHED', 'Exam is already published');
    }

    // Validate exam has questions
    const questionCount = await questionRepository.countQuestions(examId);
    if (questionCount === 0) {
      return errorResponse(400, 'NO_QUESTIONS', 'Cannot publish exam without questions');
    }

    // Calculate total marks from questions and update if needed
    const questions = await questionRepository.getActiveQuestionsByExam(examId);
    const calculatedTotalMarks = questions.reduce((sum, q) => sum + q.marks, 0);
    
    // Publish exam
    const updatedExam = await examRepository.publishExam(examId);

    if (!updatedExam) {
      return errorResponse(404, 'EXAM_NOT_FOUND', 'Exam not found');
    }

    // Update total questions count and total marks
    await examRepository.updateExam(examId, {
      totalQuestions: questionCount,
      totalMarks: calculatedTotalMarks,
    });

    logger.info('Exam published successfully', { examId, questionCount });

    return successResponse(200, toExamOutput(updatedExam), 'Exam published successfully');
  } catch (error: any) {
    logger.error('Publish exam failed', error);
    return errorResponse(500, 'INTERNAL_ERROR', 'Failed to publish exam');
  }
}
