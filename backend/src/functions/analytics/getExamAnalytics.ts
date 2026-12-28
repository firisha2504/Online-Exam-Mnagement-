/**
 * Get Exam Analytics Lambda Function
 * Returns comprehensive analytics for a specific exam
 */

import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { successResponse, errorResponse } from '../../utils/response.js';
import { examRepository } from '../../repositories/ExamRepository.js';
import { resultRepository } from '../../repositories/ResultRepository.js';
import { courseRepository } from '../../repositories/CourseRepository.js';
import { logger } from '../../utils/logger.js';

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    logger.info('Get exam analytics request', { pathParameters: event.pathParameters });

    // Get user from request context
    const userId = event.requestContext.authorizer?.claims?.sub;
    const userRole = event.requestContext.authorizer?.claims?.['custom:role'];

    if (!userId) {
      return errorResponse(401, 'UNAUTHORIZED', 'User not authenticated');
    }

    // Only instructors and admins can access analytics
    if (userRole !== 'INSTRUCTOR' && userRole !== 'ADMINISTRATOR') {
      return errorResponse(403, 'FORBIDDEN', 'Only instructors and administrators can access analytics');
    }

    const examId = event.pathParameters?.id;
    if (!examId) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Exam ID is required');
    }

    // Get exam details
    const exam = await examRepository.getExamById(examId);
    if (!exam) {
      return errorResponse(404, 'EXAM_NOT_FOUND', 'Exam not found');
    }

    // Get course to verify instructor access
    const course = await courseRepository.getCourseById(exam.courseId);
    if (!course) {
      return errorResponse(404, 'COURSE_NOT_FOUND', 'Course not found');
    }

    // For instructors, verify they own the course
    if (userRole === 'INSTRUCTOR' && course.instructorId !== userId) {
      return errorResponse(403, 'FORBIDDEN', 'Access denied');
    }

    // Get all results for this exam
    const resultsData = await resultRepository.getResultsByExam(examId);
    const results = resultsData.results;

    // Calculate statistics
    const totalSubmissions = results.length;
    const passCount = results.filter(r => r.result === 'PASS').length;
    const failCount = results.filter(r => r.result === 'FAIL').length;

    let averageScore = 0;
    let averagePercentage = 0;
    let highestScore = 0;
    let lowestScore = exam.totalMarks;

    if (results.length > 0) {
      const scores = results.map(r => r.obtainedMarks);
      const totalScore = scores.reduce((sum: number, score: number) => sum + score, 0);
      averageScore = totalScore / scores.length;
      averagePercentage = exam.totalMarks > 0 ? (averageScore / exam.totalMarks) * 100 : 0;
      highestScore = Math.max(...scores);
      lowestScore = Math.min(...scores);
    }

    const passRate = totalSubmissions > 0 ? (passCount / totalSubmissions) * 100 : 0;

    // Score distribution
    const scoreRanges = {
      excellent: results.filter(r => r.percentage >= 85).length,
      good: results.filter(r => r.percentage >= 70 && r.percentage < 85).length,
      average: results.filter(r => r.percentage >= 55 && r.percentage < 70).length,
      belowAverage: results.filter(r => r.percentage < 55).length
    };

    const analytics = {
      exam: {
        examId: exam.examId,
        title: exam.title,
        courseId: exam.courseId,
        courseName: course.courseName,
        totalMarks: exam.totalMarks,
        passingMarks: exam.passingMarks,
        durationMinutes: exam.durationMinutes,
        status: exam.status
      },
      statistics: {
        totalSubmissions,
        passCount,
        failCount,
        passRate: parseFloat(passRate.toFixed(2)),
        averageScore: parseFloat(averageScore.toFixed(2)),
        averagePercentage: parseFloat(averagePercentage.toFixed(2)),
        highestScore,
        lowestScore
      },
      scoreDistribution: scoreRanges,
      metadata: {
        generatedAt: new Date().toISOString(),
        dataPoints: totalSubmissions
      }
    };

    logger.info('Exam analytics retrieved successfully', { examId });

    return successResponse(200, analytics);
  } catch (error: any) {
    logger.error('Get exam analytics failed', error);
    return errorResponse(500, 'INTERNAL_ERROR', 'Failed to get exam analytics');
  }
}
