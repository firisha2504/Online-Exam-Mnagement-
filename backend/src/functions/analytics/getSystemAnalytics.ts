/**
 * Get System Analytics Lambda Function
 * Returns system-wide analytics (Admin only)
 */

import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { successResponse, errorResponse } from '../../utils/response.js';
import { userRepository } from '../../repositories/UserRepository.js';
import { courseRepository } from '../../repositories/CourseRepository.js';
import { examRepository } from '../../repositories/ExamRepository.js';
import { logger } from '../../utils/logger.js';

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    logger.info('Get system analytics request');

    // Get user from request context
    const userId = event.requestContext.authorizer?.claims?.sub;
    const userRole = event.requestContext.authorizer?.claims?.['custom:role'];

    if (!userId) {
      return errorResponse(401, 'UNAUTHORIZED', 'User not authenticated');
    }

    // Only administrators can access system analytics
    if (userRole !== 'ADMINISTRATOR') {
      return errorResponse(403, 'FORBIDDEN', 'Only administrators can access system analytics');
    }

    // Get all users
    const usersData = await userRepository.getAllUsers();
    const users = usersData.users;

    // Count by role
    const usersByRole = {
      students: users.filter(u => u.role === 'STUDENT').length,
      instructors: users.filter(u => u.role === 'INSTRUCTOR').length,
      administrators: users.filter(u => u.role === 'ADMINISTRATOR').length
    };

    // Get all courses
    const coursesData = await courseRepository.getAllCourses();
    const courses = coursesData.courses;

    // Course statistics
    const activeCourses = courses.filter(c => c.isActive).length;
    const inactiveCourses = courses.filter(c => !c.isActive).length;

    // Get instructors with courses
    const instructorsWithCourses = new Set(courses.map(c => c.instructorId)).size;

    // Calculate average enrollments per course
    const totalEnrollments = courses.reduce((sum: number, c) => sum + (c.enrolledStudents || 0), 0);
    const avgEnrollmentsPerCourse = courses.length > 0 ? totalEnrollments / courses.length : 0;

    // Get exam statistics (sample from first few courses to avoid performance issues)
    const sampleCourses = courses.slice(0, 50);
    let totalExams = 0;
    let publishedExams = 0;

    for (const course of sampleCourses) {
      const examsData = await examRepository.getExamsByCourse(course.courseId);
      const exams = examsData.exams;
      totalExams += exams.length;
      publishedExams += exams.filter(e => e.isPublished).length;
    }

    const analytics = {
      users: {
        total: users.length,
        byRole: usersByRole,
        activeUsers: users.filter(u => u.isActive).length
      },
      courses: {
        total: courses.length,
        active: activeCourses,
        inactive: inactiveCourses,
        instructorsWithCourses,
        averageEnrollments: parseFloat(avgEnrollmentsPerCourse.toFixed(2))
      },
      exams: {
        totalSampled: totalExams,
        publishedSampled: publishedExams,
        note: `Statistics based on sample of ${sampleCourses.length} courses`
      },
      metadata: {
        generatedAt: new Date().toISOString(),
        generatedBy: userId
      }
    };

    logger.info('System analytics retrieved successfully');

    return successResponse(200, analytics);
  } catch (error: any) {
    logger.error('Get system analytics failed', error);
    return errorResponse(500, 'INTERNAL_ERROR', 'Failed to get system analytics');
  }
}
