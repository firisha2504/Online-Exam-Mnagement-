import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { successResponse, errorResponse } from '../../utils/response.js';
import { logger } from '../../utils/logger.js';
import { requireAuth } from '../../middleware/authMiddleware.js';
import { resultRepository } from '../../repositories/ResultRepository.js';
import { examRepository } from '../../repositories/ExamRepository.js';
import { courseRepository } from '../../repositories/CourseRepository.js';

/**
 * Get all results for the current student
 */
export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    // Authenticate user
    const user = requireAuth(event);

    // Get all results for this student
    const resultData = await resultRepository.getResultsByStudent(user.userId);
    const results = resultData.results;

    // Enrich results with exam and course details
    const enrichedResults = await Promise.all(
      results.map(async (result) => {
        const exam = await examRepository.getExamById(result.examId);
        const course = exam ? await courseRepository.getCourseById(exam.courseId) : null;

        return {
          resultId: result.resultId,
          examId: result.examId,
          examTitle: exam?.title || 'Unknown Exam',
          courseId: exam?.courseId,
          courseCode: course?.courseCode || 'Unknown',
          courseTitle: course?.courseTitle || 'Unknown Course',
          totalMarks: result.totalMarks,
          marksObtained: result.marksObtained,
          percentage: result.percentage,
          grade: result.grade,
          status: result.status,
          submittedAt: result.createdAt,
          gradedAt: result.gradedAt
        };
      })
    );

    // Sort by submission date (newest first)
    enrichedResults.sort((a, b) => 
      new Date(b.submittedAt || '').getTime() - new Date(a.submittedAt || '').getTime()
    );

    logger.info('Retrieved student results', { userId: user.userId, count: enrichedResults.length });

    return successResponse(200, {
      results: enrichedResults,
      totalResults: enrichedResults.length
    }, 'Results retrieved successfully');

  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return errorResponse(401, 'UNAUTHORIZED', 'Authentication required');
    }
    logger.error('Error getting student results', { error });
    return errorResponse(500, 'INTERNAL_ERROR', 'Failed to get results');
  }
}
