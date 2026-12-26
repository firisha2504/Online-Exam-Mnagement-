/**
 * Answer Repository
 * Data access layer for Answer entity
 */

import { getItem, putItem, updateItem, queryItems, buildUpdateExpression } from '../utils/dynamodb.js';
import { Answer, answerSK, createAnswer } from '../models/Answer.js';
import { logger } from '../utils/logger.js';

export class AnswerRepository {
  /**
   * Get answer by attempt and question
   */
  async getAnswer(attemptId: string, questionNumber: number, questionId: string): Promise<Answer | null> {
    logger.info('Getting answer', { attemptId, questionNumber, questionId });

    return await getItem<Answer>({
      Key: {
        PK: `ATTEMPT#${attemptId}`,
        SK: answerSK(questionNumber, questionId),
      },
    });
  }

  /**
   * Save answer (create or update)
   */
  async saveAnswer(data: Parameters<typeof createAnswer>[0]): Promise<Answer> {
    logger.info('Saving answer', { attemptId: data.attemptId, questionNumber: data.questionNumber });

    // Check if answer exists
    const existing = await this.getAnswer(data.attemptId, data.questionNumber, data.questionId);

    if (existing) {
      // Update existing answer
      const now = new Date().toISOString();
      const isAnswered = !!(data.selectedOption || data.answerText);

      const updated = await updateItem<Answer>({
        Key: {
          PK: `ATTEMPT#${data.attemptId}`,
          SK: answerSK(data.questionNumber, data.questionId),
        },
        UpdateExpression: 'SET selectedOption = :selectedOption, answerText = :answerText, isAnswered = :isAnswered, isMarkedForReview = :markedForReview, lastUpdatedAt = :now',
        ExpressionAttributeValues: {
          ':selectedOption': data.selectedOption || null,
          ':answerText': data.answerText || null,
          ':isAnswered': isAnswered,
          ':markedForReview': data.isMarkedForReview || false,
          ':now': now,
        },
      });

      return updated!;
    } else {
      // Create new answer
      const answer = createAnswer(data);

      await putItem({
        Item: answer,
      });

      return answer;
    }
  }

  /**
   * Mark answer for review
   */
  async markForReview(attemptId: string, questionNumber: number, questionId: string, marked: boolean): Promise<Answer | null> {
    logger.info('Marking answer for review', { attemptId, questionNumber, questionId, marked });

    return await updateItem<Answer>({
      Key: {
        PK: `ATTEMPT#${attemptId}`,
        SK: answerSK(questionNumber, questionId),
      },
      UpdateExpression: 'SET isMarkedForReview = :marked, lastUpdatedAt = :now',
      ExpressionAttributeValues: {
        ':marked': marked,
        ':now': new Date().toISOString(),
      },
    });
  }

  /**
   * Grade answer (auto or manual)
   */
  async gradeAnswer(
    attemptId: string,
    questionNumber: number,
    questionId: string,
    grading: {
      isCorrect: boolean;
      marksAwarded: number;
      feedback?: string;
      autoGraded: boolean;
    }
  ): Promise<Answer | null> {
    logger.info('Grading answer', { attemptId, questionNumber, questionId, grading });

    const updatedFields: Record<string, any> = {
      isCorrect: grading.isCorrect,
      marksAwarded: grading.marksAwarded,
      autoGraded: grading.autoGraded,
    };

    if (grading.feedback !== undefined) {
      updatedFields.feedback = grading.feedback;
    }

    const { UpdateExpression, ExpressionAttributeNames, ExpressionAttributeValues } =
      buildUpdateExpression(updatedFields);

    return await updateItem<Answer>({
      Key: {
        PK: `ATTEMPT#${attemptId}`,
        SK: answerSK(questionNumber, questionId),
      },
      UpdateExpression,
      ExpressionAttributeNames,
      ExpressionAttributeValues,
    });
  }

  /**
   * Get all answers for attempt
   */
  async getAnswersByAttempt(attemptId: string): Promise<Answer[]> {
    logger.info('Getting answers for attempt', { attemptId });

    const result = await queryItems<Answer>({
      KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk)',
      ExpressionAttributeValues: {
        ':pk': `ATTEMPT#${attemptId}`,
        ':sk': 'ANSWER#',
      },
    });

    // Sort by question number
    return result.items.sort((a, b) => a.questionNumber - b.questionNumber);
  }

  /**
   * Count answered questions for attempt
   */
  async countAnsweredQuestions(attemptId: string): Promise<number> {
    logger.info('Counting answered questions for attempt', { attemptId });

    const result = await queryItems<Answer>({
      KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk)',
      FilterExpression: 'isAnswered = :answered',
      ExpressionAttributeValues: {
        ':pk': `ATTEMPT#${attemptId}`,
        ':sk': 'ANSWER#',
        ':answered': true,
      },
      Select: 'COUNT',
    });

    return result.count || 0;
  }

  /**
   * Count questions marked for review
   */
  async countMarkedForReview(attemptId: string): Promise<number> {
    logger.info('Counting questions marked for review', { attemptId });

    const result = await queryItems<Answer>({
      KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk)',
      FilterExpression: 'isMarkedForReview = :marked',
      ExpressionAttributeValues: {
        ':pk': `ATTEMPT#${attemptId}`,
        ':sk': 'ANSWER#',
        ':marked': true,
      },
      Select: 'COUNT',
    });

    return result.count || 0;
  }

  /**
   * Bulk create answers (for initializing attempt)
   */
  async bulkCreateAnswers(answers: Answer[]): Promise<void> {
    logger.info('Bulk creating answers', { count: answers.length });

    // Note: Implement batch write logic here if needed
    for (const answer of answers) {
      await putItem({ Item: answer });
    }
  }
}

// Export singleton instance
export const answerRepository = new AnswerRepository();
