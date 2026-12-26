/**
 * Course Model
 * Represents a course in the system
 */

import type { BaseEntity } from '../types/common.js';

export interface Course extends BaseEntity {
  // Keys
  PK: `COURSE#${string}`;
  SK: 'METADATA';
  
  // Identity
  courseId: string;
  courseCode: string;
  
  // Details
  courseName: string;
  description: string;
  
  // Association
  instructorId: string;
  instructorName: string;
  
  // Status
  isActive: boolean;
  
  // Timestamps
  createdAt: string;
  updatedAt?: string;
  
  // Statistics
  enrolledStudents: number;
  totalExams: number;
  
  // Metadata
  entityType: 'COURSE';
  
  // GSI Keys
  GSI1PK: `INSTRUCTOR#${string}`;
  GSI1SK: `COURSE#${string}`;
}

/**
 * Create Course primary key
 */
export function coursePK(courseId: string): `COURSE#${string}` {
  return `COURSE#${courseId}`;
}

/**
 * Create Course GSI1 keys
 */
export function courseGSI1Keys(instructorId: string, courseId: string) {
  return {
    GSI1PK: `INSTRUCTOR#${instructorId}` as `INSTRUCTOR#${string}`,
    GSI1SK: `COURSE#${courseId}` as `COURSE#${string}`,
  };
}

/**
 * Create a new Course object
 */
export function createCourse(data: {
  courseId: string;
  courseCode: string;
  courseName: string;
  description: string;
  instructorId: string;
  instructorName: string;
}): Course {
  const now = new Date().toISOString();

  return {
    PK: coursePK(data.courseId),
    SK: 'METADATA',
    courseId: data.courseId,
    courseCode: data.courseCode,
    courseName: data.courseName,
    description: data.description,
    instructorId: data.instructorId,
    instructorName: data.instructorName,
    isActive: true,
    createdAt: now,
    enrolledStudents: 0,
    totalExams: 0,
    entityType: 'COURSE',
    ...courseGSI1Keys(data.instructorId, data.courseId),
  };
}

/**
 * Course output format
 */
export interface CourseOutput {
  courseId: string;
  courseCode: string;
  courseName: string;
  description: string;
  instructorId: string;
  instructorName: string;
  isActive: boolean;
  enrolledStudents: number;
  totalExams: number;
  createdAt: string;
  updatedAt?: string;
}

/**
 * Convert Course to output format
 */
export function toCourseOutput(course: Course): CourseOutput {
  return {
    courseId: course.courseId,
    courseCode: course.courseCode,
    courseName: course.courseName,
    description: course.description,
    instructorId: course.instructorId,
    instructorName: course.instructorName,
    isActive: course.isActive,
    enrolledStudents: course.enrolledStudents,
    totalExams: course.totalExams,
    createdAt: course.createdAt,
    updatedAt: course.updatedAt,
  };
}
