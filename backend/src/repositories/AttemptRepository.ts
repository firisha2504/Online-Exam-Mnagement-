/**
 * Attempt Repository
 * Data access layer for Attempt entity
 */

import { getItem, putItem, updateItem, queryItems, buildUpdateExpression } from '../utils/dynamodb.js';
import { Attempt, attemptPK, createAttempt, AttemptStatus } from '../models/Attempt.js';
import { logger } from '../utils/logger.js';

export class AttemptRepository {
  /**
   * Get attempt by ID
   */
  async getAttemptById(attemptId: string): Promise<Attempt | null> {
    logger.info('Getting attempt by ID', { attemptId });

    return await getItem<Attempt>({
      Key: {
        PK: attemptPK(attemptId),
        SK: 'METADATA',
      },
    });
  }

  /**
   * Create new attempt
   */
  async createAttempt(data: Parameters<typeof createAttempt>[0]): Promise<Attempt> {
    logger.info('Creating attempt', { examId: data.examId, studentId: data.studentId });

    const attempt = createAttempt(data);

    await putItem({
      Item: attempt,
      ConditionExpression: 'attribute_not_exists(PK)',
    });

    return attempt;
  }

  /**
   * Update attempt
   */
  async updateAttempt(
    attemptId: string,
    updates: Partial<Omit<Attempt, 'PK' | 'SK' | 'attemptId' | 'examId' | 'studentId' | 'courseId' | 'entityType' | 'startedAt'>>
  ): Promise<Attempt | null> {
    logger.info('Updating attempt', { attemptId, updates });

    const { UpdateExpression, ExpressionAttributeNames, ExpressionAttributeValues } =
      buildUpdateExpression(updates);

    return await updateItem<Attempt>({
      Key: {
        PK: attemptPK(attemptId),
        SK: 'METADATA',
      },
      UpdateExpression,
      ExpressionAttributeNames,
      ExpressionAttributeValues,
      ConditionExpression: 'attribute_exists(PK)',
    });
  }

  /**
   * Submit attempt (with conditional check to prevent double submission)
   */
  async submitAttempt(attemptId: string, timeSpentMinutes: number): Promise<Attempt | null> {
    logger.info('Submitting attempt', { attemptId, timeSpentMinutes });

    const now = new Date().toISOString();

    return await updateItem<Attempt>({
      Key: {
        PK: attemptPK(attemptId),
        SK: 'METADATA',
      },
      UpdateExpression: 'SET #status = :submitted, submittedAt = :now, timeSpentMinutes = :timeSpent',
      ExpressionAttributeNames: {
        '#status': 'status',
      },
      ExpressionAttributeValues: {
        ':submitted': 'SUBMITTED',
        ':inProgress': 'IN_PROGRESS',
        ':now': now,
        ':timeSpent': timeSpentMinutes,
      },
      ConditionExpression: '#status = :inProgress',
    });
  }

  /**
   * Auto-submit attempt (when time expires)
   */
  async autoSubmitAttempt(attemptId: string, timeSpentMinutes: number): Promise<Attempt | null> {
    logger.info('Auto-submitting attempt', { attemptId, timeSpentMinutes });

    const now = new Date().toISOString();

    return await updateItem<Attempt>({
      Key: {
        PK: attemptPK(attemptId),
        SK: 'METADATA',
      },
      UpdateExpression: 'SET #status = :autoSubmitted, submittedAt = :now, timeSpentMinutes = :timeSpent',
      ExpressionAttributeNames: {
        '#status': 'status',
      },
      ExpressionAttributeValues: {
        ':autoSubmitted': 'AUTO_SUBMITTED',
        ':inProgress': 'IN_PROGRESS',
        ':now': now,
        ':timeSpent': timeSpentMinutes,
      },
      ConditionExpression: '#status = :inProgress',
    });
  }

  /**
   * Mark attempt as graded
   */
  async gradeAttempt(attemptId: string, grading: {
    autoGradedMarks: number;
    manualGradedMarks: number;
    totalObtainedMarks: number;
    percentage: number;
    grade: string;
    result: 'PASS' | 'FAIL';
    requiresManualGrading: boolean;
  }): Promise<Attempt | null> {
    logger.info('Grading attempt', { attemptId, grading });

    return await this.updateAttempt(attemptId, {
      ...grading,
      status: 'GRADED',
    });
  }

