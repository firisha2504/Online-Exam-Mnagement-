import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { successResponse, errorResponse } from '../../utils/response.js';
import { logger } from '../../utils/logger.js';
import { requireAuth } from '../../middleware/authMiddleware.js';
import { resultRepository } from '../../repositories/ResultRepository.js';
import { attemptRepository } from '../../repositories/AttemptRepository.js';
import { answerRepository } from '../../repositories/AnswerRepository.js';
import { questionRepository } from '../../repositories/QuestionRepository.js';
import { examRepository } from '../../repositories/ExamRepository.js';

/**
 * Get detailed result for a specific attempt
 * Shows questions, answers, marks, and feedback
 */
export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    // Authenticate user
    const user = requireAuth(event);
    const userRole = event.requestContext.authorizer?.claims?.['custom:role'];

    const resultId = event.pathParameters?.resultId;
    if (!resultId) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Result ID is required');
    }

    // Parse resultId which should be "examId:studentId"
    const [examId, studentId] = resultId.split(':');
    if (!examId || !studentId) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Invalid result ID format. Expected examId:studentId');
    }

    // Get the result
    const result = await resultRepository.getResult(examId, studentId);
    if (!result) {
      return errorResponse(404, 'RESULT_NOT_FOUND', 'Result not found');
    }

    // Authorization: Students can only view their own results
    if (userRole === 'STUDENT' && result.studentId !== user.userId) {
      return errorResponse(403, 'FORBIDDEN', 'You do not have permission to view this result');
    }

    // Get attempt details
    const attempt = await attemptRepository.getAttemptById(result.attemptId);
    if (!attempt) {
      return errorResponse(404, 'ATTEMPT_NOT_FOUND', 'Attempt not found');
    }

    // Get exam details
    const exam = await examRepository.getExamById(result.examId);

    // Get all answers with questions and feedback
    const answers = await answerRepository.getAnswersByAttempt(result.attemptId);

    const questionsWithAnswers = await Promise.all(
      answers.map(async (answer) => {
        const question = await questionRepository.getQuestion(answer.examId, answer.questionId);
        
        return {
          questionId: answer.questionId,
          questionText: question?.questionText || '',
          questionType: question?.type || '',
          marks: question?.marks || 0,
          answerText: answer.answerText,
          marksAwarded: answer.marksAwarded || 0,
          feedback: answer.feedback,
          // Only show correct answer to instructors/admins or if explicitly allowed
          correctAnswer: (userRole !== 'STUDENT' || exam?.showAnswers) 
            ? question?.correctAnswer 
            : undefined
        };
      })
    );

    return successResponse(200, {
      resultId: `${result.examId}:${result.studentId}`,
      examId: result.examId,
      examTitle: exam?.title || 'Unknown Exam',
      studentId: result.studentId,
      attemptId: result.attemptId,
      totalMarks: result.totalMarks,
      marksObtained: result.obtainedMarks,
      percentage: result.percentage,
      grade: result.grade,
      status: result.result,
      submittedAt: attempt.submittedAt,
      gradedAt: result.gradedAt,
      questions: questionsWithAnswers,
      summary: {
        totalQuestions: questionsWithAnswers.length,
        correctAnswers: questionsWithAnswers.filter((q) => q.marksAwarded === q.marks).length,
        partialCorrect: questionsWithAnswers.filter((q) => 
          q.marksAwarded > 0 && q.marksAwarded < q.marks
        ).length,
        incorrect: questionsWithAnswers.filter((q) => q.marksAwarded === 0).length
      }
    }, 'Result details retrieved successfully');

  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return errorResponse(401, 'UNAUTHORIZED', 'Authentication required');
    }
    logger.error('Error getting result details', { error });
    return errorResponse(500, 'INTERNAL_ERROR', 'Failed to get result details');
  }
}
