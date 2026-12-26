/**
 * Enrollment Model
 * Represents a student enrollment in a course
 */

import type { BaseEntity } from '../types/common.js';

export type EnrollmentStatus = 'ACTIVE' | 'DROPPED' | 'COMPLETED';

export interface Enrollment extends Omit<BaseEntity, 'createdAt'> {
  // Keys
  PK: `COURSE#${string}`;
  SK: `STUDENT#${string}`;
  
  // Identity
  courseId: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  
  // Status
  enrollmentStatus: EnrollmentStatus;
  
  // Timestamps
  enrolledAt: string;
  
  // Metadata
  entityType: 'ENROLLMENT';
  
  // GSI Keys
  GSI1PK: `STUDENT#${string}`;
  GSI1SK: `COURSE#${string}`;
}

/**
 * Create a new Enrollment object
 */
export function createEnrollment(data: {
  courseId: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
}): Enrollment {
  const now = new Date().toISOString();

  return {
    PK: `COURSE#${data.courseId}`,
    SK: `STUDENT#${data.studentId}`,
    courseId: data.courseId,
    studentId: data.studentId,
    studentName: data.studentName,
    studentEmail: data.studentEmail,
    enrollmentStatus: 'ACTIVE',
    enrolledAt: now,
    entityType: 'ENROLLMENT',
    GSI1PK: `STUDENT#${data.studentId}`,
    GSI1SK: `COURSE#${data.courseId}`,
  };
}

/**
 * Enrollment output format
 */
export interface EnrollmentOutput {
  courseId: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  enrollmentStatus: EnrollmentStatus;
  enrolledAt: string;
}

/**
 * Convert Enrollment to output format
 */
export function toEnrollmentOutput(enrollment: Enrollment): EnrollmentOutput {
  return {
    courseId: enrollment.courseId,
    studentId: enrollment.studentId,
    studentName: enrollment.studentName,
    studentEmail: enrollment.studentEmail,
    enrollmentStatus: enrollment.enrollmentStatus,
    enrolledAt: enrollment.enrolledAt,
  };
}
