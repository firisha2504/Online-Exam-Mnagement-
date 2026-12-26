/**
 * Common Type Definitions
 * Shared types across the backend
 */

export type UserRole = 'ADMINISTRATOR' | 'INSTRUCTOR' | 'STUDENT';

export type ExamStatus = 'DRAFT' | 'SCHEDULED' | 'ACTIVE' | 'COMPLETED' | 'ARCHIVED';

export type QuestionType = 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'SHORT_ANSWER' | 'ESSAY';

export type AttemptStatus = 'IN_PROGRESS' | 'SUBMITTED' | 'AUTO_SUBMITTED' | 'GRADED';

export type Grade = 'A' | 'B' | 'C' | 'D' | 'F';

export type Result = 'PASS' | 'FAIL';

export interface DynamoDBKey {
  PK: string;
  SK: string;
}

export interface GSIKey {
  GSI1PK?: string;
  GSI1SK?: string;
  GSI2PK?: string;
  GSI2SK?: string;
}

export interface BaseEntity extends DynamoDBKey, GSIKey {
  entityType: string;
  createdAt: string;
  updatedAt?: string;
}

export interface PaginationParams {
  limit?: number;
  lastEvaluatedKey?: string;
}

export interface PaginationResult<T> {
  items: T[];
  lastEvaluatedKey?: Record<string, any>;
  hasMore: boolean;
  count: number;
}
