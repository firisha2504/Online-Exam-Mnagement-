/**
 * API Response Utilities
 * Standard response formatters for API Gateway
 */

import { CORS_HEADERS } from '../config/aws.js';
import type { APIGatewayProxyResult } from 'aws-lambda';

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  pagination?: {
    lastEvaluatedKey?: string;
    hasMore: boolean;
    count: number;
  };
}

/**
 * Success response helper
 */
export function successResponse<T>(
  statusCode: number,
  data: T,
  message?: string
): APIGatewayProxyResult {
  const response: ApiResponse<T> = {
    success: true,
    data,
  };

  if (message) {
    response.message = message;
  }

  return {
    statusCode,
    headers: CORS_HEADERS,
    body: JSON.stringify(response),
  };
}

/**
 * Error response helper
 */
export function errorResponse(
  statusCode: number,
  code: string,
  message: string,
  details?: any
): APIGatewayProxyResult {
  const response: ApiResponse = {
    success: false,
    error: {
      code,
      message,
      ...(details && { details }),
    },
  };

  return {
    statusCode,
    headers: CORS_HEADERS,
    body: JSON.stringify(response),
  };
}

/**
 * Paginated response helper
 */
export function paginatedResponse<T>(
  data: T[],
  lastEvaluatedKey?: Record<string, any>
): APIGatewayProxyResult {
  const response: ApiResponse<T[]> = {
    success: true,
    data,
    pagination: {
      lastEvaluatedKey: lastEvaluatedKey ? JSON.stringify(lastEvaluatedKey) : undefined,
      hasMore: !!lastEvaluatedKey,
      count: data.length,
    },
  };

  return {
    statusCode: 200,
    headers: CORS_HEADERS,
    body: JSON.stringify(response),
  };
}
