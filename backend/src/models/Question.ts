/**
 * Question Model
 * Represents an examination question
 */

import type { BaseEntity } from '../types/common.js';

export type QuestionType = 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'SHORT_ANSWER' | 'ESSAY';
export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';

export interface QuestionOption {
  optionId: string;
  text: string;
  isCorrect: boolean;
}

export interface Question extends BaseEntity {
  // Keys
  PK: `EXAM#${string}`;
  SK: `QUESTION#${string}#${string}`; // QUESTION#{questionNumber}#{questionId}
  
  // Identity
  examId: string;
  questionId: string;
  questionNumber: number;
  
  // Question Content
  questionType: QuestionType;
  questionText: string;
  imageKey?: string;
  
  // For MCQ and TRUE_FALSE
  options?: QuestionOption[];
  
  // For SHORT_ANSWER
  correctAnswers?: string[];
  
  // Scoring
  marks: number;
  negativeMarks: number;
  
  // Additional
  explanation?: string;
  difficulty: Difficulty;
  tags: string[];
  
  // Status
  isActive: boolean;
  
  // Metadata
  entityType: 'QUESTION';
  createdAt: string;
  updatedAt?: string;
}

/**
 * Create Question SK
 */
export function questionSK(questionNumber: number, questionId: string): `QUESTION#${string}#${string}` {
  const paddedNumber = String(questionNumber).padStart(3, '0');
  return `QUESTION#${paddedNumber}#${questionId}`;
}

/**
 * Create a new Question object (Multiple Choice)
 */
export function createMultipleChoiceQuestion(data: {
  examId: string;
  questionId: string;
  questionNumber: number;
  questionText: string;
  options: QuestionOption[];
  marks: number;
  negativeMarks?: number;
  explanation?: string;
  difficulty?: Difficulty;
  tags?: string[];
  imageKey?: string;
}): Question {
  const now = new Date().toISOString();

  return {
    PK: `EXAM#${data.examId}`,
    SK: questionSK(data.questionNumber, data.questionId),
    examId: data.examId,
    questionId: data.questionId,
    questionNumber: data.questionNumber,
    questionType: 'MULTIPLE_CHOICE',
    questionText: data.questionText,
    imageKey: data.imageKey,
    options: data.options,
    marks: data.marks,
    negativeMarks: data.negativeMarks || 0,
    explanation: data.explanation,
    difficulty: data.difficulty || 'MEDIUM',
    tags: data.tags || [],
    isActive: true,
    entityType: 'QUESTION',
    createdAt: now,
  };
}

/**
 * Create a new Question object (Short Answer)
 */
export function createShortAnswerQuestion(data: {
  examId: string;
  questionId: string;
  questionNumber: number;
  questionText: string;
  correctAnswers: string[];
  marks: number;
  negativeMarks?: number;
  explanation?: string;
  difficulty?: Difficulty;
  tags?: string[];
  imageKey?: string;
}): Question {
  const now = new Date().toISOString();

  return {
    PK: `EXAM#${data.examId}`,
    SK: questionSK(data.questionNumber, data.questionId),
    examId: data.examId,
    questionId: data.questionId,
    questionNumber: data.questionNumber,
    questionType: 'SHORT_ANSWER',
    questionText: data.questionText,
    imageKey: data.imageKey,
    correctAnswers: data.correctAnswers,
    marks: data.marks,
    negativeMarks: data.negativeMarks || 0,
    explanation: data.explanation,
    difficulty: data.difficulty || 'MEDIUM',
    tags: data.tags || [],
    isActive: true,
    entityType: 'QUESTION',
    createdAt: now,
  };
}

/**
 * Question output format for students (without answers)
 */
export interface QuestionOutputStudent {
  questionId: string;
  questionNumber: number;
  questionType: QuestionType;
  questionText: string;
  imageUrl?: string;
  options?: Array<{ optionId: string; text: string }>; // No isCorrect!
  marks: number;
  difficulty: Difficulty;
}

/**
 * Question output format for instructors (with answers)
 */
export interface QuestionOutputInstructor extends QuestionOutputStudent {
  options?: QuestionOption[]; // Includes isCorrect
  correctAnswers?: string[];
  explanation?: string;
  negativeMarks: number;
  tags: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

/**
 * Convert Question to student output (hide answers)
 */
export function toQuestionOutputStudent(question: Question, imageUrl?: string): QuestionOutputStudent {
  return {
    questionId: question.questionId,
    questionNumber: question.questionNumber,
    questionType: question.questionType,
    questionText: question.questionText,
    imageUrl,
    options: question.options?.map(opt => ({
      optionId: opt.optionId,
      text: opt.text,
      // isCorrect removed!
    })),
    marks: question.marks,
    difficulty: question.difficulty,
  };
}

/**
 * Convert Question to instructor output (show answers)
 */
export function toQuestionOutputInstructor(question: Question, imageUrl?: string): QuestionOutputInstructor {
  return {
    questionId: question.questionId,
    questionNumber: question.questionNumber,
    questionType: question.questionType,
    questionText: question.questionText,
    imageUrl,
    options: question.options,
    correctAnswers: question.correctAnswers,
    marks: question.marks,
    negativeMarks: question.negativeMarks,
    explanation: question.explanation,
    difficulty: question.difficulty,
    tags: question.tags,
    isActive: question.isActive,
    createdAt: question.createdAt,
    updatedAt: question.updatedAt,
  };
}
