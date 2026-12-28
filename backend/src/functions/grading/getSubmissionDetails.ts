import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { successResponse, errorResponse } from '../../utils/response.js';
import { logger } from '../../utils/logger.js';
import { requireAuth } from '../../middleware/authMiddleware.js';
import { attemptRepository } from '../../repositories/AttemptRepository.js';
import { answerRepository } from '../../repositories/AnswerRepository.js';
import { questionRepository } from '../../repositories/QuestionRepository.js';
import { userRepository } from '../../repositories/UserRepository.js';

/**
 * Get detailed submission for grading
 * Returns attempt with all answers and questions
 */
export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    // Authenticate user
    requireAuth(event);
    const userRole = event.requestContext.authorizer?.claims?.['custom:role'];

    // Check role authorization
    if (userRole !== 'INSTRUCTOR' && userRole !== 'ADMINISTRATOR') {
      return errorResponse(403, 'FORBIDDEN', 'Only instructors and administrators can view submissions');
    }

    const attemptId = event.pathParameters?.attemptId;
    if (!attemptId) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Attempt ID is required');
    }

    // Get the attempt
    const attempt = await attemptRepository.getAttemptById(attemptId);
    if (!attempt) {
      return errorResponse(404, 'ATTEMPT_NOT_FOUND', 'Attempt not found');
    }

    // Get student details
    const student = await userRepository.getUserById(attempt.studentId);
    const studentName = student ? `${student.firstName} ${student.lastName}` : 'Unknown';

    // Get all answers for this attempt
    const answers = await answerRepository.getAnswersByAttempt(attemptId);

    // Get question details for each answer
    const questionsWithAnswers = await Promise.all(
      answers.map(async (answer) => {
        const question = await questionRepository.getQuestion(attempt.examId, answer.questionNumber, answer.questionId);
        return {
          questionId: answer.questionId,
          questionNumber: answer.questionNumber,
          questionText: question?.questionText || '',
          questionType: question?.questionType || 'SHORT_ANSWER',
          marks: question?.marks || 0,
          correctAnswers: question?.correctAnswers || [],
          answerText: answer.answerText,
          selectedOption: answer.selectedOption,
          marksAwarded: answer.marksAwarded,
          feedback: answer.feedback,
          lastUpdatedAt: answer.lastUpdatedAt
        };
      })
    );

    // Separate auto-graded and manual questions
    const autoGradedQuestions = questionsWithAnswers.filter(
      (q) => q.questionType === 'MULTIPLE_CHOICE' || q.questionType === 'TRUE_FALSE'
    );
    const manualGradingQuestions = questionsWithAnswers.filter(
      (q) => q.questionType === 'SHORT_ANSWER' || q.questionType === 'ESSAY'
    );

    logger.info('Retrieved submission details for grading', { attemptId });

    return successResponse(200, {
      attemptId: attempt.attemptId,
      examId: attempt.examId,
      student: {
        studentId: student?.userId,
        name: studentName,
        email: student?.email
      },
      submittedAt: attempt.submittedAt,
      status: attempt.status,
      autoGradedQuestions,
      manualGradingQuestions,
      totalQuestions: questionsWithAnswers.length
    }, 'Submission details retrieved successfully');

  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return errorResponse(401, 'UNAUTHORIZED', 'Authentication required');
    }
    logger.error('Error getting submission details', { error });
    return errorResponse(500, 'INTERNAL_ERROR', 'Failed to get submission details');
  }
}
