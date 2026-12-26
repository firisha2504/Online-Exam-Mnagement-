import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { successResponse, errorResponse } from '../../utils/response';
import { authMiddleware } from '../../middleware/authMiddleware';
import { roleMiddleware } from '../../middleware/roleMiddleware';
import { ExamRepository } from '../../repositories/ExamRepository';
import { AttemptRepository } from '../../repositories/AttemptRepository';
import { ResultRepository } from '../../repositories/ResultRepository';
import { QuestionRepository } from '../../repositories/QuestionRepository';

const examRepo = new ExamRepository();
const attemptRepo = new AttemptRepository();
const resultRepo = new ResultRepository();
const questionRepo = new QuestionRepository();

/**
 * Get detailed analytics for a specific exam
 * GET /analytics/exams/{examId}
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

    const examId = event.pathParameters?.examId;
    if (!examId) {
      return errorResponse(400, 'Exam ID is required');
    }

    // Get exam details
    const exam = await examRepo.getById(examId);
    if (!exam) {
      return errorResponse(404, 'Exam not found');
    }

    // For instructors, verify they own the course
    if (authResult.user.role === 'instructor' && exam.instructorId !== authResult.user.userId) {
      return errorResponse(403, 'Access denied');
    }

    // Get all attempts for this exam
    const attempts = await attemptRepo.getAttemptsByExam(examId);

    // Get all questions for this exam
    const questions = await questionRepo.getQuestionsByExam(examId);

    // Calculate overall statistics
    const totalAttempts = attempts.length;
    const submittedAttempts = attempts.filter(a => a.status === 'SUBMITTED' || a.status === 'AUTO_SUBMITTED');
    const completedCount = submittedAttempts.length;

    // Get results for completed attempts
    const results = await Promise.all(
      submittedAttempts.map(a => resultRepo.getByAttempt(a.attemptId))
    );
    const validResults = results.filter(r => r !== null);

    // Calculate score statistics
    let averageScore = 0;
    let highestScore = 0;
    let lowestScore = exam.totalMarks;
    let passCount = 0;
    let failCount = 0;

    if (validResults.length > 0) {
      const scores = validResults.map(r => r!.obtainedMarks);
      averageScore = scores.reduce((sum, score) => sum + score, 0) / scores.length;
      highestScore = Math.max(...scores);
      lowestScore = Math.min(...scores);
      passCount = validResults.filter(r => r!.result === 'PASS').length;
      failCount = validResults.filter(r => r!.result === 'FAIL').length;
    }

    const averagePercentage = exam.totalMarks > 0 ? (averageScore / exam.totalMarks) * 100 : 0;
    const passRate = completedCount > 0 ? (passCount / completedCount) * 100 : 0;

    // Calculate grade distribution
    const gradeDistribution = {
      'A+': 0,
      'A': 0,
      'B+': 0,
      'B': 0,
      'C+': 0,
      'C': 0,
      'D': 0,
      'F': 0
    };

    validResults.forEach(result => {
      if (result && result.grade) {
        gradeDistribution[result.grade as keyof typeof gradeDistribution]++;
      }
    });

    // Calculate question-level statistics
    const questionStats = await Promise.all(
      questions.map(async (question) => {
        // Get all answers for this question from submitted attempts
        const questionAnswers = await Promise.all(
          submittedAttempts.map(async (attempt) => {
            const answers = await attemptRepo.getAnswersByAttempt(attempt.attemptId);
            return answers.find(a => a.questionId === question.questionId);
          })
        );

        const validAnswers = questionAnswers.filter(a => a !== undefined);
        const totalAnswered = validAnswers.length;
        
        // For auto-gradable questions, calculate correctness
        let correctCount = 0;
        let incorrectCount = 0;
        let averageMarks = 0;

        if (question.questionType === 'MCQ' || question.questionType === 'TRUE_FALSE') {
          validAnswers.forEach(answer => {
            if (answer!.marksAwarded === question.marks) {
              correctCount++;
            } else {
              incorrectCount++;
            }
          });
        }

        // Calculate average marks for this question
        const marksArray = validAnswers
          .filter(a => a!.marksAwarded !== undefined)
          .map(a => a!.marksAwarded!);
        
        if (marksArray.length > 0) {
          averageMarks = marksArray.reduce((sum, marks) => sum + marks, 0) / marksArray.length;
        }

        const difficultyIndex = question.marks > 0 ? (averageMarks / question.marks) : 0;

        return {
          questionId: question.questionId,
          questionText: question.questionText,
          questionType: question.questionType,
          marks: question.marks,
          totalAnswered,
          correctCount,
          incorrectCount,
          averageMarks: parseFloat(averageMarks.toFixed(2)),
          difficultyIndex: parseFloat(difficultyIndex.toFixed(2)), // Higher = easier
          successRate: totalAnswered > 0 ? parseFloat(((correctCount / totalAnswered) * 100).toFixed(2)) : 0
        };
      })
    );

    // Calculate time statistics
    const completionTimes = submittedAttempts
      .filter(a => a.submittedAt && a.startedAt)
      .map(a => {
        const start = new Date(a.startedAt!).getTime();
        const end = new Date(a.submittedAt!).getTime();
        return (end - start) / 1000 / 60; // Convert to minutes
      });

    let averageTime = 0;
    if (completionTimes.length > 0) {
      averageTime = completionTimes.reduce((sum, time) => sum + time, 0) / completionTimes.length;
    }

    // Prepare response
    const analytics = {
      exam: {
        examId: exam.examId,
        title: exam.title,
        totalMarks: exam.totalMarks,
        passingMarks: exam.passingMarks,
        duration: exam.duration,
        totalQuestions: questions.length
      },
      participation: {
        totalAttempts,
        completedCount,
        inProgressCount: totalAttempts - completedCount,
        completionRate: totalAttempts > 0 ? parseFloat(((completedCount / totalAttempts) * 100).toFixed(2)) : 0
      },
      performance: {
        averageScore: parseFloat(averageScore.toFixed(2)),
        averagePercentage: parseFloat(averagePercentage.toFixed(2)),
        highestScore,
        lowestScore,
        passCount,
        failCount,
        passRate: parseFloat(passRate.toFixed(2))
      },
      gradeDistribution,
      timeStatistics: {
        averageCompletionTime: parseFloat(averageTime.toFixed(2)), // in minutes
        allocatedTime: exam.duration
      },
      questionAnalytics: questionStats.sort((a, b) => a.difficultyIndex - b.difficultyIndex), // Sort by difficulty (hardest first)
      metadata: {
        generatedAt: new Date().toISOString(),
        dataPoints: completedCount
      }
    };

    return successResponse(analytics);
  } catch (error) {
    console.error('Error getting exam analytics:', error);
    return errorResponse(500, 'Failed to get exam analytics');
  }
};
