/**
 * Role-Based Access Control Middleware
 * Check user roles and permissions
 */

import type { UserRole } from '../types/common.js';
import { logger } from '../utils/logger.js';

export interface UserWithRole {
  userId: string;
  email: string;
  role: UserRole;
}

/**
 * Check if user has required role
 */
export function hasRole(user: UserWithRole, requiredRole: UserRole): boolean {
  return user.role === requiredRole;
}

/**
 * Check if user has any of the required roles
 */
export function hasAnyRole(user: UserWithRole, requiredRoles: UserRole[]): boolean {
  return requiredRoles.includes(user.role);
}

/**
 * Require specific role
 * Throws error if user doesn't have required role
 */
export function requireRole(user: UserWithRole, requiredRole: UserRole): void {
  if (!hasRole(user, requiredRole)) {
    logger.warn('Authorization failed: Insufficient permissions', {
      userId: user.userId,
      userRole: user.role,
      requiredRole,
    });
    throw new Error('FORBIDDEN');
  }
}

/**
 * Require any of the specified roles
 * Throws error if user doesn't have any of the required roles
 */
export function requireAnyRole(user: UserWithRole, requiredRoles: UserRole[]): void {
  if (!hasAnyRole(user, requiredRoles)) {
    logger.warn('Authorization failed: Insufficient permissions', {
      userId: user.userId,
      userRole: user.role,
      requiredRoles,
    });
    throw new Error('FORBIDDEN');
  }
}

/**
 * Check if user is administrator
 */
export function isAdministrator(user: UserWithRole): boolean {
  return user.role === 'ADMINISTRATOR';
}

/**
 * Check if user is instructor
 */
export function isInstructor(user: UserWithRole): boolean {
  return user.role === 'INSTRUCTOR';
}

/**
 * Check if user is student
 */
export function isStudent(user: UserWithRole): boolean {
  return user.role === 'STUDENT';
}

/**
 * Require administrator role
 */
export function requireAdministrator(user: UserWithRole): void {
  requireRole(user, 'ADMINISTRATOR');
}

/**
 * Require instructor role
 */
export function requireInstructor(user: UserWithRole): void {
  requireRole(user, 'INSTRUCTOR');
}

/**
 * Require student role
 */
export function requireStudent(user: UserWithRole): void {
  requireRole(user, 'STUDENT');
}

/**
 * Require instructor or administrator role
 */
export function requireInstructorOrAdmin(user: UserWithRole): void {
  requireAnyRole(user, ['INSTRUCTOR', 'ADMINISTRATOR']);
}
