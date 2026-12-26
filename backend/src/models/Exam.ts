/**
 * Exam Model
 * Represents an examination
 */

import type { BaseEntity } from '../types/common.js';

export type ExamStatus = 'DRAFT' | 'SCHEDULED' | 'ACTIVE' | 'COMPLETED' | 'ARCHIVED';

export interface Exam extends BaseEntity {
  // Keys
  PK: `EXAM#${string}`;
  SK: 'METADATA';
  
  // Identity
  examId: string;
  courseId: string;
  courseName: string;
  
  // Details
  title: string;
  description: string;
  instructions: string;
  
  // Timing
  startTime: string;
  endTime: string;
  durationMinutes: number;
  
  // Scoring
  totalMarks: number;
  passingMarks: number;
  
  // Settings
  isPublished: boolean;
  randomizeQuestions: boolean;
  showResultsImmediately: boolean;
  allowReview: boolean;
  
  // Statistics
  totalQuestions: number;
  attemptCount: number;
  averageScore: number;
  
  // Status
  status: ExamStatus;
  
  // Timestamps
  createdAt: string;
  updatedAt?: string;
  createdBy: string;
  
  // Metadata
  entityType: 'EXAM';
  
  // GSI Keys
  GSI1PK: `COURSE#${string}`;
  GSI1SK: `EXAM#${string}#${string}`; // EXAM#{startTime}#{examId}
  GSI2PK: `EXAM#STATUS#${ExamStatus}`;
  GSI2SK: `EXAM#${string}`; // EXAM#{startTime}
}

/**
 * Create Exam primary key
 */
export function examPK(examId: string): `EXAM#${string}` {
  return `EXAM#${examId}`;
}

/**
 * Create Exam GSI1 keys
 */
export function examGSI1Keys(courseId: string, startTime: string, examId: string) {
  return {
    GSI1PK: `COURSE#${courseId}` as `COURSE#${string}`,
    GSI1SK: `EXAM#${startTime}#${examId}` as `EXAM#${string}#${string}`,
  };
}

/**
 * Create Exam GSI2 keys
 */
export function examGSI2Keys(status: ExamStatus, startTime: string) {
  return {
    GSI2PK: `EXAM#STATUS#${status}` as `EXAM#STATUS#${ExamStatus}`,
    GSI2SK: `EXAM#${startTime}` as `EXAM#${string}`,
  };
}

/**
 * Create a new Exam object
 */
export function createExam(data: {
  examId: string;
  courseId: string;
  courseName: string;
  title: string;
  description: string;
  instructions: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  totalMarks: number;
  passingMarks: number;
  createdBy: string;
  randomizeQuestions?: boolean;
  showResultsImmediately?: boolean;
  allowReview?: boolean;
}): Exam {
  const now = new Date().toISOString();

  return {
    PK: examPK(data.examId),
    SK: 'METADATA',
    examId: data.examId,
    courseId: data.courseId,
    courseName: data.courseName,
    title: data.title,
    description: data.description,
    instructions: data.instructions,
    startTime: data.startTime,
    endTime: data.endTime,
    durationMinutes: data.durationMinutes,
    totalMarks: data.totalMarks,
    passingMarks: data.passingMarks,
    isPublished: false,
    randomizeQuestions: data.randomizeQuestions || false,
    showResultsImmediately: data.showResultsImmediately || false,
    allowReview: data.allowReview || true,
    totalQuestions: 0,
    attemptCount: 0,
    averageScore: 0,
    status: 'DRAFT',
    createdAt: now,
    createdBy: data.createdBy,
    entityType: 'EXAM',
    ...examGSI1Keys(data.courseId, data.startTime, data.examId),
    ...examGSI2Keys('DRAFT', data.startTime),
  };
}

/**
 * Exam output format
 */
export interface ExamOutput {
  examId: string;
  courseId: string;
  courseName: string;
  title: string;
  description: string;
  instructions: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  totalMarks: number;
  passingMarks: number;
  isPublished: boolean;
  randomizeQuestions: boolean;
  showResultsImmediately: boolean;
  allowReview: boolean;
  totalQuestions: number;
  attemptCount: number;
  averageScore: number;
  status: ExamStatus;
  createdAt: string;
  updatedAt?: string;
}

/**
 * Convert Exam to output format
 */
export function toExamOutput(exam: Exam): ExamOutput {
  return {
    examId: exam.examId,
    courseId: exam.courseId,
    courseName: exam.courseName,
    title: exam.title,
    description: exam.description,
    instructions: exam.instructions,
    startTime: exam.startTime,
    endTime: exam.endTime,
    durationMinutes: exam.durationMinutes,
    totalMarks: exam.totalMarks,
    passingMarks: exam.passingMarks,
    isPublished: exam.isPublished,
    randomizeQuestions: exam.randomizeQuestions,
    showResultsImmediately: exam.showResultsImmediately,
    allowReview: exam.allowReview,
    totalQuestions: exam.totalQuestions,
    attemptCount: exam.attemptCount,
    averageScore: exam.averageScore,
    status: exam.status,
    createdAt: exam.createdAt,
    updatedAt: exam.updatedAt,
  };
}
