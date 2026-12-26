import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { successResponse, errorResponse } from '../../utils/response.js';
import { logger } from '../../utils/logger.js';
import { requireAuth } from '../../middleware/authMiddleware.js';
import { resultRepository } from '../../repositories/ResultRepository.js';
import { examRepository } from '../../repositories/ExamRepository.js';
import { courseRepository } from '../../repositories/CourseRepository.js';
import { userRepository } from '../../repositories/UserRepository.js';

/**
 * Get all results for a specific exam (instructor view)
 * Includes statistics and analytics
 */
export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    // Authenticate user
    const user = requireAuth(event);
    const userRole = event.requestContext.authorizer?.claims?.['custom:role'];

    // Check role authorization
    if (userRole !== 'INSTRUCTOR' && userRole !== 'ADMINISTRATOR') {
      return errorResponse(403, 'FORBIDDEN', 'Only instructors and administrators can view exam results');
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
      if (!course || course.instructorId !== user.userId) {
        return errorResponse(403, 'FORBIDDEN', 'You do not have permission to view these results');
      }
    }

    // Get all results for this exam
    const resultData = await resultRepository.getResultsByExam(examId);
    const results = resultData.results;

    // Enrich results with student details
    const enrichedResults = await Promise.all(
      results.map(async (result) => {
        const student = await userRepository.getUserById(result.studentId);
        const studentName = student ? `${student.firstName} ${student.lastName}` : 'Unknown';
        return {
          resultId: `${result.examId}:${result.studentId}`,
          studentId: result.studentId,
          studentName,
          studentEmail: student?.email || 'Unknown',
          totalMarks: result.totalMarks,
          marksObtained: result.obtainedMarks,
          percentage: result.percentage,
          grade: result.grade,
          status: result.result,
          submittedAt: result.submittedAt,
          gradedAt: result.gradedAt
        };
      })
    );

    // Calculate statistics
    const gradedResults = enrichedResults.filter((r) => r.status === 'PASS' || r.status === 'FAIL');
    const percentages = gradedResults.map((r) => r.percentage);
    
    const statistics = {
      totalSubmissions: enrichedResults.length,
      gradedSubmissions: gradedResults.length,
      pendingGrading: enrichedResults.filter((r) => r.status !== 'PASS' && r.status !== 'FAIL').length,
      averageScore: percentages.length > 0 
        ? percentages.reduce((a, b) => a + b, 0) / percentages.length 
        : 0,
      highestScore: percentages.length > 0 ? Math.max(...percentages) : 0,
      lowestScore: percentages.length > 0 ? Math.min(...percentages) : 0,
      medianScore: percentages.length > 0 
        ? percentages.sort((a, b) => a - b)[Math.floor(percentages.length / 2)] 
        : 0,
      gradeDistribution: {
        A: gradedResults.filter((r) => r.grade === 'A').length,
        B: gradedResults.filter((r) => r.grade === 'B').length,
        C: gradedResults.filter((r) => r.grade === 'C').length,
        D: gradedResults.filter((r) => r.grade === 'D').length,
        F: gradedResults.filter((r) => r.grade === 'F').length
      },
      passRate: gradedResults.length > 0
        ? (gradedResults.filter((r) => r.percentage >= 60).length / gradedResults.length) * 100
        : 0
    };

    // Sort results by score (highest first)
    enrichedResults.sort((a, b) => b.percentage - a.percentage);

    logger.info('Retrieved exam results', { examId, count: enrichedResults.length });

    return successResponse(200, {
      examId,
      examTitle: exam.title,
      results: enrichedResults,
      statistics
    }, 'Exam results retrieved successfully');

  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return errorResponse(401, 'UNAUTHORIZED', 'Authentication required');
    }
    logger.error('Error getting exam results', { error });
    return errorResponse(500, 'INTERNAL_ERROR', 'Failed to get exam results');
  }
}
