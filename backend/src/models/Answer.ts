/**
 * Answer Model
 * Represents a student's answer to a question
 */

import type { BaseEntity } from '../types/common.js';
import type { QuestionType } from './Question.js';

export interface Answer extends Omit<BaseEntity, 'createdAt'> {
  // Keys
  PK: `ATTEMPT#${string}`;
  SK: `ANSWER#${string}#${string}`; // ANSWER#{questionNumber}#{questionId}
  
  // Identity
  attemptId: string;
  questionId: string;
  questionNumber: number;
  
  // Answer Data
  answerType: QuestionType;
  
  // For MCQ and TRUE_FALSE
  selectedOption?: string;
  
  // For SHORT_ANSWER and ESSAY
  answerText?: string;
  
  // Status
  isAnswered: boolean;
  isMarkedForReview: boolean;
  
  // Grading
  isCorrect?: boolean;
  marksAwarded?: number;
  maxMarks: number;
  feedback?: string;
  
  // Timestamps
  firstAnsweredAt?: string;
  lastUpdatedAt: string;
  
  // Metadata
  entityType: 'ANSWER';
  autoGraded: boolean;
}

/**
 * Create Answer SK
 */
export function answerSK(questionNumber: number, questionId: string): `ANSWER#${string}#${string}` {
  const paddedNumber = String(questionNumber).padStart(3, '0');
  return `ANSWER#${paddedNumber}#${questionId}`;
}

/**
 * Create a new Answer object
 */
export function createAnswer(data: {
  attemptId: string;
  questionId: string;
  questionNumber: number;
  answerType: QuestionType;
  maxMarks: number;
  selectedOption?: string;
  answerText?: string;
  isMarkedForReview?: boolean;
}): Answer {
  const now = new Date().toISOString();
  const isAnswered = !!(data.selectedOption || data.answerText);

  return {
    PK: `ATTEMPT#${data.attemptId}`,
    SK: answerSK(data.questionNumber, data.questionId),
    attemptId: data.attemptId,
    questionId: data.questionId,
    questionNumber: data.questionNumber,
    answerType: data.answerType,
    selectedOption: data.selectedOption,
    answerText: data.answerText,
    isAnswered,
    isMarkedForReview: data.isMarkedForReview || false,
    maxMarks: data.maxMarks,
    autoGraded: false,
    firstAnsweredAt: isAnswered ? now : undefined,
    lastUpdatedAt: now,
    entityType: 'ANSWER',
  };
}

/**
 * Answer output format
 */
export interface AnswerOutput {
  questionId: string;
  questionNumber: number;
  answerType: QuestionType;
  selectedOption?: string;
  answerText?: string;
  isAnswered: boolean;
  isMarkedForReview: boolean;
  isCorrect?: boolean;
  marksAwarded?: number;
  maxMarks: number;
  feedback?: string;
  firstAnsweredAt?: string;
  lastUpdatedAt: string;
}

/**
 * Convert Answer to output format
 */
export function toAnswerOutput(answer: Answer): AnswerOutput {
  return {
    questionId: answer.questionId,
    questionNumber: answer.questionNumber,
    answerType: answer.answerType,
    selectedOption: answer.selectedOption,
    answerText: answer.answerText,
    isAnswered: answer.isAnswered,
    isMarkedForReview: answer.isMarkedForReview,
    isCorrect: answer.isCorrect,
    marksAwarded: answer.marksAwarded,
    maxMarks: answer.maxMarks,
    feedback: answer.feedback,
    firstAnsweredAt: answer.firstAnsweredAt,
    lastUpdatedAt: answer.lastUpdatedAt,
  };
}
