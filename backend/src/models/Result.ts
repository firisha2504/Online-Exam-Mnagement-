/**
 * Result Model
 * Represents final examination results (denormalized for quick access)
 */

import type { BaseEntity } from '../types/common.js';

export type Grade = 'A' | 'B' | 'C' | 'D' | 'F';
export type ResultStatus = 'PASS' | 'FAIL';

export interface Result extends Omit<BaseEntity, 'createdAt'> {
  // Keys
  PK: `RESULT#${string}#${string}`; // RESULT#{examId}#{studentId}
  SK: 'METADATA';
  
  // Identity
  examId: string;
  examTitle: string;
  studentId: string;
  studentName: string;
  attemptId: string;
  courseId: string;
  
  // Scores
  totalMarks: number;
  obtainedMarks: number;
  percentage: number;
  grade: Grade;
  result: ResultStatus;
  
  // Breakdown
  autoGradedMarks: number;
  manualGradedMarks: number;
  
  // Statistics
  rank?: number;
  classAverage?: number;
  highestScore?: number;
  lowestScore?: number;
  
  // Status
  isReleased: boolean;
  
  // Timestamps
  submittedAt: string;
  gradedAt: string;
  releasedAt?: string;
  
  // Metadata
  entityType: 'RESULT';
  
  // GSI Keys
  GSI1PK: `STUDENT#${string}`;
  GSI1SK: `RESULT#${string}`; // RESULT#{submittedAt}
  GSI2PK: `EXAM#${string}`;
  GSI2SK: `RESULT#${string}#${string}`; // RESULT#{obtainedMarks}#{studentId} for ranking
}

/**
 * Create Result primary key
 */
export function resultPK(examId: string, studentId: string): `RESULT#${string}#${string}` {
  return `RESULT#${examId}#${studentId}`;
}

/**
 * Create Result GSI1 keys
 */
export function resultGSI1Keys(studentId: string, submittedAt: string) {
  return {
    GSI1PK: `STUDENT#${studentId}` as `STUDENT#${string}`,
    GSI1SK: `RESULT#${submittedAt}` as `RESULT#${string}`,
  };
}

/**
 * Create Result GSI2 keys (for ranking)
 */
export function resultGSI2Keys(examId: string, obtainedMarks: number, studentId: string) {
  // Pad marks for proper sorting (100 -> 100, 95 -> 095, etc.)
  const paddedMarks = String(obtainedMarks).padStart(3, '0');
  return {
    GSI2PK: `EXAM#${examId}` as `EXAM#${string}`,
    GSI2SK: `RESULT#${paddedMarks}#${studentId}` as `RESULT#${string}#${string}`,
  };
}

/**
 * Calculate grade from percentage
 */
export function calculateGrade(percentage: number): Grade {
  if (percentage >= 90) return 'A';
  if (percentage >= 80) return 'B';
  if (percentage >= 70) return 'C';
  if (percentage >= 60) return 'D';
  return 'F';
}

/**
 * Create a new Result object
 */
export function createResult(data: {
  examId: string;
  examTitle: string;
  studentId: string;
  studentName: string;
  attemptId: string;
  courseId: string;
  totalMarks: number;
  obtainedMarks: number;
  autoGradedMarks: number;
  manualGradedMarks: number;
  submittedAt: string;
  passingMarks: number;
}): Result {
  const now = new Date().toISOString();
  const percentage = (data.obtainedMarks / data.totalMarks) * 100;
  const grade = calculateGrade(percentage);
  const result: ResultStatus = data.obtainedMarks >= data.passingMarks ? 'PASS' : 'FAIL';

  return {
    PK: resultPK(data.examId, data.studentId),
    SK: 'METADATA',
    examId: data.examId,
    examTitle: data.examTitle,
    studentId: data.studentId,
    studentName: data.studentName,
    attemptId: data.attemptId,
    courseId: data.courseId,
    totalMarks: data.totalMarks,
    obtainedMarks: data.obtainedMarks,
    percentage: Math.round(percentage * 100) / 100, // Round to 2 decimals
    grade,
    result,
    autoGradedMarks: data.autoGradedMarks,
    manualGradedMarks: data.manualGradedMarks,
    isReleased: false,
    submittedAt: data.submittedAt,
    gradedAt: now,
    entityType: 'RESULT',
    ...resultGSI1Keys(data.studentId, data.submittedAt),
    ...resultGSI2Keys(data.examId, data.obtainedMarks, data.studentId),
  };
}

/**
 * Result output format
 */
export interface ResultOutput {
  examId: string;
  examTitle: string;
  studentId: string;
  studentName: string;
  attemptId: string;
  courseId: string;
  totalMarks: number;
  obtainedMarks: number;
  percentage: number;
  grade: Grade;
  result: ResultStatus;
  autoGradedMarks: number;
  manualGradedMarks: number;
  rank?: number;
  classAverage?: number;
  highestScore?: number;
  lowestScore?: number;
  isReleased: boolean;
  submittedAt: string;
  gradedAt: string;
  releasedAt?: string;
}

/**
 * Convert Result to output format
 */
export function toResultOutput(result: Result): ResultOutput {
  return {
    examId: result.examId,
    examTitle: result.examTitle,
    studentId: result.studentId,
    studentName: result.studentName,
    attemptId: result.attemptId,
    courseId: result.courseId,
    totalMarks: result.totalMarks,
    obtainedMarks: result.obtainedMarks,
    percentage: result.percentage,
    grade: result.grade,
    result: result.result,
    autoGradedMarks: result.autoGradedMarks,
    manualGradedMarks: result.manualGradedMarks,
    rank: result.rank,
    classAverage: result.classAverage,
    highestScore: result.highestScore,
    lowestScore: result.lowestScore,
    isReleased: result.isReleased,
    submittedAt: result.submittedAt,
    gradedAt: result.gradedAt,
    releasedAt: result.releasedAt,
  };
}
