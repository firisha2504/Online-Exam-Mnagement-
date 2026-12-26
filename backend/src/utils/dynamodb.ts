/**
 * DynamoDB Utilities
 * Helper functions for DynamoDB operations
 */

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  UpdateCommand,
  DeleteCommand,
  QueryCommand,
  type GetCommandInput,
  type PutCommandInput,
  type UpdateCommandInput,
  type DeleteCommandInput,
  type QueryCommandInput,
} from '@aws-sdk/lib-dynamodb';
import { AWS_CONFIG } from '../config/aws.js';
import { logger } from './logger.js';

// Create DynamoDB client
const client = new DynamoDBClient({ region: AWS_CONFIG.region });

// Create DocumentClient for easier item manipulation
export const dynamoDb = DynamoDBDocumentClient.from(client, {
  marshallOptions: {
    removeUndefinedValues: true,
    convertEmptyValues: false,
  },
  unmarshallOptions: {
    wrapNumbers: false,
  },
});

/**
 * Get item from DynamoDB
 */
export async function getItem<T>(params: Omit<GetCommandInput, 'TableName'>): Promise<T | null> {
  try {
    const command = new GetCommand({
      TableName: AWS_CONFIG.dynamodb.tableName,
      ...params,
    });

    const result = await dynamoDb.send(command);
    return (result.Item as T) || null;
  } catch (error) {
    logger.error('DynamoDB GetItem failed', error, params);
    throw error;
  }
}

/**
 * Put item into DynamoDB
 */
export async function putItem(params: Omit<PutCommandInput, 'TableName'>): Promise<void> {
  try {
    const command = new PutCommand({
      TableName: AWS_CONFIG.dynamodb.tableName,
      ...params,
    });

    await dynamoDb.send(command);
  } catch (error) {
    logger.error('DynamoDB PutItem failed', error, params);
    throw error;
  }
}

/**
 * Update item in DynamoDB
 */
export async function updateItem<T>(params: Omit<UpdateCommandInput, 'TableName'>): Promise<T | null> {
  try {
    const command = new UpdateCommand({
      TableName: AWS_CONFIG.dynamodb.tableName,
      ReturnValues: 'ALL_NEW',
      ...params,
    });

    const result = await dynamoDb.send(command);
    return (result.Attributes as T) || null;
  } catch (error) {
    logger.error('DynamoDB UpdateItem failed', error, params);
    throw error;
  }
}

/**
 * Delete item from DynamoDB
 */
export async function deleteItem(params: Omit<DeleteCommandInput, 'TableName'>): Promise<void> {
  try {
    const command = new DeleteCommand({
      TableName: AWS_CONFIG.dynamodb.tableName,
      ...params,
    });

    await dynamoDb.send(command);
  } catch (error) {
    logger.error('DynamoDB DeleteItem failed', error, params);
    throw error;
  }
}

/**
 * Query items from DynamoDB
 */
export async function queryItems<T>(params: Omit<QueryCommandInput, 'TableName'>): Promise<{
  items: T[];
  lastEvaluatedKey?: Record<string, any>;
  count?: number;
}> {
  try {
    const command = new QueryCommand({
      TableName: AWS_CONFIG.dynamodb.tableName,
      ...params,
    });

    const result = await dynamoDb.send(command);
    
    return {
      items: (result.Items as T[]) || [],
      lastEvaluatedKey: result.LastEvaluatedKey,
      count: result.Count,
    };
  } catch (error) {
    logger.error('DynamoDB Query failed', error, params);
    throw error;
  }
}

/**
 * Build update expression for DynamoDB
 */
export function buildUpdateExpression(updates: Record<string, any>): {
  UpdateExpression: string;
  ExpressionAttributeNames: Record<string, string>;
  ExpressionAttributeValues: Record<string, any>;
} {
  const setExpressions: string[] = [];
  const expressionAttributeNames: Record<string, string> = {};
  const expressionAttributeValues: Record<string, any> = {};

  let index = 0;
  for (const [key, value] of Object.entries(updates)) {
    if (value !== undefined) {
      const nameKey = `#attr${index}`;
      const valueKey = `:val${index}`;
      
      setExpressions.push(`${nameKey} = ${valueKey}`);
      expressionAttributeNames[nameKey] = key;
      expressionAttributeValues[valueKey] = value;
      
      index++;
    }
  }

  return {
    UpdateExpression: `SET ${setExpressions.join(', ')}`,
    ExpressionAttributeNames: expressionAttributeNames,
    ExpressionAttributeValues: expressionAttributeValues,
  };
}
