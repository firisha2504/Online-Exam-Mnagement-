/**
 * Enrollment Repository
 * Data access layer for Enrollment entity
 */

import { getItem, putItem, updateItem, queryItems, deleteItem } from '../utils/dynamodb.js';
import { Enrollment, createEnrollment, EnrollmentStatus } from '../models/Enrollment.js';
import { logger } from '../utils/logger.js';

export class EnrollmentRepository {
  /**
   * Check if student is enrolled in course
   */
  async getEnrollment(courseId: string, studentId: string): Promise<Enrollment | null> {
    logger.info('Checking enrollment', { courseId, studentId });

    return await getItem<Enrollment>({
      Key: {
        PK: `COURSE#${courseId}`,
        SK: `STUDENT#${studentId}`,
      },
    });
  }

  /**
   * Enroll student in course
   */
  async enrollStudent(data: {
    courseId: string;
    studentId: string;
    studentName: string;
    studentEmail: string;
  }): Promise<Enrollment> {
    logger.info('Enrolling student', { courseId: data.courseId, studentId: data.studentId });

    const enrollment = createEnrollment(data);

    await putItem({
      Item: enrollment,
      ConditionExpression: 'attribute_not_exists(PK)',
    });

    return enrollment;
  }

  /**
   * Update enrollment status
   */
  async updateEnrollmentStatus(
    courseId: string,
    studentId: string,
    status: EnrollmentStatus
  ): Promise<Enrollment | null> {
    logger.info('Updating enrollment status', { courseId, studentId, status });

    return await updateItem<Enrollment>({
      Key: {
        PK: `COURSE#${courseId}`,
        SK: `STUDENT#${studentId}`,
      },
      UpdateExpression: 'SET enrollmentStatus = :status',
      ExpressionAttributeValues: {
        ':status': status,
      },
      ConditionExpression: 'attribute_exists(PK)',
    });
  }

  /**
   * Drop enrollment
   */
  async dropEnrollment(courseId: string, studentId: string): Promise<void> {
    logger.info('Dropping enrollment', { courseId, studentId });

    await this.updateEnrollmentStatus(courseId, studentId, 'DROPPED');
  }

  /**
   * Complete enrollment
   */
  async completeEnrollment(courseId: string, studentId: string): Promise<void> {
    logger.info('Completing enrollment', { courseId, studentId });

    await this.updateEnrollmentStatus(courseId, studentId, 'COMPLETED');
  }

  /**
   * Get students enrolled in course
   */
  async getStudentsInCourse(courseId: string, limit?: number, lastEvaluatedKey?: Record<string, any>): Promise<{
    enrollments: Enrollment[];
    lastEvaluatedKey?: Record<string, any>;
  }> {
    logger.info('Getting students in course', { courseId, limit });

    const result = await queryItems<Enrollment>({
      KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk)',
      ExpressionAttributeValues: {
        ':pk': `COURSE#${courseId}`,
        ':sk': 'STUDENT#',
      },
      Limit: limit,
      ExclusiveStartKey: lastEvaluatedKey,
    });

    return {
      enrollments: result.items,
      lastEvaluatedKey: result.lastEvaluatedKey,
    };
  }

  /**
   * Get courses for student
   */
  async getCoursesForStudent(studentId: string, limit?: number, lastEvaluatedKey?: Record<string, any>): Promise<{
    enrollments: Enrollment[];
    lastEvaluatedKey?: Record<string, any>;
  }> {
    logger.info('Getting courses for student', { studentId, limit });

    const result = await queryItems<Enrollment>({
      IndexName: 'GSI1',
      KeyConditionExpression: 'GSI1PK = :pk',
      ExpressionAttributeValues: {
        ':pk': `STUDENT#${studentId}`,
      },
      Limit: limit,
      ExclusiveStartKey: lastEvaluatedKey,
    });

    return {
      enrollments: result.items,
      lastEvaluatedKey: result.lastEvaluatedKey,
    };
  }

  /**
   * Get active enrollments for student
   */
  async getActiveEnrollmentsForStudent(studentId: string, limit?: number, lastEvaluatedKey?: Record<string, any>): Promise<{
    enrollments: Enrollment[];
    lastEvaluatedKey?: Record<string, any>;
  }> {
    logger.info('Getting active enrollments for student', { studentId, limit });

    const result = await queryItems<Enrollment>({
      IndexName: 'GSI1',
      KeyConditionExpression: 'GSI1PK = :pk',
      FilterExpression: 'enrollmentStatus = :status',
      ExpressionAttributeValues: {
        ':pk': `STUDENT#${studentId}`,
        ':status': 'ACTIVE',
      },
      Limit: limit,
      ExclusiveStartKey: lastEvaluatedKey,
    });

    return {
      enrollments: result.items,
      lastEvaluatedKey: result.lastEvaluatedKey,
    };
  }

  /**
   * Delete enrollment (hard delete - use with caution)
   */
  async deleteEnrollment(courseId: string, studentId: string): Promise<void> {
    logger.info('Deleting enrollment', { courseId, studentId });

    await deleteItem({
      Key: {
        PK: `COURSE#${courseId}`,
        SK: `STUDENT#${studentId}`,
      },
    });
  }
}

// Export singleton instance
export const enrollmentRepository = new EnrollmentRepository();
