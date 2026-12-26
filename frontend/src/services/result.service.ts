import api from './api';

export interface Result {
  resultId: string;
  examId: string;
  examTitle: string;
  courseId?: string;
  courseCode?: string;
  courseTitle?: string;
  totalMarks: number;
  marksObtained: number;
  percentage: number;
  grade: string;
  status: 'GRADED' | 'PENDING';
  submittedAt: string;
  gradedAt?: string;
}

export interface ResultDetail {
  resultId: string;
  examId: string;
  examTitle: string;
  studentId: string;
  attemptId: string;
  totalMarks: number;
  marksObtained: number;
  percentage: number;
  grade: string;
  status: 'GRADED' | 'PENDING';
  submittedAt: string;
  gradedAt?: string;
  questions: {
    questionId: string;
    questionText: string;
    questionType: string;
    marks: number;
    answerText: string;
    marksAwarded: number;
    feedback?: string;
    correctAnswer?: string;
  }[];
  summary: {
    totalQuestions: number;
    correctAnswers: number;
    partialCorrect: number;
    incorrect: number;
  };
}

export interface ExamResults {
  examId: string;
  examTitle: string;
  results: {
    resultId: string;
    studentId: string;
    studentName: string;
    studentEmail: string;
    totalMarks: number;
    marksObtained: number;
    percentage: number;
    grade: string;
    status: 'GRADED' | 'PENDING';
    submittedAt: string;
    gradedAt?: string;
  }[];
  statistics: {
    totalSubmissions: number;
    gradedSubmissions: number;
    pendingGrading: number;
    averageScore: number;
    highestScore: number;
    lowestScore: number;
    medianScore: number;
    gradeDistribution: {
      A: number;
      B: number;
      C: number;
      D: number;
      F: number;
    };
    passRate: number;
  };
}

export const resultService = {
  /**
   * Get all results for the current student
   */
  async getMyResults(): Promise<{ results: Result[]; totalResults: number }> {
    const response = await api.get('/my-results');
    return response.data;
  },

  /**
   * Get detailed result for a specific attempt
   */
  async getResultDetail(resultId: string): Promise<ResultDetail> {
    const response = await api.get(`/results/${resultId}`);
    return response.data;
  },

  /**
   * Get all results for an exam (instructor view)
   */
  async getExamResults(examId: string): Promise<ExamResults> {
    const response = await api.get(`/exams/${examId}/results`);
    return response.data;
  }
};
