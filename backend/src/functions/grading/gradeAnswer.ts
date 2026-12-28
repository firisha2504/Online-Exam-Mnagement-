import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { successResponse, errorResponse } from '../../utils/response.js';
import { logger } from '../../utils/logger.js';
import { requireAuth } from '../../middleware/authMiddleware.js';
import { answerRepository } from '../../repositories/AnswerRepository.js';
import { attemptRepository } from '../../repositories/AttemptRepository.js';
import { questionRepository } from '../../repositories/QuestionRepository.js';

interface GradeAnswerRequest {
  marksAwarded: number;
  feedback?: string;
}

/**
 * Grade a specific answer (manual grading)
 * Updates answer with marks and feedback
 */
export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    // Authenticate user
    requireAuth(event);
    const userRole = event.requestContext.authorizer?.claims?.['custom:role'];

    // Check role authorization
    if (userRole !== 'INSTRUCTOR' && userRole !== 'ADMINISTRATOR') {
      return errorResponse(403, 'FORBIDDEN', 'Only instructors and administrators can grade submissions');
    }

    const attemptId = event.pathParameters?.attemptId;
    const questionId = event.pathParameters?.questionId;

    if (!attemptId || !questionId) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Attempt ID and Question ID are required');
    }

    // Get the attempt first to get exam details
    const attempt = await attemptRepository.getAttemptById(attemptId);
    if (!attempt) {
      return errorResponse(404, 'ATTEMPT_NOT_FOUND', 'Attempt not found');
    }

    if (!event.body) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Request body is required');
    }

    const { marksAwarded, feedback }: GradeAnswerRequest = JSON.parse(event.body);

    // Validate marks awarded
    if (typeof marksAwarded !== 'number' || marksAwarded < 0) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Valid marks awarded is required');
    }

    // Get the answer to find question number
    const allAnswers = await answerRepository.getAnswersByAttempt(attemptId);
    const answer = allAnswers.find(a => a.questionId === questionId);
    if (!answer) {
      return errorResponse(404, 'ANSWER_NOT_FOUND', 'Answer not found');
    }

    // Get the question to validate marks
    const question = await questionRepository.getQuestion(attempt.examId, answer.questionNumber, questionId);
    if (!question) {
      return errorResponse(404, 'QUESTION_NOT_FOUND', 'Question not found');
    }

    if (marksAwarded > question.marks) {
      return errorResponse(400, 'VALIDATION_ERROR', `Marks awarded cannot exceed ${question.marks}`);
    }

    // Grade the answer using the repository method
    await answerRepository.gradeAnswer(
      attemptId,
      answer.questionNumber,
      questionId,
      {
        isCorrect: marksAwarded === question.marks, // Full marks = correct
        marksAwarded,
        feedback: feedback || undefined,
        autoGraded: false
      }
    );

    // Check if all answers for this attempt have been graded
    const updatedAnswers = await answerRepository.getAnswersByAttempt(attemptId);
    const allGraded = updatedAnswers.every((ans) => 
      ans.marksAwarded !== undefined && ans.marksAwarded !== null
    );

    // If all graded, calculate final score and update attempt
    if (allGraded) {
      const totalMarksAwarded = updatedAnswers.reduce((sum, ans) => sum + (ans.marksAwarded || 0), 0);
      const autoGradedMarks = updatedAnswers.filter(a => a.autoGraded).reduce((sum, ans) => sum + (ans.marksAwarded || 0), 0);
      const manualGradedMarks = updatedAnswers.filter(a => !a.autoGraded).reduce((sum, ans) => sum + (ans.marksAwarded || 0), 0);
      
      const percentage = (totalMarksAwarded / attempt.totalMarks) * 100;
      const grade = 
        percentage >= 90 ? 'A' :
        percentage >= 80 ? 'B' :
        percentage >= 70 ? 'C' :
        percentage >= 60 ? 'D' : 'F';

      // Note: Result should already exist from submission
      // For now, we'll just log that grading is complete
      // A proper implementation would update the Result entity
      logger.info('All answers graded', { 
        attemptId, 
        totalMarksAwarded, 
        percentage,
        grade,
        autoGradedMarks,
        manualGradedMarks
      });
    }

    logger.info('Answer graded successfully', { attemptId, questionId, marksAwarded });

    return successResponse(200, {
      message: 'Answer graded successfully',
      marksAwarded,
      feedback,
      allGraded
    }, 'Grade saved successfully');

  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return errorResponse(401, 'UNAUTHORIZED', 'Authentication required');
    }
    logger.error('Error grading answer', { error });
    return errorResponse(500, 'INTERNAL_ERROR', 'Failed to grade answer');
  }
}
