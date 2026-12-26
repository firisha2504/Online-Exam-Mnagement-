/**
 * Get Attempt Lambda Function
 * Retrieves attempt details with questions and answers
 */

import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { successResponse, errorResponse } from '../../utils/response.js';
import { attemptRepository } from '../../repositories/AttemptRepository.js';
import { answerRepository } from '../../repositories/AnswerRepository.js';
import { questionRepository } from '../../repositories/QuestionRepository.js';
import { toAttemptOutput } from '../../models/Attempt.js';
import { toAnswerOutput } from '../../models/Answer.js';
import { toQuestionOutputStudent } from '../../models/Question.js';
import { logger } from '../../utils/logger.js';

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    logger.info('Get attempt request', { pathParameters: event.pathParameters });

    // Get user from request context
    const userId = event.requestContext.authorizer?.claims?.sub;

    if (!userId) {
      return errorResponse(401, 'UNAUTHORIZED', 'User not authenticated');
    }

    // Get attempt ID from path parameters
    const attemptId = event.pathParameters?.attemptId;

    if (!attemptId) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Attempt ID is required');
    }

    // Get attempt
    const attempt = await attemptRepository.getAttemptById(attemptId);

    if (!attempt) {
      return errorResponse(404, 'ATTEMPT_NOT_FOUND', 'Attempt not found');
    }

    // Verify student owns the attempt (or is instructor/admin)
    const userRole = event.requestContext.authorizer?.claims?.['custom:role'];
    
    if (userRole === 'STUDENT' && attempt.studentId !== userId) {
      return errorResponse(403, 'FORBIDDEN', 'You can only view your own attempts');
    }

    // Get questions and answers
    const questions = await questionRepository.getQuestionsByExam(attempt.examId);
    const answers = await answerRepository.getAnswersByAttempt(attemptId);

    // Format response based on attempt status
    const questionOutput = attempt.status === 'IN_PROGRESS'
      ? questions.map(q => toQuestionOutputStudent(q)) // Hide answers for in-progress
      : questions.map(q => toQuestionOutputStudent(q)); // Could show correct answers after submission if exam allows

    const answerOutput = answers.map(a => toAnswerOutput(a));

    // Build answers map for easy lookup
    const answersMap: Record<string, any> = {};
    answerOutput.forEach(a => {
      answersMap[a.questionId] = a;
    });

    logger.info('Attempt retrieved successfully', { attemptId });

    return successResponse(200, {
      attempt: toAttemptOutput(attempt),
      questions: questionOutput,
      answers: answersMap,
    });
  } catch (error: any) {
    logger.error('Get attempt failed', error);
    return errorResponse(500, 'INTERNAL_ERROR', 'Failed to retrieve attempt');
  }
}
