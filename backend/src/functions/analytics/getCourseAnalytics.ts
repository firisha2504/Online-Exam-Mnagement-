import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { successResponse, errorResponse } from '../../utils/response';
import { authMiddleware } from '../../middleware/authMiddleware';
import { roleMiddleware } from '../../middleware/roleMiddleware';
import { CourseRepository } from '../../repositories/CourseRepository';
import { EnrollmentRepository } from '../../repositories/EnrollmentRepository';
import { ExamRepository } from '../../repositories/ExamRepository';
import { ResultRepository } from '../../repositories/ResultRepository';

const courseRepo = new CourseRepository();
const enrollmentRepo = new EnrollmentRepository();
const examRepo = new ExamRepository();
const resultRepo = new ResultRepository();

/**
 * Get analytics for a specific course
 * GET /analytics/courses/{courseId}
 * Roles: Instructor, Admin
 */
export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    // Authentication
    const authResult = await authMiddleware(event);
    if (!authResult.success || !authResult.user) {
      return errorResponse(401, authResult.error || 'Unauthorized');
    }

    // Authorization - Instructor or Admin only
    const roleCheck = roleMiddleware(['instructor', 'admin']);
    const roleResult = await roleCheck(event);
    if (roleResult.statusCode !== 200) {
      return roleResult;
    }

    const courseId = event.pathParameters?.courseId;
    if (!courseId) {
      return errorResponse(400, 'Course ID is required');
    }

    // Get course details
    const course = await courseRepo.getById(courseId);
    if (!course) {
      return errorResponse(404, 'Course not found');
    }

    // For instructors, verify they own the course
    if (authResult.user.role === 'instructor' && course.instructorId !== authResult.user.userId) {
      return errorResponse(403, 'Access denied');
    }

    // Get enrollments
    const enrollments = await enrollmentRepo.getEnrollmentsByCourse(courseId);
    const activeEnrollments = enrollments.filter(e => e.status === 'ACTIVE');

    // Get all exams for this course
    const exams = await examRepo.getExamsByCourse(courseId);
    const publishedExams = exams.filter(e => e.status === 'PUBLISHED');

    // Calculate exam statistics
    const examStats = await Promise.all(
      publishedExams.map(async (exam) => {
        // Get all results for this exam
        const results = await resultRepo.getResultsByExam(exam.examId);
        
        const totalAttempts = results.length;
        const passCount = results.filter(r => r.result === 'PASS').length;
        const failCount = results.filter(r => r.result === 'FAIL').length;

        let averageScore = 0;
        let averagePercentage = 0;
        
        if (results.length > 0) {
          const totalScore = results.reduce((sum, r) => sum + r.obtainedMarks, 0);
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
    const totalExamAttempts = examStats.reduce((sum, stat) => sum + stat.totalAttempts, 0);
    const overallPassCount = examStats.reduce((sum, stat) => sum + stat.passCount, 0);
    const overallFailCount = examStats.reduce((sum, stat) => sum + stat.failCount, 0);
    
    const overallPassRate = totalExamAttempts > 0 
      ? parseFloat(((overallPassCount / totalExamAttempts) * 100).toFixed(2))
      : 0;

    // Calculate student performance distribution
    const studentPerformance = await Promise.all(
      activeEnrollments.map(async (enrollment) => {
        // Get all results for this student in this course
        const studentResults = await Promise.all(
          publishedExams.map(exam => resultRepo.getByExamAndStudent(exam.examId, enrollment.studentId))
        );

        const validResults = studentResults.filter(r => r !== null);
        const examsCompleted = validResults.length;
        const examsPass = validResults.filter(r => r!.result === 'PASS').length;
        
        let averagePercentage = 0;
        if (validResults.length > 0) {
          const percentages = validResults.map(r => r!.percentage);
          averagePercentage = percentages.reduce((sum, p) => sum + p, 0) / percentages.length;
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
    const studentsWithAttempts = studentPerformance.filter(s => s.examsCompleted > 0).length;
    const engagementRate = activeEnrollments.length > 0 
      ? parseFloat(((studentsWithAttempts / activeEnrollments.length) * 100).toFixed(2))
      : 0;

    // Performance distribution
    const performanceDistribution = {
      excellent: studentPerformance.filter(s => s.averagePercentage >= 85).length, // 85-100%
      good: studentPerformance.filter(s => s.averagePercentage >= 70 && s.averagePercentage < 85).length, // 70-84%
      average: studentPerformance.filter(s => s.averagePercentage >= 55 && s.averagePercentage < 70).length, // 55-69%
      belowAverage: studentPerformance.filter(s => s.averagePercentage > 0 && s.averagePercentage < 55).length, // 1-54%
      noAttempts: studentPerformance.filter(s => s.averagePercentage === 0).length
    };

    const analytics = {
      course: {
        courseId: course.courseId,
        name: course.name,
        code: course.code,
        instructorId: course.instructorId
      },
      enrollment: {
        totalEnrollments: enrollments.length,
        activeEnrollments: activeEnrollments.length,
        droppedEnrollments: enrollments.length - activeEnrollments.length
      },
      exams: {
        totalExams: exams.length,
        publishedExams: publishedExams.length,
        draftExams: exams.filter(e => e.status === 'DRAFT').length,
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
        .filter(s => s.examsCompleted > 0)
        .sort((a, b) => b.averagePercentage - a.averagePercentage)
        .slice(0, 10)
        .map(s => ({
          studentId: s.studentId,
          averagePercentage: s.averagePercentage,
          examsCompleted: s.examsCompleted
        })),
      metadata: {
        generatedAt: new Date().toISOString(),
        academicYear: course.academicYear,
        semester: course.semester
      }
    };

    return successResponse(analytics);
  } catch (error) {
    console.error('Error getting course analytics:', error);
    return errorResponse(500, 'Failed to get course analytics');
  }
};
