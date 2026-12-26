/**
 * Submit Attempt Lambda Function
 * Submits a student's exam attempt
 */

import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { successResponse, errorResponse } from '../../utils/response.js';
import { attemptRepository } from '../../repositories/AttemptRepository.js';
import { answerRepository } from '../../repositories/AnswerRepository.js';
import { questionRepository } from '../../repositories/QuestionRepository.js';
import { toAttemptOutput } from '../../models/Attempt.js';
import { logger } from '../../utils/logger.js';

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    logger.info('Submit attempt request', { pathParameters: event.pathParameters });

    // Get user from request context
    const userId = event.requestContext.authorizer?.claims?.sub;
    const userRole = event.requestContext.authorizer?.claims?.['custom:role'];

    if (!userId) {
      return errorResponse(401, 'UNAUTHORIZED', 'User not authenticated');
    }

    // Only students can submit attempts
    if (userRole !== 'STUDENT') {
      return errorResponse(403, 'FORBIDDEN', 'Only students can submit attempts');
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
      return errorResponse(403, 'FORBIDDEN', 'You can only submit your own attempts');
    }

    // Check if attempt is in progress
    if (attempt.status !== 'IN_PROGRESS') {
      return errorResponse(400, 'ATTEMPT_NOT_IN_PROGRESS', `Attempt is already ${attempt.status}`);
    }

    // Calculate time spent
    const startTime = new Date(attempt.startedAt);
    const now = new Date();
    const timeSpentMinutes = Math.round((now.getTime() - startTime.getTime()) / (1000 * 60));

    // Submit attempt
    const submittedAttempt = await attemptRepository.submitAttempt(attemptId, timeSpentMinutes);

    if (!submittedAttempt) {
      return errorResponse(500, 'SUBMIT_FAILED', 'Failed to submit attempt');
    }

    // Start auto-grading for MCQ and TRUE_FALSE questions
    const answers = await answerRepository.getAnswersByAttempt(attemptId);
    const questions = await questionRepository.getQuestionsByExam(attempt.examId);
    
    let autoGradedMarks = 0;
    let requiresManualGrading = false;

    for (const answer of answers) {
      const question = questions.find(q => q.questionId === answer.questionId);
      if (!question) continue;

      if (question.questionType === 'MULTIPLE_CHOICE' || question.questionType === 'TRUE_FALSE') {
        // Auto-grade MCQ and TRUE_FALSE
        const correctOption = question.options?.find(opt => opt.isCorrect);
        const isCorrect = answer.selectedOption === correctOption?.optionId;
        const marksAwarded = isCorrect ? question.marks : 0;

        await answerRepository.gradeAnswer(attemptId, answer.questionNumber, answer.questionId, {
          isCorrect,
          marksAwarded,
          autoGraded: true,
        });

        autoGradedMarks += marksAwarded;
      } else {
        // SHORT_ANSWER and ESSAY require manual grading
        requiresManualGrading = true;
      }
    }

    // Update attempt with auto-graded marks
    if (!requiresManualGrading) {
      // All questions auto-graded
      const percentage = (autoGradedMarks / attempt.totalMarks) * 100;
      const grade = percentage >= 90 ? 'A' : percentage >= 80 ? 'B' : percentage >= 70 ? 'C' : percentage >= 60 ? 'D' : 'F';
      
      await attemptRepository.gradeAttempt(attemptId, {
        autoGradedMarks,
        manualGradedMarks: 0,
        totalObtainedMarks: autoGradedMarks,
        percentage: Math.round(percentage * 100) / 100,
        grade,
        result: autoGradedMarks >= (attempt.totalMarks * 0.5) ? 'PASS' : 'FAIL',
        requiresManualGrading: false,
      });
    } else {
      // Partial auto-grading
      await attemptRepository.updateAttempt(attemptId, {
        autoGradedMarks,
        requiresManualGrading: true,
      });
    }

    logger.info('Attempt submitted successfully', { 
      attemptId, 
      autoGradedMarks, 
      requiresManualGrading 
    });

    return successResponse(200, toAttemptOutput(submittedAttempt), 'Exam submitted successfully');
  } catch (error: any) {
    logger.error('Submit attempt failed', error);

    if (error.name === 'ConditionalCheckFailedException') {
      return errorResponse(409, 'ALREADY_SUBMITTED', 'Attempt has already been submitted');
    }

    return errorResponse(500, 'INTERNAL_ERROR', 'Failed to submit attempt');
  }
}
