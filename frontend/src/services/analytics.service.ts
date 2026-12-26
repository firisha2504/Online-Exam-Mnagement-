import api from './api';

export interface ExamAnalytics {
  exam: {
    examId: string;
    title: string;
    totalMarks: number;
    passingMarks: number;
    duration: number;
    totalQuestions: number;
  };
  participation: {
    totalAttempts: number;
    completedCount: number;
    inProgressCount: number;
    completionRate: number;
  };
  performance: {
    averageScore: number;
    averagePercentage: number;
    highestScore: number;
    lowestScore: number;
    passCount: number;
    failCount: number;
    passRate: number;
  };
  gradeDistribution: Record<string, number>;
  timeStatistics: {
    averageCompletionTime: number;
    allocatedTime: number;
  };
  questionAnalytics: Array<{
    questionId: string;
    questionText: string;
    questionType: string;
    marks: number;
    totalAnswered: number;
    correctCount: number;
    incorrectCount: number;
    averageMarks: number;
    difficultyIndex: number;
    successRate: number;
  }>;
  metadata: {
    generatedAt: string;
    dataPoints: number;
  };
}

export interface CourseAnalytics {
  course: {
    courseId: string;
    name: string;
    code: string;
    instructorId: string;
  };
  enrollment: {
    totalEnrollments: number;
    activeEnrollments: number;
    droppedEnrollments: number;
  };
  exams: {
    totalExams: number;
    publishedExams: number;
    draftExams: number;
    examStatistics: Array<{
      examId: string;
      title: string;
      totalMarks: number;
      totalAttempts: number;
      passCount: number;
      failCount: number;
      passRate: number;
      averageScore: number;
      averagePercentage: number;
    }>;
  };
  performance: {
    totalExamAttempts: number;
    overallPassCount: number;
    overallFailCount: number;
    overallPassRate: number;
    engagementRate: number;
    performanceDistribution: {
      excellent: number;
      good: number;
      average: number;
      belowAverage: number;
      noAttempts: number;
    };
  };
  topPerformers: Array<{
    studentId: string;
    averagePercentage: number;
    examsCompleted: number;
  }>;
  metadata: {
    generatedAt: string;
    academicYear: string;
    semester: string;
  };
}

export interface StudentAnalytics {
  student: {
    studentId: string;
  };
  overview: {
    totalCourses: number;
    activeCourses: number;
    totalExamsAvailable: number;
    totalExamsCompleted: number;
    totalExamsPass: number;
    totalExamsFail: number;
    examsPending: number;
    completionRate: number;
    passRate: number;
    overallAverage: number;
  };
  performance: {
    trend: 'IMPROVING' | 'DECLINING' | 'STABLE';
    trendValue: number;
    gradeDistribution: Record<string, number>;
    recentResults: Array<{
      examId: string;
      examTitle: string;
      obtainedMarks: number;
      totalMarks: number;
      percentage: number;
      grade: string;
      result: string;
      completedAt: string;
      released: boolean;
    }>;
  };
  coursePerformance: Array<{
    courseId: string;
    courseName: string;
    courseCode: string;
    totalExams: number;
    examsCompleted: number;
    examsPass: number;
    examsFail: number;
    examsPending: number;
    averagePercentage: number;
    totalMarksObtained: number;
    totalMarksPossible: number;
    examDetails: Array<any>;
    enrolledAt: string;
  }>;
  strengths: Array<{
    courseId: string;
    courseName: string;
    averagePercentage: number;
  }>;
  areasForImprovement: Array<{
    courseId: string;
    courseName: string;
    averagePercentage: number;
  }>;
  metadata: {
    generatedAt: string;
    dataPoints: number;
  };
}

export interface SystemAnalytics {
  overview: {
    totalUsers: number;
    activeUsers: number;
    students: number;
    instructors: number;
    admins: number;
    totalCourses: number;
    activeCourses: number;
    totalExams: number;
    publishedExams: number;
    draftExams: number;
    totalEnrollments: number;
    activeEnrollments: number;
  };
  examActivity: {
    totalAttempts: number;
    completedAttempts: number;
    inProgressAttempts: number;
    recentAttempts: number;
    totalResults: number;
    recentResults: number;
  };
  engagement: {
    enrollmentRate: number;
    participationRate: number;
    studentsWithEnrollments: number;
    studentsWithAttempts: number;
    averageEnrollmentsPerStudent: number;
  };
  performance: {
    overallPassRate: number;
    averageScore: number;
    totalPassed: number;
    totalFailed: number;
    gradeDistribution: Record<string, number>;
  };
  topPerformingCourses: Array<{
    courseId: string;
    courseName: string;
    courseCode: string;
    totalExams: number;
    totalResults: number;
    averagePercentage: number;
  }>;
  activityTrend: Array<{
    date: string;
    attempts: number;
  }>;
  metadata: {
    generatedAt: string;
    timeRange: string;
    startDate: string | null;
    endDate: string;
  };
}

class AnalyticsService {
  async getExamAnalytics(examId: string): Promise<ExamAnalytics> {
    const response = await api.get(`/analytics/exams/${examId}`);
    return response.data;
  }

  async getCourseAnalytics(courseId: string): Promise<CourseAnalytics> {
    const response = await api.get(`/analytics/courses/${courseId}`);
    return response.data;
  }

  async getStudentAnalytics(studentId: string): Promise<StudentAnalytics> {
    const response = await api.get(`/analytics/students/${studentId}`);
    return response.data;
  }

  async getSystemAnalytics(timeRange: 'all' | 'month' | 'week' = 'all'): Promise<SystemAnalytics> {
    const response = await api.get('/analytics/system', {
      params: { timeRange }
    });
    return response.data;
  }
}

export default new AnalyticsService();
