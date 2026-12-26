import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { successResponse, errorResponse } from '../../utils/response';
import { authMiddleware } from '../../middleware/authMiddleware';
import { roleMiddleware } from '../../middleware/roleMiddleware';
import { UserRepository } from '../../repositories/UserRepository';
import { CourseRepository } from '../../repositories/CourseRepository';
import { ExamRepository } from '../../repositories/ExamRepository';
import { ResultRepository } from '../../repositories/ResultRepository';
import { EnrollmentRepository } from '../../repositories/EnrollmentRepository';
import { AttemptRepository } from '../../repositories/AttemptRepository';

const userRepo = new UserRepository();
const courseRepo = new CourseRepository();
const examRepo = new ExamRepository();
const resultRepo = new ResultRepository();
const enrollmentRepo = new EnrollmentRepository();
const attemptRepo = new AttemptRepository();

/**
 * Get system-wide analytics
 * GET /analytics/system
 * Roles: Admin only
 */
export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    // Authentication
    const authResult = await authMiddleware(event);
    if (!authResult.success || !authResult.user) {
      return errorResponse(401, authResult.error || 'Unauthorized');
    }

    // Authorization - Admin only
    const roleCheck = roleMiddleware(['admin']);
    const roleResult = await roleCheck(event);
    if (roleResult.statusCode !== 200) {
      return roleResult;
    }

    // Get time range from query params (default: all time)
    const timeRange = event.queryStringParameters?.timeRange || 'all'; // all, month, week
    const now = new Date();
    let startDate: Date | null = null;

    if (timeRange === 'month') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    } else if (timeRange === 'week') {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    }

    // Get all users
    const allUsers = await userRepo.getAllUsers();
    const students = allUsers.filter(u => u.role === 'student');
    const instructors = allUsers.filter(u => u.role === 'instructor');
    const admins = allUsers.filter(u => u.role === 'admin');
    const activeUsers = allUsers.filter(u => u.status === 'ACTIVE');

    // Get all courses
    const allCourses = await courseRepo.getAllCourses();
    const activeCourses = allCourses.filter(c => c.status === 'ACTIVE');

    // Get all enrollments
    const allEnrollments = await enrollmentRepo.getAllEnrollments();
    const activeEnrollments = allEnrollments.filter(e => e.status === 'ACTIVE');

    // Get all exams
    const allExams = await examRepo.getAllExams();
    const publishedExams = allExams.filter(e => e.status === 'PUBLISHED');
    const draftExams = allExams.filter(e => e.status === 'DRAFT');

    // Get all attempts
    const allAttempts = await attemptRepo.getAllAttempts();
    const completedAttempts = allAttempts.filter(
      a => a.status === 'SUBMITTED' || a.status === 'AUTO_SUBMITTED'
    );
    const inProgressAttempts = allAttempts.filter(a => a.status === 'IN_PROGRESS');

    // Apply time filter to attempts if needed
    let filteredAttempts = completedAttempts;
    if (startDate) {
      filteredAttempts = completedAttempts.filter(a => 
        a.submittedAt && new Date(a.submittedAt) >= startDate!
      );
    }

    // Get all results
    const allResults = await resultRepo.getAllResults();
    const passedResults = allResults.filter(r => r.result === 'PASS');
    const failedResults = allResults.filter(r => r.result === 'FAIL');

    // Apply time filter to results if needed
    let filteredResults = allResults;
    if (startDate) {
      filteredResults = allResults.filter(r => 
        r.completedAt && new Date(r.completedAt) >= startDate!
      );
    }

    // Calculate engagement metrics
    const totalActiveStudents = students.filter(s => s.status === 'ACTIVE').length;
    const studentsWithEnrollments = new Set(activeEnrollments.map(e => e.studentId)).size;
    const studentsWithAttempts = new Set(allAttempts.map(a => a.studentId)).size;

    const enrollmentRate = totalActiveStudents > 0 
      ? parseFloat(((studentsWithEnrollments / totalActiveStudents) * 100).toFixed(2))
      : 0;

    const participationRate = totalActiveStudents > 0
      ? parseFloat(((studentsWithAttempts / totalActiveStudents) * 100).toFixed(2))
      : 0;

    // Calculate performance metrics
    const overallPassRate = filteredResults.length > 0
      ? parseFloat(((filteredResults.filter(r => r.result === 'PASS').length / filteredResults.length) * 100).toFixed(2))
      : 0;

    let averageScore = 0;
    if (filteredResults.length > 0) {
      const totalPercentage = filteredResults.reduce((sum, r) => sum + r.percentage, 0);
      averageScore = parseFloat((totalPercentage / filteredResults.length).toFixed(2));
    }

    // Grade distribution
    const gradeDistribution: Record<string, number> = {
      'A+': 0, 'A': 0, 'B+': 0, 'B': 0, 'C+': 0, 'C': 0, 'D': 0, 'F': 0
    };

    filteredResults.forEach(result => {
      if (result.grade) {
        gradeDistribution[result.grade] = (gradeDistribution[result.grade] || 0) + 1;
      }
    });

    // Top performing courses
    const coursePerformance = await Promise.all(
      activeCourses.map(async (course) => {
        const courseExams = allExams.filter(e => e.courseId === course.courseId && e.status === 'PUBLISHED');
        const courseResults = await Promise.all(
          courseExams.map(e => resultRepo.getResultsByExam(e.examId))
        );
        const flatResults = courseResults.flat();

        let averagePercentage = 0;
        if (flatResults.length > 0) {
          averagePercentage = flatResults.reduce((sum, r) => sum + r.percentage, 0) / flatResults.length;
        }

        return {
          courseId: course.courseId,
          courseName: course.name,
          courseCode: course.code,
          totalExams: courseExams.length,
          totalResults: flatResults.length,
          averagePercentage: parseFloat(averagePercentage.toFixed(2))
        };
      })
    );

    const topCourses = coursePerformance
      .filter(c => c.totalResults > 0)
      .sort((a, b) => b.averagePercentage - a.averagePercentage)
      .slice(0, 5);

    // Activity trends (last 30 days by day)
    const activityTrend = [];
    for (let i = 29; i >= 0; i--) {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const dateStr = date.toISOString().split('T')[0];
      
      const dayAttempts = completedAttempts.filter(a => {
        if (!a.submittedAt) return false;
        const attemptDate = new Date(a.submittedAt).toISOString().split('T')[0];
        return attemptDate === dateStr;
      }).length;

      activityTrend.push({
        date: dateStr,
        attempts: dayAttempts
      });
    }

    const analytics = {
      overview: {
        totalUsers: allUsers.length,
        activeUsers: activeUsers.length,
        students: students.length,
        instructors: instructors.length,
        admins: admins.length,
        totalCourses: allCourses.length,
        activeCourses: activeCourses.length,
        totalExams: allExams.length,
        publishedExams: publishedExams.length,
        draftExams: draftExams.length,
        totalEnrollments: allEnrollments.length,
        activeEnrollments: activeEnrollments.length
      },
      examActivity: {
        totalAttempts: allAttempts.length,
        completedAttempts: completedAttempts.length,
        inProgressAttempts: inProgressAttempts.length,
        recentAttempts: filteredAttempts.length,
        totalResults: allResults.length,
        recentResults: filteredResults.length
      },
      engagement: {
        enrollmentRate,
        participationRate,
        studentsWithEnrollments,
        studentsWithAttempts,
        averageEnrollmentsPerStudent: totalActiveStudents > 0 
          ? parseFloat((activeEnrollments.length / totalActiveStudents).toFixed(2))
          : 0
      },
      performance: {
        overallPassRate,
        averageScore,
        totalPassed: passedResults.length,
        totalFailed: failedResults.length,
        gradeDistribution
      },
      topPerformingCourses: topCourses,
      activityTrend,
      metadata: {
        generatedAt: new Date().toISOString(),
        timeRange,
        startDate: startDate?.toISOString() || null,
        endDate: now.toISOString()
      }
    };

    return successResponse(analytics);
  } catch (error) {
    console.error('Error getting system analytics:', error);
    return errorResponse(500, 'Failed to get system analytics');
  }
};
