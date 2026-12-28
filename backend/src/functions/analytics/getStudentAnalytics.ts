/**
 * Get Student Analytics Lambda Function
 * Returns comprehensive analytics for a specific student
 */

import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { successResponse, errorResponse } from '../../utils/response.js';
import { enrollmentRepository } from '../../repositories/EnrollmentRepository.js';
import { resultRepository } from '../../repositories/ResultRepository.js';
import { courseRepository } from '../../repositories/CourseRepository.js';
import { logger } from '../../utils/logger.js';

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    logger.info('Get student analytics request', { pathParameters: event.pathParameters });

    // Get user from request context
    const userId = event.requestContext.authorizer?.claims?.sub;
    const userRole = event.requestContext.authorizer?.claims?.['custom:role'];

    if (!userId) {
      return errorResponse(401, 'UNAUTHORIZED', 'User not authenticated');
    }

    const studentId = event.pathParameters?.id;
    if (!studentId) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Student ID is required');
    }

    // Authorization: students can only view their own analytics
    if (userRole === 'STUDENT' && userId !== studentId) {
      return errorResponse(403, 'FORBIDDEN', 'Students can only view their own analytics');
    }

    // Get all enrollments for this student
    const enrollmentsData = await enrollmentRepository.getCoursesForStudent(studentId);
    const enrollments = enrollmentsData.enrollments;
    const activeEnrollments = enrollments.filter(e => e.enrollmentStatus === 'ACTIVE');

    // Get all results for this student
    const resultsData = await resultRepository.getResultsByStudent(studentId);
    const results = resultsData.results;

    // Calculate overall statistics
    const totalExamsAttempted = results.length;
    const passCount = results.filter(r => r.result === 'PASS').length;
    const failCount = results.filter(r => r.result === 'FAIL').length;

    let averagePercentage = 0;
    if (results.length > 0) {
      const totalPercentage = results.reduce((sum: number, r) => sum + r.percentage, 0);
      averagePercentage = totalPercentage / results.length;
    }

    // Get course-wise performance
    const coursePerformance = await Promise.all(
      activeEnrollments.map(async (enrollment) => {
        const course = await courseRepository.getCourseById(enrollment.courseId);
        if (!course) return null;

        // Filter results for this course
        const courseResults = results.filter(r => r.courseId === enrollment.courseId);

        const examsAttempted = courseResults.length;
        const examsPass = courseResults.filter(r => r.result === 'PASS').length;
        
        let courseAverage = 0;
        if (courseResults.length > 0) {
          const total = courseResults.reduce((sum: number, r) => sum + r.percentage, 0);
          courseAverage = total / courseResults.length;
        }

        return {
          courseId: course.courseId,
          courseName: course.courseName,
          courseCode: course.courseCode,
          examsAttempted,
          examsPass,
          averagePercentage: parseFloat(courseAverage.toFixed(2)),
          enrollmentDate: enrollment.enrolledAt
        };
      })
    );

    const validCoursePerformance = coursePerformance.filter((p): p is NonNullable<typeof p> => p !== null);

    // Performance trend (most recent 10 results)
    const recentResults = results.slice(0, 10).map(r => ({
      examId: r.examId,
      examTitle: r.examTitle,
      courseId: r.courseId,
      obtainedMarks: r.obtainedMarks,
      totalMarks: r.totalMarks,
      percentage: r.percentage,
      result: r.result,
      submittedAt: r.submittedAt
    }));

    const analytics = {
      student: {
        studentId
      },
      overall: {
        totalCoursesEnrolled: enrollments.length,
        activeEnrollments: activeEnrollments.length,
        totalExamsAttempted,
        passCount,
        failCount,
        passRate: totalExamsAttempted > 0 ? parseFloat(((passCount / totalExamsAttempted) * 100).toFixed(2)) : 0,
        averagePercentage: parseFloat(averagePercentage.toFixed(2))
      },
      coursePerformance: validCoursePerformance,
      recentResults,
      metadata: {
        generatedAt: new Date().toISOString(),
        dataPoints: totalExamsAttempted
      }
    };

    logger.info('Student analytics retrieved successfully', { studentId });

    return successResponse(200, analytics);
  } catch (error: any) {
    logger.error('Get student analytics failed', error);
    return errorResponse(500, 'INTERNAL_ERROR', 'Failed to get student analytics');
  }
}
