/**
 * Authentication Middleware
 * Verify user authentication and extract user information
 */

import type { APIGatewayProxyEvent } from 'aws-lambda';
import { extractCognitoUser, isTokenExpired } from '../utils/jwt.js';
import { logger } from '../utils/logger.js';

export interface AuthenticatedUser {
  userId: string;
  email: string;
  emailVerified: boolean;
  cognitoUsername: string;
}

/**
 * Verify user is authenticated
 * API Gateway Cognito Authorizer validates JWT before Lambda execution
 * This middleware extracts user information from validated claims
 */
export function requireAuth(event: APIGatewayProxyEvent): AuthenticatedUser {
  const user = extractCognitoUser(event);

  if (!user) {
    logger.warn('Authentication failed: No Cognito claims found', {
      path: event.path,
      method: event.httpMethod,
    });
    throw new Error('UNAUTHORIZED');
  }

  // Check token expiration
  if (isTokenExpired(user.exp)) {
    logger.warn('Authentication failed: Token expired', {
      userId: user.sub,
      exp: user.exp,
    });
    throw new Error('TOKEN_EXPIRED');
  }

  logger.info('User authenticated', {
    userId: user.sub,
    email: user.email,
  });

  return {
    userId: user.sub,
    email: user.email,
    emailVerified: user.email_verified,
    cognitoUsername: user['cognito:username'],
  };
}

/**
 * Optional authentication - returns user if authenticated, null otherwise
 */
export function optionalAuth(event: APIGatewayProxyEvent): AuthenticatedUser | null {
  try {
    return requireAuth(event);
  } catch {
    return null;
  }
}
