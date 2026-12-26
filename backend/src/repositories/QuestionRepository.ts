/**
 * Question Repository
 * Data access layer for Question entity
 */

import { getItem, putItem, updateItem, queryItems, deleteItem, buildUpdateExpression } from '../utils/dynamodb.js';
import { Question, questionSK, createMultipleChoiceQuestion, createShortAnswerQuestion } from '../models/Question.js';
import { logger } from '../utils/logger.js';

export class QuestionRepository {
  /**
   * Get question by exam and question ID
   */
  async getQuestion(examId: string, questionNumber: number, questionId: string): Promise<Question | null> {
    logger.info('Getting question', { examId, questionNumber, questionId });

    return await getItem<Question>({
      Key: {
        PK: `EXAM#${examId}`,
        SK: questionSK(questionNumber, questionId),
      },
    });
  }

  /**
   * Create multiple choice question
   */
  async createMultipleChoiceQuestion(data: Parameters<typeof createMultipleChoiceQuestion>[0]): Promise<Question> {
    logger.info('Creating multiple choice question', { examId: data.examId, questionNumber: data.questionNumber });

    const question = createMultipleChoiceQuestion(data);

    await putItem({
      Item: question,
      ConditionExpression: 'attribute_not_exists(PK)',
    });

    return question;
  }

  /**
   * Create short answer question
   */
  async createShortAnswerQuestion(data: Parameters<typeof createShortAnswerQuestion>[0]): Promise<Question> {
    logger.info('Creating short answer question', { examId: data.examId, questionNumber: data.questionNumber });

    const question = createShortAnswerQuestion(data);

    await putItem({
      Item: question,
      ConditionExpression: 'attribute_not_exists(PK)',
    });

    return question;
  }

  /**
   * Update question
   */
  async updateQuestion(
    examId: string,
    questionNumber: number,
    questionId: string,
    updates: Partial<Omit<Question, 'PK' | 'SK' | 'examId' | 'questionId' | 'questionNumber' | 'entityType' | 'createdAt'>>
  ): Promise<Question | null> {
    logger.info('Updating question', { examId, questionNumber, questionId });

    const updatedFields: Record<string, any> = {
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    const { UpdateExpression, ExpressionAttributeNames, ExpressionAttributeValues } =
      buildUpdateExpression(updatedFields);

    return await updateItem<Question>({
      Key: {
        PK: `EXAM#${examId}`,
        SK: questionSK(questionNumber, questionId),
      },
      UpdateExpression,
      ExpressionAttributeNames,
      ExpressionAttributeValues,
      ConditionExpression: 'attribute_exists(PK)',
    });
  }

  /**
   * Deactivate question
   */
  async deactivateQuestion(examId: string, questionNumber: number, questionId: string): Promise<Question | null> {
    logger.info('Deactivating question', { examId, questionNumber, questionId });

    return await this.updateQuestion(examId, questionNumber, questionId, { isActive: false });
  }

  /**
   * Activate question
   */
  async activateQuestion(examId: string, questionNumber: number, questionId: string): Promise<Question | null> {
    logger.info('Activating question', { examId, questionNumber, questionId });

    return await this.updateQuestion(examId, questionNumber, questionId, { isActive: true });
  }

  /**
   * Get all questions for exam
   */
  async getQuestionsByExam(examId: string): Promise<Question[]> {
    logger.info('Getting questions for exam', { examId });

    const result = await queryItems<Question>({
      KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk)',
      ExpressionAttributeValues: {
        ':pk': `EXAM#${examId}`,
        ':sk': 'QUESTION#',
      },
    });

    // Sort by question number
    return result.items.sort((a, b) => a.questionNumber - b.questionNumber);
  }

  /**
   * Get active questions for exam
   */
  async getActiveQuestionsByExam(examId: string): Promise<Question[]> {
    logger.info('Getting active questions for exam', { examId });

    const result = await queryItems<Question>({
      KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk)',
      FilterExpression: 'isActive = :active',
      ExpressionAttributeValues: {
        ':pk': `EXAM#${examId}`,
        ':sk': 'QUESTION#',
        ':active': true,
      },
    });

    return result.items.sort((a, b) => a.questionNumber - b.questionNumber);
  }

  /**
   * Count questions for exam
   */
  async countQuestions(examId: string): Promise<number> {
    logger.info('Counting questions for exam', { examId });

    const result = await queryItems<Question>({
      KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk)',
      ExpressionAttributeValues: {
        ':pk': `EXAM#${examId}`,
        ':sk': 'QUESTION#',
      },
      Select: 'COUNT',
    });

    return result.count || 0;
  }

  /**
   * Delete question (hard delete - use with caution)
   */
  async deleteQuestion(examId: string, questionNumber: number, questionId: string): Promise<void> {
    logger.info('Deleting question', { examId, questionNumber, questionId });

    await deleteItem({
      Key: {
        PK: `EXAM#${examId}`,
        SK: questionSK(questionNumber, questionId),
      },
    });
  }

  /**
   * Bulk create questions
   */
  async bulkCreateQuestions(questions: Question[]): Promise<void> {
    logger.info('Bulk creating questions', { count: questions.length });

    // Note: Implement batch write logic here if needed
    // For now, we'll do sequential writes
    for (const question of questions) {
      await putItem({ Item: question });
    }
  }
}

// Export singleton instance
export const questionRepository = new QuestionRepository();
