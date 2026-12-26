/**
 * Result Repository
 * Data access layer for Result entity
 */

import { getItem, putItem, updateItem, queryItems } from '../utils/dynamodb.js';
import { Result, resultPK, createResult } from '../models/Result.js';
import { logger } from '../utils/logger.js';

export class ResultRepository {
  /**
   * Get result by exam and student
   */
  async getResult(examId: string, studentId: string): Promise<Result | null> {
    logger.info('Getting result', { examId, studentId });

    return await getItem<Result>({
      Key: {
        PK: resultPK(examId, studentId),
        SK: 'METADATA',
      },
    });
  }

  /**
   * Create result
   */
  async createResult(data: Parameters<typeof createResult>[0]): Promise<Result> {
    logger.info('Creating result', { examId: data.examId, studentId: data.studentId });

    const result = createResult(data);

    await putItem({
      Item: result,
      ConditionExpression: 'attribute_not_exists(PK)',
    });

    return result;
  }

  /**
   * Release result
   */
  async releaseResult(examId: string, studentId: string): Promise<Result | null> {
    logger.info('Releasing result', { examId, studentId });

    const now = new Date().toISOString();

    return await updateItem<Result>({
      Key: {
        PK: resultPK(examId, studentId),
        SK: 'METADATA',
      },
      UpdateExpression: 'SET isReleased = :released, releasedAt = :now',
      ExpressionAttributeValues: {
        ':released': true,
        ':now': now,
      },
      ConditionExpression: 'attribute_exists(PK)',
    });
  }

  /**
   * Update statistics (rank, averages)
   */
  async updateStatistics(
    examId: string,
    studentId: string,
    statistics: {
      rank?: number;
      classAverage?: number;
      highestScore?: number;
      lowestScore?: number;
    }
  ): Promise<Result | null> {
    logger.info('Updating result statistics', { examId, studentId, statistics });

    return await updateItem<Result>({
      Key: {
        PK: resultPK(examId, studentId),
        SK: 'METADATA',
      },
      UpdateExpression: 'SET #rank = :rank, classAverage = :avg, highestScore = :high, lowestScore = :low',
      ExpressionAttributeNames: {
        '#rank': 'rank',
      },
      ExpressionAttributeValues: {
        ':rank': statistics.rank,
        ':avg': statistics.classAverage,
        ':high': statistics.highestScore,
        ':low': statistics.lowestScore,
      },
      ConditionExpression: 'attribute_exists(PK)',
    });
  }

  /**
   * Get results for student
   */
  async getResultsByStudent(studentId: string, limit?: number, lastEvaluatedKey?: Record<string, any>): Promise<{
    results: Result[];
    lastEvaluatedKey?: Record<string, any>;
  }> {
    logger.info('Getting results for student', { studentId, limit });

    const result = await queryItems<Result>({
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
      results: result.items,
      lastEvaluatedKey: result.lastEvaluatedKey,
    };
  }

  /**
   * Get released results for student
   */
  async getReleasedResultsByStudent(studentId: string, limit?: number, lastEvaluatedKey?: Record<string, any>): Promise<{
    results: Result[];
    lastEvaluatedKey?: Record<string, any>;
  }> {
    logger.info('Getting released results for student', { studentId, limit });

    const result = await queryItems<Result>({
      IndexName: 'GSI1',
      KeyConditionExpression: 'GSI1PK = :pk',
      FilterExpression: 'isReleased = :released',
      ExpressionAttributeValues: {
        ':pk': `STUDENT#${studentId}`,
        ':released': true,
      },
      Limit: limit,
      ExclusiveStartKey: lastEvaluatedKey,
      ScanIndexForward: false,
    });

    return {
      results: result.items,
      lastEvaluatedKey: result.lastEvaluatedKey,
    };
  }

  /**
   * Get results for exam (sorted by score)
   */
  async getResultsByExam(examId: string, limit?: number, lastEvaluatedKey?: Record<string, any>): Promise<{
    results: Result[];
    lastEvaluatedKey?: Record<string, any>;
  }> {
    logger.info('Getting results for exam', { examId, limit });

    const result = await queryItems<Result>({
      IndexName: 'GSI2',
      KeyConditionExpression: 'GSI2PK = :pk',
      ExpressionAttributeValues: {
        ':pk': `EXAM#${examId}`,
      },
      Limit: limit,
      ExclusiveStartKey: lastEvaluatedKey,
      ScanIndexForward: false, // Highest score first
    });

    return {
      results: result.items,
      lastEvaluatedKey: result.lastEvaluatedKey,
    };
  }

  /**
   * Calculate exam statistics
   */
  async calculateExamStatistics(examId: string): Promise<{
    average: number;
    highest: number;
    lowest: number;
    count: number;
  }> {
    logger.info('Calculating exam statistics', { examId });

    const { results } = await this.getResultsByExam(examId);

    if (results.length === 0) {
      return { average: 0, highest: 0, lowest: 0, count: 0 };
    }

    const scores = results.map(r => r.obtainedMarks);
    const total = scores.reduce((sum, score) => sum + score, 0);
    const average = total / scores.length;
    const highest = Math.max(...scores);
    const lowest = Math.min(...scores);

    return {
      average: Math.round(average * 100) / 100,
      highest,
      lowest,
      count: results.length,
    };
  }

  /**
   * Calculate and update rankings for exam
   */
  async updateRankings(examId: string): Promise<void> {
    logger.info('Updating rankings for exam', { examId });

    const { results } = await this.getResultsByExam(examId);

    // Sort by score descending
    const sortedResults = results.sort((a, b) => b.obtainedMarks - a.obtainedMarks);

    // Calculate statistics
    const stats = await this.calculateExamStatistics(examId);

    // Update each result with rank and statistics
    for (let i = 0; i < sortedResults.length; i++) {
      const result = sortedResults[i];
      await this.updateStatistics(result.examId, result.studentId, {
        rank: i + 1,
        classAverage: stats.average,
        highestScore: stats.highest,
        lowestScore: stats.lowest,
      });
    }
  }
}

// Export singleton instance
export const resultRepository = new ResultRepository();
