/**
 * Attempt Service
 * API client for exam attempt operations
 */

import api from './api';
import type { ExamAttempt, Question, Answer, ApiResponse } from '../types';

export interface SaveAnswerData {
  questionId: string;
  questionNumber: number;
  selectedOption?: string;
  answerText?: string;
  isMarkedForReview?: boolean;
}

export interface AttemptWithDetails {
  attempt: ExamAttempt;
  questions: Question[];
  answers: Record<string, Answer>;
}

export const attemptService = {
  /**
   * Start a new exam attempt
   */
  async startAttempt(examId: string): Promise<ExamAttempt> {
    const response = await api.post<ApiResponse<ExamAttempt>>(`/exams/${examId}/start`);
    return response.data.data!;
  },

  /**
   * Get attempt details with questions and answers
   */
  async getAttempt(attemptId: string): Promise<AttemptWithDetails> {
    const response = await api.get<ApiResponse<AttemptWithDetails>>(`/attempts/${attemptId}`);
    return response.data.data!;
  },

  /**
   * Save an answer
   */
  async saveAnswer(attemptId: string, data: SaveAnswerData): Promise<Answer> {
    const response = await api.post<ApiResponse<Answer>>(`/attempts/${attemptId}/answers`, data);
    return response.data.data!;
  },

  /**
   * Submit exam attempt
   */
  async submitAttempt(attemptId: string): Promise<ExamAttempt> {
    const response = await api.post<ApiResponse<ExamAttempt>>(`/attempts/${attemptId}/submit`);
    return response.data.data!;
  },
};
