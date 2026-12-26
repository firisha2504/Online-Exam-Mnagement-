import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { successResponse, errorResponse } from '../../utils/response.js';
import { logger } from '../../utils/logger.js';
import { requireAuth } from '../../middleware/authMiddleware.js';
import { answerRepository } from '../../repositories/AnswerRepository.js';
import { questionRepository } from '../../repositories/QuestionRepository.js';
import { resultRepository } from '../../repositories/ResultRepository.js';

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
    const user = requireAuth(event);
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

    if (!event.body) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Request body is required');
    }

    const { marksAwarded, feedback }: GradeAnswerRequest = JSON.parse(event.body);

    // Validate marks awarded
    if (typeof marksAwarded !== 'number' || marksAwarded < 0) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Valid marks awarded is required');
    }

    // Get the question to validate marks
    const question = await questionRepository.getQuestion(attemptId, questionId);
    if (!question) {
      return errorResponse(404, 'QUESTION_NOT_FOUND', 'Question not found');
    }

    if (marksAwarded > question.marks) {
      return errorResponse(400, 'VALIDATION_ERROR', `Marks awarded cannot exceed ${question.marks}`);
    }

    // Get the answer
    const answer = await answerRepository.getAnswer(attemptId, 0, questionId); // questionNumber can be 0 for lookup
    if (!answer) {
      return errorResponse(404, 'ANSWER_NOT_FOUND', 'Answer not found');
    }

    // Update the answer with marks and feedback
    answer.marksAwarded = marksAwarded;
    answer.feedback = feedback;
    await answerRepository.updateAnswer(attemptId, answer.questionNumber, questionId, {
      marksAwarded,
      feedback
    });

    // Check if all answers for this attempt have been graded
    const allAnswers = await answerRepository.getAnswersByAttempt(attemptId);
    const allGraded = allAnswers.every((ans) => 
      ans.marksAwarded !== undefined && ans.marksAwarded !== null
    );

    // If all graded, update the result
    if (allGraded) {
      const totalMarksAwarded = allAnswers.reduce((sum, ans) => sum + (ans.marksAwarded || 0), 0);
      
      // Get total possible marks
      const questions = await Promise.all(
        allAnswers.map((ans) => questionRepository.getQuestion(ans.examId, ans.questionId))
      );
      const totalMarks = questions.reduce((sum, q) => sum + (q?.marks || 0), 0);

      // Calculate percentage and grade
      const percentage = (totalMarksAwarded / totalMarks) * 100;
      const grade = 
        percentage >= 90 ? 'A' :
        percentage >= 80 ? 'B' :
        percentage >= 70 ? 'C' :
        percentage >= 60 ? 'D' : 'F';

      // Update result - get attempt first to get exam and student IDs
      const attempt = await attemptRepository.getAttemptById(attemptId);
      if (attempt) {
        const result = await resultRepository.getResult(attempt.examId, attempt.studentId);
        if (result) {
          await resultRepository.updateResult(attempt.examId, attempt.studentId, {
            marksObtained: totalMarksAwarded,
            percentage,
            grade,
            status: 'GRADED',
            gradedAt: new Date().toISOString()
          });
        }
      }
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
