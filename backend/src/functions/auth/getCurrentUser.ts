/**
 * Get Current User Lambda Function
 * Returns authenticated user's profile
 * 
 * API: GET /me
 * Auth: Required
 */

import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { successResponse, errorResponse } from '../../utils/response.js';
import { logger } from '../../utils/logger.js';
import { requireAuth } from '../../middleware/authMiddleware.js';
import { userRepository } from '../../repositories/UserRepository.js';
import { toUserOutput } from '../../models/User.js';

export const handler = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
  try {
    logger.info('GetCurrentUser function started', {
      path: event.path,
      method: event.httpMethod,
    });

    // 1. Authenticate user
    const authUser = requireAuth(event);
    logger.info('User authenticated', { userId: authUser.userId });

    // 2. Get user profile from DynamoDB
    const user = await userRepository.getUserById(authUser.userId);

    if (!user) {
      logger.warn('User profile not found in database', {
        userId: authUser.userId,
      });
      return errorResponse(404, 'USER_NOT_FOUND', 'User profile not found');
    }

    // 3. Check if user is active
    if (!user.isActive) {
      logger.warn('User account is deactivated', { userId: user.userId });
      return errorResponse(403, 'ACCOUNT_DEACTIVATED', 'Your account has been deactivated');
    }

    // 4. Return user profile (without sensitive data)
    const userOutput = toUserOutput(user);

    logger.info('GetCurrentUser function completed successfully', {
      userId: user.userId,
    });

    return successResponse(200, userOutput);
    
  } catch (error: any) {
    logger.error('GetCurrentUser function failed', error);

    if (error.message === 'UNAUTHORIZED') {
      return errorResponse(401, 'UNAUTHORIZED', 'Authentication required');
    }

    if (error.message === 'TOKEN_EXPIRED') {
      return errorResponse(401, 'TOKEN_EXPIRED', 'Your session has expired. Please login again');
    }

    return errorResponse(
      500,
      'INTERNAL_ERROR',
      'An error occurred while retrieving user profile'
    );
  }
};
