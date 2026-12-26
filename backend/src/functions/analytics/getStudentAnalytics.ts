import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { successResponse, errorResponse } from '../../utils/response';
import { authMiddleware } from '../../middleware/authMiddleware';
import { EnrollmentRepository } from '../../repositories/EnrollmentRepository';
import { ResultRepository } from '../../repositories/ResultRepository';
import { CourseRepository } from '../../repositories/CourseRepository';
import { ExamRepository } from '../../repositories/ExamRepository';

const enrollmentRepo = new EnrollmentRepository();
const resultRepo = new ResultRepository();
const courseRepo = new CourseRepository();
const examRepo = new ExamRepository();

/**
 * Get analytics for a specific student
 * GET /analytics/students/{studentId}
 * Roles: Student (own data), Instructor (their course students), Admin
 */
export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    // Authentication
    const authResult = await authMiddleware(event);
    if (!authResult.success || !authResult.user) {
      return errorResponse(401, authResult.error || 'Unauthorized');
    }

    const studentId = event.pathParameters?.studentId;
    if (!studentId) {
      return errorResponse(400, 'Student ID is required');
    }

    // Authorization check
    if (authResult.user.role === 'student' && authResult.user.userId !== studentId) {
      return errorResponse(403, 'Students can only view their own analytics');
    }

    // Get all enrollments for this student
    const enrollments = await enrollmentRepo.getEnrollmentsByStudent(studentId);
    const activeEnrollments = enrollments.filter(e => e.status === 'ACTIVE');

    // Get detailed course performance
    const coursePerformance = await Promise.all(
      activeEnrollments.map(async (enrollment) => {
        const course = await courseRepo.getById(enrollment.courseId);
        if (!course) return null;

        // For instructors, only show courses they teach
        if (authResult.user.role === 'instructor' && course.instructorId !== authResult.user.userId) {
          return null;
        }

        // Get all exams for this course
        const exams = await examRepo.getExamsByCourse(enrollment.courseId);
        const publishedExams = exams.filter(e => e.status === 'PUBLISHED');

        // Get results for this student in this course
        const results = await Promise.all(
          publishedExams.map(exam => resultRepo.getByExamAndStudent(exam.examId, studentId))
        );

        const validResults = results.filter(r => r !== null);
        const examsCompleted = validResults.length;
        const examsPass = validResults.filter(r => r!.result === 'PASS').length;
        const examsFail = validResults.filter(r => r!.result === 'FAIL').length;

        let averagePercentage = 0;
        let totalMarksObtained = 0;
        let totalMarksPossible = 0;

        if (validResults.length > 0) {
          totalMarksObtained = validResults.reduce((sum, r) => sum + r!.obtainedMarks, 0);
          totalMarksPossible = validResults.reduce((sum, r) => sum + r!.totalMarks, 0);
          
          const percentages = validResults.map(r => r!.percentage);
          averagePercentage = percentages.reduce((sum, p) => sum + p, 0) / percentages.length;
        }

        // Get exam details
        const examDetails = validResults.map(result => {
          const exam = publishedExams.find(e => e.examId === result!.examId);
          return {
            examId: result!.examId,
            examTitle: exam?.title || 'Unknown',
            obtainedMarks: result!.obtainedMarks,
            totalMarks: result!.totalMarks,
            percentage: result!.percentage,
            grade: result!.grade,
            result: result!.result,
            completedAt: result!.completedAt,
            released: result!.released
          };
        }).sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());

        return {
          courseId: course.courseId,
          courseName: course.name,
          courseCode: course.code,
          totalExams: publishedExams.length,
          examsCompleted,
          examsPass,
          examsFail,
          examsPending: publishedExams.length - examsCompleted,
          averagePercentage: parseFloat(averagePercentage.toFixed(2)),
          totalMarksObtained,
          totalMarksPossible,
          examDetails,
          enrolledAt: enrollment.enrolledAt
        };
      })
    );

    const validCoursePerformance = coursePerformance.filter(c => c !== null);

    // Calculate overall statistics
    const totalCourses = validCoursePerformance.length;
    const totalExamsAvailable = validCoursePerformance.reduce((sum, c) => sum + c!.totalExams, 0);
    const totalExamsCompleted = validCoursePerformance.reduce((sum, c) => sum + c!.examsCompleted, 0);
    const totalExamsPass = validCoursePerformance.reduce((sum, c) => sum + c!.examsPass, 0);
    const totalExamsFail = validCoursePerformance.reduce((sum, c) => sum + c!.examsFail, 0);

    let overallAverage = 0;
    if (validCoursePerformance.length > 0) {
      const courseAverages = validCoursePerformance
        .map(c => c!.averagePercentage)
        .filter(avg => avg > 0);
      
      if (courseAverages.length > 0) {
        overallAverage = courseAverages.reduce((sum, avg) => sum + avg, 0) / courseAverages.length;
      }
    }

    const completionRate = totalExamsAvailable > 0 
      ? parseFloat(((totalExamsCompleted / totalExamsAvailable) * 100).toFixed(2))
      : 0;

    const passRate = totalExamsCompleted > 0
      ? parseFloat(((totalExamsPass / totalExamsCompleted) * 100).toFixed(2))
      : 0;

    // Get recent results (last 10 across all courses)
    const allExamDetails = validCoursePerformance
      .flatMap(c => c!.examDetails)
      .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())
      .slice(0, 10);

    // Calculate performance trend (last 5 exams)
    const recentExams = allExamDetails.slice(0, 5);
    const trend = recentExams.length >= 2 
      ? recentExams[0].percentage - recentExams[recentExams.length - 1].percentage
      : 0;

    const trendDirection = trend > 5 ? 'IMPROVING' : trend < -5 ? 'DECLINING' : 'STABLE';

    // Grade distribution
    const gradeDistribution: Record<string, number> = {
      'A+': 0, 'A': 0, 'B+': 0, 'B': 0, 'C+': 0, 'C': 0, 'D': 0, 'F': 0
    };

    allExamDetails.forEach(exam => {
      if (exam.grade) {
        gradeDistribution[exam.grade] = (gradeDistribution[exam.grade] || 0) + 1;
      }
    });

    const analytics = {
      student: {
        studentId
      },
      overview: {
        totalCourses,
        activeCourses: activeEnrollments.length,
        totalExamsAvailable,
        totalExamsCompleted,
        totalExamsPass,
        totalExamsFail,
        examsPending: totalExamsAvailable - totalExamsCompleted,
        completionRate,
        passRate,
        overallAverage: parseFloat(overallAverage.toFixed(2))
      },
      performance: {
        trend: trendDirection,
        trendValue: parseFloat(trend.toFixed(2)),
        gradeDistribution,
        recentResults: allExamDetails
      },
      coursePerformance: validCoursePerformance,
      strengths: validCoursePerformance
        .filter(c => c!.averagePercentage >= 70)
        .sort((a, b) => b!.averagePercentage - a!.averagePercentage)
        .slice(0, 3)
        .map(c => ({
          courseId: c!.courseId,
          courseName: c!.courseName,
          averagePercentage: c!.averagePercentage
        })),
      areasForImprovement: validCoursePerformance
        .filter(c => c!.averagePercentage > 0 && c!.averagePercentage < 70)
        .sort((a, b) => a!.averagePercentage - b!.averagePercentage)
        .slice(0, 3)
        .map(c => ({
          courseId: c!.courseId,
          courseName: c!.courseName,
          averagePercentage: c!.averagePercentage
        })),
      metadata: {
        generatedAt: new Date().toISOString(),
        dataPoints: totalExamsCompleted
      }
    };

    return successResponse(analytics);
  } catch (error) {
    console.error('Error getting student analytics:', error);
    return errorResponse(500, 'Failed to get student analytics');
  }
};
