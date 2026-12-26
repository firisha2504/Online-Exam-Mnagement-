/**
 * Course Repository
 * Data access layer for Course entity
 */

import { getItem, putItem, updateItem, queryItems, buildUpdateExpression } from '../utils/dynamodb.js';
import { Course, coursePK, createCourse, courseGSI1Keys } from '../models/Course.js';
import { logger } from '../utils/logger.js';

export class CourseRepository {
  /**
   * Get course by ID
   */
  async getCourseById(courseId: string): Promise<Course | null> {
    logger.info('Getting course by ID', { courseId });

    return await getItem<Course>({
      Key: {
        PK: coursePK(courseId),
        SK: 'METADATA',
      },
    });
  }

  /**
   * Create new course
   */
  async createCourse(data: {
    courseId: string;
    courseCode: string;
    courseName: string;
    description: string;
    instructorId: string;
    instructorName: string;
  }): Promise<Course> {
    logger.info('Creating course', { courseId: data.courseId, courseCode: data.courseCode });

    const course = createCourse(data);

    await putItem({
      Item: course,
      ConditionExpression: 'attribute_not_exists(PK)',
    });

    return course;
  }

  /**
   * Update course
   */
  async updateCourse(
    courseId: string,
    updates: {
      courseName?: string;
      description?: string;
      instructorId?: string;
      instructorName?: string;
      isActive?: boolean;
    }
  ): Promise<Course | null> {
    logger.info('Updating course', { courseId, updates });

    const course = await this.getCourseById(courseId);
    if (!course) {
      return null;
    }

    const updatedFields: Record<string, any> = {
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    // Update GSI keys if instructor changed
    if (updates.instructorId) {
      const gsiKeys = courseGSI1Keys(updates.instructorId, courseId);
      updatedFields.GSI1PK = gsiKeys.GSI1PK;
      updatedFields.GSI1SK = gsiKeys.GSI1SK;
    }

    const { UpdateExpression, ExpressionAttributeNames, ExpressionAttributeValues } =
      buildUpdateExpression(updatedFields);

    return await updateItem<Course>({
      Key: {
        PK: coursePK(courseId),
        SK: 'METADATA',
      },
      UpdateExpression,
      ExpressionAttributeNames,
      ExpressionAttributeValues,
      ConditionExpression: 'attribute_exists(PK)',
    });
  }

  /**
   * Increment enrolled students count
   */
  async incrementEnrolledStudents(courseId: string): Promise<void> {
    logger.info('Incrementing enrolled students', { courseId });

    await updateItem({
      Key: {
        PK: coursePK(courseId),
        SK: 'METADATA',
      },
      UpdateExpression: 'ADD enrolledStudents :inc SET updatedAt = :now',
      ExpressionAttributeValues: {
        ':inc': 1,
        ':now': new Date().toISOString(),
      },
    });
  }

  /**
   * Decrement enrolled students count
   */
  async decrementEnrolledStudents(courseId: string): Promise<void> {
    logger.info('Decrementing enrolled students', { courseId });

    await updateItem({
      Key: {
        PK: coursePK(courseId),
        SK: 'METADATA',
      },
      UpdateExpression: 'ADD enrolledStudents :dec SET updatedAt = :now',
      ExpressionAttributeValues: {
        ':dec': -1,
        ':now': new Date().toISOString(),
      },
    });
  }

  /**
   * Increment total exams count
   */
  async incrementTotalExams(courseId: string): Promise<void> {
    logger.info('Incrementing total exams', { courseId });

    await updateItem({
      Key: {
        PK: coursePK(courseId),
        SK: 'METADATA',
      },
      UpdateExpression: 'ADD totalExams :inc SET updatedAt = :now',
      ExpressionAttributeValues: {
        ':inc': 1,
        ':now': new Date().toISOString(),
      },
    });
  }

  /**
   * Get all courses (paginated)
   */
  async getAllCourses(limit?: number, lastEvaluatedKey?: Record<string, any>): Promise<{
    courses: Course[];
    lastEvaluatedKey?: Record<string, any>;
  }> {
    logger.info('Getting all courses', { limit });

    const result = await queryItems<Course>({
      KeyConditionExpression: 'begins_with(PK, :pk) AND SK = :sk',
      ExpressionAttributeValues: {
        ':pk': 'COURSE#',
        ':sk': 'METADATA',
      },
      Limit: limit,
      ExclusiveStartKey: lastEvaluatedKey,
    });

    return {
      courses: result.items,
      lastEvaluatedKey: result.lastEvaluatedKey,
    };
  }

  /**
   * Get courses by instructor
   */
  async getCoursesByInstructor(instructorId: string, limit?: number, lastEvaluatedKey?: Record<string, any>): Promise<{
    courses: Course[];
    lastEvaluatedKey?: Record<string, any>;
  }> {
    logger.info('Getting courses by instructor', { instructorId, limit });

    const result = await queryItems<Course>({
      IndexName: 'GSI1',
      KeyConditionExpression: 'GSI1PK = :pk',
      ExpressionAttributeValues: {
        ':pk': `INSTRUCTOR#${instructorId}`,
      },
      Limit: limit,
      ExclusiveStartKey: lastEvaluatedKey,
    });

    return {
      courses: result.items,
      lastEvaluatedKey: result.lastEvaluatedKey,
    };
  }

  /**
   * Get active courses
   */
  async getActiveCourses(limit?: number, lastEvaluatedKey?: Record<string, any>): Promise<{
    courses: Course[];
    lastEvaluatedKey?: Record<string, any>;
  }> {
    logger.info('Getting active courses', { limit });

    const result = await queryItems<Course>({
      KeyConditionExpression: 'begins_with(PK, :pk) AND SK = :sk',
      FilterExpression: 'isActive = :active',
      ExpressionAttributeValues: {
        ':pk': 'COURSE#',
        ':sk': 'METADATA',
        ':active': true,
      },
      Limit: limit,
      ExclusiveStartKey: lastEvaluatedKey,
    });

    return {
      courses: result.items,
      lastEvaluatedKey: result.lastEvaluatedKey,
    };
  }

  /**
   * Deactivate course
   */
  async deactivateCourse(courseId: string): Promise<Course | null> {
    logger.info('Deactivating course', { courseId });

    return await this.updateCourse(courseId, { isActive: false });
  }

  /**
   * Activate course
   */
  async activateCourse(courseId: string): Promise<Course | null> {
    logger.info('Activating course', { courseId });

    return await this.updateCourse(courseId, { isActive: true });
  }
}

// Export singleton instance
export const courseRepository = new CourseRepository();
