/**
 * Get Course Analytics Lambda Function
 * Returns comprehensive analytics for a specific course
 */

import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { successResponse, errorResponse } from '../../utils/response.js';
import { courseRepository } from '../../repositories/CourseRepository.js';
import { enrollmentRepository } from '../../repositories/EnrollmentRepository.js';
import { examRepository } from '../../repositories/ExamRepository.js';
import { resultRepository } from '../../repositories/ResultRepository.js';
import { logger } from '../../utils/logger.js';

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    logger.info('Get course analytics request', { pathParameters: event.pathParameters });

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

    const courseId = event.pathParameters?.id;
    if (!courseId) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Course ID is required');
    }

    // Get course details
    const course = await courseRepository.getCourseById(courseId);
    if (!course) {
      return errorResponse(404, 'COURSE_NOT_FOUND', 'Course not found');
    }

    // For instructors, verify they own the course
    if (userRole === 'INSTRUCTOR' && course.instructorId !== userId) {
      return errorResponse(403, 'FORBIDDEN', 'Access denied');
    }

    // Get enrollments
    const enrollmentsResult = await enrollmentRepository.getStudentsInCourse(courseId);
    const enrollments = enrollmentsResult.enrollments;
    const activeEnrollments = enrollments.filter(e => e.enrollmentStatus === 'ACTIVE');

    // Get all exams for this course
    const examsResult = await examRepository.getExamsByCourse(courseId);
    const exams = examsResult.exams;
    const publishedExams = exams.filter(e => e.isPublished);

    // Calculate exam statistics
    const examStats = await Promise.all(
      publishedExams.map(async (exam) => {
        // Get all results for this exam
        const resultsData = await resultRepository.getResultsByExam(exam.examId);
        const results = resultsData.results;
        
        const totalAttempts = results.length;
        const passCount = results.filter(r => r.result === 'PASS').length;
        const failCount = results.filter(r => r.result === 'FAIL').length;

        let averageScore = 0;
        let averagePercentage = 0;
        
        if (results.length > 0) {
          const totalScore = results.reduce((sum: number, r) => sum + r.obtainedMarks, 0);
          averageScore = totalScore / results.length;
          averagePercentage = exam.totalMarks > 0 ? (averageScore / exam.totalMarks) * 100 : 0;
        }

        return {
          examId: exam.examId,
          title: exam.title,
          totalMarks: exam.totalMarks,
          totalAttempts,
          passCount,
          failCount,
          passRate: totalAttempts > 0 ? parseFloat(((passCount / totalAttempts) * 100).toFixed(2)) : 0,
          averageScore: parseFloat(averageScore.toFixed(2)),
          averagePercentage: parseFloat(averagePercentage.toFixed(2))
        };
      })
    );

    // Calculate overall course performance
    const totalExamAttempts = examStats.reduce((sum: number, stat) => sum + stat.totalAttempts, 0);
    const overallPassCount = examStats.reduce((sum: number, stat) => sum + stat.passCount, 0);
    const overallFailCount = examStats.reduce((sum: number, stat) => sum + stat.failCount, 0);
    
    const overallPassRate = totalExamAttempts > 0 
      ? parseFloat(((overallPassCount / totalExamAttempts) * 100).toFixed(2))
      : 0;

    // Calculate student performance distribution
    const studentPerformance = await Promise.all(
      activeEnrollments.map(async (enrollment) => {
        // Get all results for this student in this course
        const studentResults = await Promise.all(
          publishedExams.map(async (exam) => {
            const result = await resultRepository.getResult(exam.examId, enrollment.studentId);
            return result;
          })
        );

        const validResults = studentResults.filter((r): r is NonNullable<typeof r> => r !== null);
        const examsCompleted = validResults.length;
        const examsPass = validResults.filter(r => r.result === 'PASS').length;
        
        let averagePercentage = 0;
        if (validResults.length > 0) {
          const percentages = validResults.map(r => r.percentage);
          averagePercentage = percentages.reduce((sum: number, p: number) => sum + p, 0) / percentages.length;
        }

        return {
          studentId: enrollment.studentId,
          examsCompleted,
          examsPass,
          averagePercentage: parseFloat(averagePercentage.toFixed(2))
        };
      })
    );

    // Calculate engagement metrics
    const studentsWithAttempts = studentPerformance.filter((s) => s.examsCompleted > 0).length;
    const engagementRate = activeEnrollments.length > 0 
      ? parseFloat(((studentsWithAttempts / activeEnrollments.length) * 100).toFixed(2))
      : 0;

    // Performance distribution
    const performanceDistribution = {
      excellent: studentPerformance.filter((s) => s.averagePercentage >= 85).length,
      good: studentPerformance.filter((s) => s.averagePercentage >= 70 && s.averagePercentage < 85).length,
      average: studentPerformance.filter((s) => s.averagePercentage >= 55 && s.averagePercentage < 70).length,
      belowAverage: studentPerformance.filter((s) => s.averagePercentage > 0 && s.averagePercentage < 55).length,
      noAttempts: studentPerformance.filter((s) => s.averagePercentage === 0).length
    };

    const analytics = {
      course: {
        courseId: course.courseId,
        name: course.courseName,
        code: course.courseCode,
        instructorId: course.instructorId
      },
      enrollment: {
        totalEnrollments: enrollments.length,
        activeEnrollments: activeEnrollments.length,
        droppedEnrollments: enrollments.filter(e => e.enrollmentStatus === 'DROPPED').length
      },
      exams: {
        totalExams: exams.length,
        publishedExams: publishedExams.length,
        draftExams: exams.filter((e) => e.status === 'DRAFT').length,
        examStatistics: examStats
      },
      performance: {
        totalExamAttempts,
        overallPassCount,
        overallFailCount,
        overallPassRate,
        engagementRate,
        performanceDistribution
      },
      topPerformers: studentPerformance
        .filter((s) => s.examsCompleted > 0)
        .sort((a, b) => b.averagePercentage - a.averagePercentage)
        .slice(0, 10)
        .map((s) => ({
          studentId: s.studentId,
          averagePercentage: s.averagePercentage,
          examsCompleted: s.examsCompleted
        })),
      metadata: {
        generatedAt: new Date().toISOString()
      }
    };

    logger.info('Course analytics retrieved successfully', { courseId });

    return successResponse(200, analytics);
  } catch (error: any) {
    logger.error('Get course analytics failed', error);
    return errorResponse(500, 'INTERNAL_ERROR', 'Failed to get course analytics');
  }
}
