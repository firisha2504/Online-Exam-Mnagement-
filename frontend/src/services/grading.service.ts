import api from './api';

export interface PendingSubmission {
  attemptId: string;
  studentId: string;
  submittedAt: string;
  status: string;
}

export interface QuestionWithAnswer {
  questionId: string;
  questionText: string;
  questionType: string;
  marks: number;
  correctAnswer?: string;
  answerText: string;
  marksAwarded?: number;
  feedback?: string;
  savedAt: string;
}

export interface SubmissionDetail {
  attemptId: string;
  examId: string;
  student: {
    studentId: string;
    name: string;
    email: string;
  };
  submittedAt: string;
  status: string;
  autoGradedQuestions: QuestionWithAnswer[];
  manualGradingQuestions: QuestionWithAnswer[];
  totalQuestions: number;
}

export const gradingService = {
  /**
   * Get pending submissions for an exam
   */
  async getPendingSubmissions(examId: string): Promise<{
    examId: string;
    examTitle: string;
    pendingSubmissions: PendingSubmission[];
  }> {
    const response = await api.get(`/exams/${examId}/submissions`);
    return response.data;
  },

  /**
   * Get detailed submission for grading
   */
  async getSubmissionDetails(attemptId: string): Promise<SubmissionDetail> {
    const response = await api.get(`/submissions/${attemptId}`);
    return response.data;
  },

  /**
   * Grade a specific answer
   */
  async gradeAnswer(
    attemptId: string,
    questionId: string,
    marksAwarded: number,
    feedback?: string
  ): Promise<{ message: string; marksAwarded: number; feedback?: string; allGraded: boolean }> {
    const response = await api.post(
      `/submissions/${attemptId}/questions/${questionId}/grade`,
      { marksAwarded, feedback }
    );
    return response.data;
  }
};
