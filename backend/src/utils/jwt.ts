/**
 * JWT Utilities
 * Handle JWT token verification and claims extraction
 */

import type { APIGatewayProxyEvent } from 'aws-lambda';

export interface CognitoUser {
  sub: string; // Cognito user ID
  email: string;
  email_verified: boolean;
  'cognito:groups'?: string[];
  'cognito:username': string;
  aud: string;
  token_use: string;
  auth_time: number;
  iss: string;
  exp: number;
  iat: number;
}

/**
 * Extract JWT token from Authorization header
 */
export function extractToken(event: APIGatewayProxyEvent): string | null {
  const authHeader = event.headers.Authorization || event.headers.authorization;
  
  if (!authHeader) {
    return null;
  }

  // Format: "Bearer <token>"
  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return null;
  }

  return parts[1];
}

/**
 * Extract Cognito claims from API Gateway event
 * API Gateway automatically validates JWT and adds claims to requestContext
 */
export function extractCognitoUser(event: APIGatewayProxyEvent): CognitoUser | null {
  const claims = event.requestContext?.authorizer?.claims;
  
  if (!claims) {
    return null;
  }

  return {
    sub: claims.sub,
    email: claims.email,
    email_verified: claims.email_verified === 'true',
    'cognito:groups': claims['cognito:groups'] ? claims['cognito:groups'].split(',') : undefined,
    'cognito:username': claims['cognito:username'],
    aud: claims.aud,
    token_use: claims.token_use,
    auth_time: parseInt(claims.auth_time),
    iss: claims.iss,
    exp: parseInt(claims.exp),
    iat: parseInt(claims.iat),
  };
}

/**
 * Check if token is expired
 */
export function isTokenExpired(exp: number): boolean {
  const currentTime = Math.floor(Date.now() / 1000);
  return currentTime > exp;
}

/**
 * Get user ID from event (Cognito sub)
 */
export function getUserId(event: APIGatewayProxyEvent): string | null {
  const user = extractCognitoUser(event);
  return user?.sub || null;
}

/**
 * Get user email from event
 */
export function getUserEmail(event: APIGatewayProxyEvent): string | null {
  const user = extractCognitoUser(event);
  return user?.email || null;
}
