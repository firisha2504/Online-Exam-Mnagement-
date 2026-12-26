/**
 * Exam Service
 * API client for exam and question operations
 */

import api from './api';
import type { Exam, Question, ApiResponse, ExamStatus, QuestionType } from '../types';

export interface CreateExamData {
  courseId: string;
  title: string;
  description: string;
  instructions: string;
  startTime: string; // ISO 8601
  endTime: string; // ISO 8601
  durationMinutes: number;
  totalMarks: number;
  passingMarks: number;
  randomizeQuestions?: boolean;
  showResultsImmediately?: boolean;
  allowReview?: boolean;
}

export interface UpdateExamData {
  title?: string;
  description?: string;
  instructions?: string;
  startTime?: string;
  endTime?: string;
  durationMinutes?: number;
  totalMarks?: number;
  passingMarks?: number;
  randomizeQuestions?: boolean;
  showResultsImmediately?: boolean;
  allowReview?: boolean;
  status?: ExamStatus;
}

export interface CreateQuestionData {
  examId: string;
  questionType: QuestionType;
  questionText: string;
  questionNumber: number;
  imageKey?: string;
  options?: Array<{
    optionId: string;
    text: string;
    isCorrect: boolean;
  }>;
  correctAnswers?: string[];
  marks: number;
  negativeMarks?: number;
  explanation?: string;
  difficulty?: 'EASY' | 'MEDIUM' | 'HARD';
  tags?: string[];
}

export interface ListExamsParams {
  courseId?: string;
  status?: ExamStatus;
  limit?: number;
  lastKey?: string;
}

export const examService = {
  /**
   * Create a new exam (Instructor/Admin only)
   */
  async createExam(data: CreateExamData): Promise<Exam> {
    const response = await api.post<ApiResponse<Exam>>('/exams', data);
    return response.data.data!;
  },

  /**
   * Get a single exam by ID
   */
  async getExam(examId: string): Promise<Exam> {
    const response = await api.get<ApiResponse<Exam>>(`/exams/${examId}`);
    return response.data.data!;
  },

  /**
   * Update exam details (Instructor/Admin only)
   */
  async updateExam(examId: string, updates: UpdateExamData): Promise<Exam> {
    const response = await api.put<ApiResponse<Exam>>(`/exams/${examId}`, updates);
    return response.data.data!;
  },

  /**
   * Delete (archive) exam
   */
  async deleteExam(examId: string): Promise<void> {
    await api.delete(`/exams/${examId}`);
  },

  /**
   * Publish exam to students
   */
  async publishExam(examId: string): Promise<Exam> {
    const response = await api.post<ApiResponse<Exam>>(`/exams/${examId}/publish`);
    return response.data.data!;
  },

  /**
   * List exams with filters
   */
  async listExams(params: ListExamsParams): Promise<{
    exams: Exam[];
    lastEvaluatedKey?: string;
    hasMore: boolean;
  }> {
    const queryParams = new URLSearchParams();
    
    if (params.courseId) {
      queryParams.append('courseId', params.courseId);
    }
    if (params.status) {
      queryParams.append('status', params.status);
    }
    if (params.limit) {
      queryParams.append('limit', params.limit.toString());
    }
    if (params.lastKey) {
      queryParams.append('lastKey', encodeURIComponent(params.lastKey));
    }

    const response = await api.get<ApiResponse<Exam[]>>(
      `/exams?${queryParams.toString()}`
    );

    return {
      exams: response.data.data || [],
      lastEvaluatedKey: response.data.pagination?.lastEvaluatedKey,
      hasMore: response.data.pagination?.hasMore || false,
    };
  },

  /**
   * Create a question for an exam
   */
  async createQuestion(data: CreateQuestionData): Promise<Question> {
    const response = await api.post<ApiResponse<Question>>('/questions', data);
    return response.data.data!;
  },

  /**
   * List questions for an exam
   */
  async listQuestions(examId: string): Promise<Question[]> {
    const response = await api.get<ApiResponse<Question[]>>(`/exams/${examId}/questions`);
    return response.data.data || [];
  },

  /**
   * Delete a question
   */
  async deleteQuestion(examId: string, questionNumber: number, questionId: string): Promise<void> {
    await api.delete(`/exams/${examId}/questions/${questionNumber}/${questionId}`);
  },
};
