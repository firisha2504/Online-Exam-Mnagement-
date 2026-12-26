/**
 * Exam Repository
 * Data access layer for Exam entity
 */

import { getItem, putItem, updateItem, queryItems, buildUpdateExpression } from '../utils/dynamodb.js';
import { Exam, examPK, createExam, ExamStatus, examGSI2Keys } from '../models/Exam.js';
import { logger } from '../utils/logger.js';

export class ExamRepository {
  /**
   * Get exam by ID
   */
  async getExamById(examId: string): Promise<Exam | null> {
    logger.info('Getting exam by ID', { examId });

    return await getItem<Exam>({
      Key: {
        PK: examPK(examId),
        SK: 'METADATA',
      },
    });
  }

  /**
   * Create new exam
   */
  async createExam(data: {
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
  }): Promise<Exam> {
    logger.info('Creating exam', { examId: data.examId, courseId: data.courseId });

    const exam = createExam(data);

    await putItem({
      Item: exam,
      ConditionExpression: 'attribute_not_exists(PK)',
    });

    return exam;
  }

  /**
   * Update exam
   */
  async updateExam(
    examId: string,
    updates: {
      title?: string;
      description?: string;
      instructions?: string;
      startTime?: string;
      endTime?: string;
      durationMinutes?: number;
      totalMarks?: number;
      passingMarks?: number;
      randomizeQuestions?: boolean;
      showResultsImmediately?: boolean;
      allowReview?: boolean;
      status?: ExamStatus;
      isPublished?: boolean;
      totalQuestions?: number;
    }
  ): Promise<Exam | null> {
    logger.info('Updating exam', { examId, updates });

    const exam = await this.getExamById(examId);
    if (!exam) {
      return null;
    }

    const updatedFields: Record<string, any> = {
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    // Update GSI2 keys if status changed
    if (updates.status && updates.status !== exam.status) {
      const gsi2Keys = examGSI2Keys(updates.status, exam.startTime);
      updatedFields.GSI2PK = gsi2Keys.GSI2PK;
      updatedFields.GSI2SK = gsi2Keys.GSI2SK;
    }

    const { UpdateExpression, ExpressionAttributeNames, ExpressionAttributeValues } =
      buildUpdateExpression(updatedFields);

    return await updateItem<Exam>({
      Key: {
        PK: examPK(examId),
        SK: 'METADATA',
      },
      UpdateExpression,
      ExpressionAttributeNames,
      ExpressionAttributeValues,
      ConditionExpression: 'attribute_exists(PK)',
    });
  }

  /**
   * Publish exam
   */
  async publishExam(examId: string): Promise<Exam | null> {
    logger.info('Publishing exam', { examId });

    return await this.updateExam(examId, { isPublished: true, status: 'SCHEDULED' });
  }

  /**
   * Activate exam
   */
  async activateExam(examId: string): Promise<Exam | null> {
    logger.info('Activating exam', { examId });

    return await this.updateExam(examId, { status: 'ACTIVE' });
  }

  /**
   * Complete exam
   */
  async completeExam(examId: string): Promise<Exam | null> {
    logger.info('Completing exam', { examId });

    return await this.updateExam(examId, { status: 'COMPLETED' });
  }

  /**
   * Archive exam
   */
  async archiveExam(examId: string): Promise<Exam | null> {
    logger.info('Archiving exam', { examId });

    return await this.updateExam(examId, { status: 'ARCHIVED' });
  }

  /**
   * Increment attempt count
   */
  async incrementAttemptCount(examId: string): Promise<void> {
    logger.info('Incrementing attempt count', { examId });

    await updateItem({
      Key: {
        PK: examPK(examId),
        SK: 'METADATA',
      },
      UpdateExpression: 'ADD attemptCount :inc SET updatedAt = :now',
      ExpressionAttributeValues: {
        ':inc': 1,
        ':now': new Date().toISOString(),
      },
    });
  }

  /**
   * Update average score
   */
  async updateAverageScore(examId: string, averageScore: number): Promise<void> {
    logger.info('Updating average score', { examId, averageScore });

    await updateItem({
      Key: {
        PK: examPK(examId),
        SK: 'METADATA',
      },
      UpdateExpression: 'SET averageScore = :avg, updatedAt = :now',
      ExpressionAttributeValues: {
        ':avg': averageScore,
        ':now': new Date().toISOString(),
      },
    });
  }

  /**
   * Get exams by course
   */
  async getExamsByCourse(courseId: string, limit?: number, lastEvaluatedKey?: Record<string, any>): Promise<{
    exams: Exam[];
    lastEvaluatedKey?: Record<string, any>;
  }> {
    logger.info('Getting exams by course', { courseId, limit });

    const result = await queryItems<Exam>({
      IndexName: 'GSI1',
      KeyConditionExpression: 'GSI1PK = :pk',
      ExpressionAttributeValues: {
        ':pk': `COURSE#${courseId}`,
      },
      Limit: limit,
      ExclusiveStartKey: lastEvaluatedKey,
      ScanIndexForward: false, // Most recent first
    });

    return {
      exams: result.items,
      lastEvaluatedKey: result.lastEvaluatedKey,
    };
  }

  /**
   * Get exams by status
   */
  async getExamsByStatus(status: ExamStatus, limit?: number, lastEvaluatedKey?: Record<string, any>): Promise<{
    exams: Exam[];
    lastEvaluatedKey?: Record<string, any>;
  }> {
    logger.info('Getting exams by status', { status, limit });

    const result = await queryItems<Exam>({
      IndexName: 'GSI2',
      KeyConditionExpression: 'GSI2PK = :pk',
      ExpressionAttributeValues: {
        ':pk': `EXAM#STATUS#${status}`,
      },
      Limit: limit,
      ExclusiveStartKey: lastEvaluatedKey,
      ScanIndexForward: false, // Most recent first
    });

    return {
      exams: result.items,
      lastEvaluatedKey: result.lastEvaluatedKey,
    };
  }

  /**
   * Get active exams
   */
  async getActiveExams(limit?: number, lastEvaluatedKey?: Record<string, any>): Promise<{
    exams: Exam[];
    lastEvaluatedKey?: Record<string, any>;
  }> {
    return await this.getExamsByStatus('ACTIVE', limit, lastEvaluatedKey);
  }

  /**
   * Get published exams for course
   */
  async getPublishedExamsForCourse(courseId: string, limit?: number, lastEvaluatedKey?: Record<string, any>): Promise<{
    exams: Exam[];
    lastEvaluatedKey?: Record<string, any>;
  }> {
    logger.info('Getting published exams for course', { courseId, limit });

    const result = await queryItems<Exam>({
      IndexName: 'GSI1',
      KeyConditionExpression: 'GSI1PK = :pk',
      FilterExpression: 'isPublished = :published',
      ExpressionAttributeValues: {
        ':pk': `COURSE#${courseId}`,
        ':published': true,
      },
      Limit: limit,
      ExclusiveStartKey: lastEvaluatedKey,
      ScanIndexForward: false,
    });

    return {
      exams: result.items,
      lastEvaluatedKey: result.lastEvaluatedKey,
    };
  }
}

// Export singleton instance
export const examRepository = new ExamRepository();