  /**
   * Release result
   */
  async releaseResult(attemptId: string): Promise<Attempt | null> {
    logger.info('Releasing result', { attemptId });

    return await this.updateAttempt(attemptId, { isResultReleased: true });
  }

  /**
   * Increment answered questions
   */
  async incrementAnsweredQuestions(attemptId: string): Promise<void> {
    logger.info('Incrementing answered questions', { attemptId });

    await updateItem({
      Key: {
        PK: attemptPK(attemptId),
        SK: 'METADATA',
      },
      UpdateExpression: 'ADD answeredQuestions :inc',
      ExpressionAttributeValues: {
        ':inc': 1,
      },
    });
  }

  /**
   * Increment marked for review
   */
  async incrementMarkedForReview(attemptId: string): Promise<void> {
    logger.info('Incrementing marked for review', { attemptId });

    await updateItem({
      Key: {
        PK: attemptPK(attemptId),
        SK: 'METADATA',
      },
      UpdateExpression: 'ADD markedForReview :inc',
      ExpressionAttributeValues: {
        ':inc': 1,
      },
    });
  }

  /**
   * Check if student has existing attempt for exam
   */
  async getExistingAttempt(examId: string, studentId: string): Promise<Attempt | null> {
    logger.info('Checking existing attempt', { examId, studentId });

    const result = await queryItems<Attempt>({
      IndexName: 'GSI2',
      KeyConditionExpression: 'GSI2PK = :pk AND GSI2SK = :sk',
      ExpressionAttributeValues: {
        ':pk': `EXAM#${examId}`,
        ':sk': `ATTEMPT#${studentId}`,
      },
      Limit: 1,
    });

    return result.items[0] || null;
  }

  /**
   * Get attempts by student
   */
  async getAttemptsByStudent(studentId: string, limit?: number, lastEvaluatedKey?: Record<string, any>): Promise<{
    attempts: Attempt[];
    lastEvaluatedKey?: Record<string, any>;
  }> {
    logger.info('Getting attempts by student', { studentId, limit });

    const result = await queryItems<Attempt>({
      IndexName: 'GSI1',
      KeyConditionExpression: 'GSI1PK = :pk',
      ExpressionAttributeValues: {
        ':pk': `STUDENT#${studentId}`,
      },
      Limit: limit,
      ExclusiveStartKey: lastEvaluatedKey,
      ScanIndexForward: false, // Most recent first
    });

    return {
      attempts: result.items,
      lastEvaluatedKey: result.lastEvaluatedKey,
    };
  }

  /**
   * Get attempts for exam
   */
  async getAttemptsByExam(examId: string, limit?: number, lastEvaluatedKey?: Record<string, any>): Promise<{
    attempts: Attempt[];
    lastEvaluatedKey?: Record<string, any>;
  }> {
    logger.info('Getting attempts for exam', { examId, limit });

    const result = await queryItems<Attempt>({
      IndexName: 'GSI2',
      KeyConditionExpression: 'GSI2PK = :pk',
      ExpressionAttributeValues: {
        ':pk': `EXAM#${examId}`,
      },
      Limit: limit,
      ExclusiveStartKey: lastEvaluatedKey,
    });

    return {
      attempts: result.items,
      lastEvaluatedKey: result.lastEvaluatedKey,
    };
  }

  /**
   * Get attempts by status for exam
   */
  async getAttemptsByExamAndStatus(examId: string, status: AttemptStatus, limit?: number, lastEvaluatedKey?: Record<string, any>): Promise<{
    attempts: Attempt[];
    lastEvaluatedKey?: Record<string, any>;
  }> {
    logger.info('Getting attempts by exam and status', { examId, status, limit });

    const result = await queryItems<Attempt>({
      IndexName: 'GSI2',
      KeyConditionExpression: 'GSI2PK = :pk',
      FilterExpression: '#status = :status',
      ExpressionAttributeNames: {
        '#status': 'status',
      },
      ExpressionAttributeValues: {
        ':pk': `EXAM#${examId}`,
        ':status': status,
      },
      Limit: limit,
      ExclusiveStartKey: lastEvaluatedKey,
    });

    return {
      attempts: result.items,
      lastEvaluatedKey: result.lastEvaluatedKey,
    };
  }
}

// Export singleton instance
export const attemptRepository = new AttemptRepository();
