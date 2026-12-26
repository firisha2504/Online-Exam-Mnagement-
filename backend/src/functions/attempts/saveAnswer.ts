/**
 * Save Answer Lambda Function
 * Saves or updates a student's answer to a question
 */

import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { successResponse, errorResponse } from '../../utils/response.js';
import { attemptRepository } from '../../repositories/AttemptRepository.js';
import { answerRepository } from '../../repositories/AnswerRepository.js';
import { toAnswerOutput } from '../../models/Answer.js';
import { logger } from '../../utils/logger.js';

interface SaveAnswerRequest {
  questionId: string;
  questionNumber: number;
  selectedOption?: string; // For MCQ and TRUE_FALSE
  answerText?: string; // For SHORT_ANSWER and ESSAY
  isMarkedForReview?: boolean;
}

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    logger.info('Save answer request', { pathParameters: event.pathParameters });

    // Get user from request context
    const userId = event.requestContext.authorizer?.claims?.sub;
    const userRole = event.requestContext.authorizer?.claims?.['custom:role'];

    if (!userId) {
      return errorResponse(401, 'UNAUTHORIZED', 'User not authenticated');
    }

    // Only students can save answers
    if (userRole !== 'STUDENT') {
      return errorResponse(403, 'FORBIDDEN', 'Only students can save answers');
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

    // Verify student owns the attempt
    if (attempt.studentId !== userId) {
      return errorResponse(403, 'FORBIDDEN', 'You can only save answers for your own attempts');
    }

    // Check if attempt is still in progress
    if (attempt.status !== 'IN_PROGRESS') {
      return errorResponse(400, 'ATTEMPT_NOT_IN_PROGRESS', `Cannot save answers for attempt with status: ${attempt.status}`);
    }

    // Check if attempt time has expired
    const startTime = new Date(attempt.startedAt);
    const now = new Date();
    const elapsedMinutes = (now.getTime() - startTime.getTime()) / (1000 * 60);

    if (elapsedMinutes > attempt.durationMinutes) {
      // Auto-submit the attempt
      await attemptRepository.autoSubmitAttempt(attemptId, attempt.durationMinutes);
      return errorResponse(400, 'TIME_EXPIRED', 'Exam time has expired. Your attempt has been automatically submitted.');
    }

    // Parse request body
    const body: SaveAnswerRequest = JSON.parse(event.body || '{}');

    if (!body.questionId || body.questionNumber === undefined) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Question ID and number are required');
    }

    // Get current answer to determine type
    const currentAnswer = await answerRepository.getAnswer(attemptId, body.questionNumber, body.questionId);

    if (!currentAnswer) {
      return errorResponse(404, 'ANSWER_NOT_FOUND', 'Answer record not found');
    }

    // Save answer
    const answer = await answerRepository.saveAnswer({
      attemptId,
      questionId: body.questionId,
      questionNumber: body.questionNumber,
      answerType: currentAnswer.answerType,
      maxMarks: currentAnswer.maxMarks,
      selectedOption: body.selectedOption,
      answerText: body.answerText,
      isMarkedForReview: body.isMarkedForReview,
    });

    logger.info('Answer saved successfully', { attemptId, questionId: body.questionId });

    return successResponse(200, toAnswerOutput(answer), 'Answer saved successfully');
  } catch (error: any) {
    logger.error('Save answer failed', error);
    return errorResponse(500, 'INTERNAL_ERROR', 'Failed to save answer');
  }
}
