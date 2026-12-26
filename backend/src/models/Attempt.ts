/**
 * Attempt Model
 * Represents a student's examination attempt
 */

import type { BaseEntity } from '../types/common.js';

export type AttemptStatus = 'IN_PROGRESS' | 'SUBMITTED' | 'AUTO_SUBMITTED' | 'GRADED';
export type AttemptResult = 'PASS' | 'FAIL' | 'PENDING';

export interface Attempt extends Omit<BaseEntity, 'createdAt'> {
  // Keys
  PK: `ATTEMPT#${string}`;
  SK: 'METADATA';
  
  // Identity
  attemptId: string;
  examId: string;
  studentId: string;
  studentName: string;
  courseId: string;
  
  // Timing
  startedAt: string;
  submittedAt?: string;
  durationMinutes: number;
  timeSpentMinutes?: number;
  
  // Status
  status: AttemptStatus;
  
  // Progress
  totalQuestions: number;
  answeredQuestions: number;
  markedForReview: number;
  
  // Scoring (after grading)
  autoGradedMarks?: number;
  manualGradedMarks?: number;
  totalObtainedMarks?: number;
  totalMarks: number;
  percentage?: number;
  grade?: string;
  result?: AttemptResult;
  
  // Metadata
  entityType: 'ATTEMPT';
  ipAddress?: string;
  userAgent?: string;
  
  // Flags
  isResultReleased: boolean;
  requiresManualGrading: boolean;
  
  // GSI Keys
  GSI1PK: `STUDENT#${string}`;
  GSI1SK: `ATTEMPT#${string}`; // ATTEMPT#{startedAt}
  GSI2PK: `EXAM#${string}`;
  GSI2SK: `ATTEMPT#${string}`; // ATTEMPT#{studentId}
}

/**
 * Create Attempt primary key
 */
export function attemptPK(attemptId: string): `ATTEMPT#${string}` {
  return `ATTEMPT#${attemptId}`;
}

/**
 * Create Attempt GSI1 keys
 */
export function attemptGSI1Keys(studentId: string, startedAt: string) {
  return {
    GSI1PK: `STUDENT#${studentId}` as `STUDENT#${string}`,
    GSI1SK: `ATTEMPT#${startedAt}` as `ATTEMPT#${string}`,
  };
}

/**
 * Create Attempt GSI2 keys
 */
export function attemptGSI2Keys(examId: string, studentId: string) {
  return {
    GSI2PK: `EXAM#${examId}` as `EXAM#${string}`,
    GSI2SK: `ATTEMPT#${studentId}` as `ATTEMPT#${string}`,
  };
}

/**
 * Create a new Attempt object
 */
export function createAttempt(data: {
  attemptId: string;
  examId: string;
  studentId: string;
  studentName: string;
  courseId: string;
  durationMinutes: number;
  totalQuestions: number;
  totalMarks: number;
  ipAddress?: string;
  userAgent?: string;
}): Attempt {
  const now = new Date().toISOString();

  return {
    PK: attemptPK(data.attemptId),
    SK: 'METADATA',
    attemptId: data.attemptId,
    examId: data.examId,
    studentId: data.studentId,
    studentName: data.studentName,
    courseId: data.courseId,
    startedAt: now,
    durationMinutes: data.durationMinutes,
    status: 'IN_PROGRESS',
    totalQuestions: data.totalQuestions,
    answeredQuestions: 0,
    markedForReview: 0,
    totalMarks: data.totalMarks,
    isResultReleased: false,
    requiresManualGrading: false,
    entityType: 'ATTEMPT',
    ipAddress: data.ipAddress,
    userAgent: data.userAgent,
    ...attemptGSI1Keys(data.studentId, now),
    ...attemptGSI2Keys(data.examId, data.studentId),
  };
}

/**
 * Attempt output format
 */
export interface AttemptOutput {
  attemptId: string;
  examId: string;
  studentId: string;
  studentName: string;
  courseId: string;
  startedAt: string;
  submittedAt?: string;
  durationMinutes: number;
  timeSpentMinutes?: number;
  status: AttemptStatus;
  totalQuestions: number;
  answeredQuestions: number;
  markedForReview: number;
  totalObtainedMarks?: number;
  totalMarks: number;
  percentage?: number;
  grade?: string;
  result?: AttemptResult;
  isResultReleased: boolean;
}

/**
 * Convert Attempt to output format
 */
export function toAttemptOutput(attempt: Attempt): AttemptOutput {
  return {
    attemptId: attempt.attemptId,
    examId: attempt.examId,
    studentId: attempt.studentId,
    studentName: attempt.studentName,
    courseId: attempt.courseId,
    startedAt: attempt.startedAt,
    submittedAt: attempt.submittedAt,
    durationMinutes: attempt.durationMinutes,
    timeSpentMinutes: attempt.timeSpentMinutes,
    status: attempt.status,
    totalQuestions: attempt.totalQuestions,
    answeredQuestions: attempt.answeredQuestions,
    markedForReview: attempt.markedForReview,
    totalObtainedMarks: attempt.totalObtainedMarks,
    totalMarks: attempt.totalMarks,
    percentage: attempt.percentage,
    grade: attempt.grade,
    result: attempt.result,
    isResultReleased: attempt.isResultReleased,
  };
}
