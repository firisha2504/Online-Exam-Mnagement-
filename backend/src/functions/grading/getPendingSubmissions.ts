import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { successResponse, errorResponse } from '../../utils/response.js';
import { logger } from '../../utils/logger.js';
import { requireAuth } from '../../middleware/authMiddleware.js';
import { attemptRepository } from '../../repositories/AttemptRepository.js';
import { examRepository } from '../../repositories/ExamRepository.js';
import { courseRepository } from '../../repositories/CourseRepository.js';

/**
 * Get pending submissions requiring manual grading for an exam
 * Only accessible to instructors and administrators
 */
export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    // Authenticate user
    const user = requireAuth(event);
    const userRole = event.requestContext.authorizer?.claims?.['custom:role'];

    // Check role authorization
    if (userRole !== 'INSTRUCTOR' && userRole !== 'ADMINISTRATOR') {
      return errorResponse(403, 'FORBIDDEN', 'Only instructors and administrators can access submissions');
    }

    const examId = event.pathParameters?.examId;
    if (!examId) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Exam ID is required');
    }

    // Verify exam exists
    const exam = await examRepository.getExamById(examId);
    if (!exam) {
      return errorResponse(404, 'EXAM_NOT_FOUND', 'Exam not found');
    }

    // Verify instructor owns the course (unless admin)
    if (userRole !== 'ADMINISTRATOR') {
      const course = await courseRepository.getCourseById(exam.courseId);
      if (!course) {
        return errorResponse(404, 'COURSE_NOT_FOUND', 'Course not found');
      }
      if (course.instructorId !== user.userId) {
        return errorResponse(403, 'FORBIDDEN', 'You do not have permission to view these submissions');
      }
    }

    // Get all completed attempts for this exam
    const result = await attemptRepository.getAttemptsByExam(examId);
    const attempts = result.attempts;

    // Filter for submitted attempts that require manual grading
    const pendingSubmissions = attempts
      .filter((attempt) => (attempt.status === 'SUBMITTED' || attempt.status === 'AUTO_SUBMITTED') && attempt.requiresManualGrading)
      .map((attempt) => ({
        attemptId: attempt.attemptId,
        studentId: attempt.studentId,
        submittedAt: attempt.submittedAt,
        status: 'PENDING_GRADING'
      }));

    logger.info('Retrieved pending submissions', { 
      examId, 
      count: pendingSubmissions.length 
    });

    return successResponse(200, {
      examId,
      examTitle: exam.title,
      pendingSubmissions
    }, 'Submissions retrieved successfully');

  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return errorResponse(401, 'UNAUTHORIZED', 'Authentication required');
    }
    logger.error('Error getting pending submissions', { error });
    return errorResponse(500, 'INTERNAL_ERROR', 'Failed to get pending submissions');
  }
}
