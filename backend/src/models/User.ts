/**
 * User Model
 * Represents a user in the system
 */

import type { BaseEntity, UserRole } from '../types/common.js';

export interface User extends BaseEntity {
  // Keys
  PK: `USER#${string}`;
  SK: 'PROFILE';
  
  // Identity
  userId: string;
  cognitoId: string;
  email: string;
  
  // Profile
  firstName: string;
  lastName: string;
  role: UserRole;
  profileImageKey?: string;
  
  // Status
  isActive: boolean;
  emailVerified: boolean;
  
  // Timestamps
  createdAt: string;
  updatedAt?: string;
  
  // Metadata
  entityType: 'USER';
  
  // GSI Keys
  GSI1PK: `USER#ROLE#${UserRole}`;
  GSI1SK: `USER#${string}`; // USER#{fullName}
}

/**
 * Create User primary key
 */
export function userPK(userId: string): `USER#${string}` {
  return `USER#${userId}`;
}

/**
 * Create User GSI1 keys
 */
export function userGSI1Keys(role: UserRole, fullName: string) {
  return {
    GSI1PK: `USER#ROLE#${role}` as const,
    GSI1SK: `USER#${fullName}` as `USER#${string}`,
  };
}

/**
 * Create a new User object
 */
export function createUser(data: {
  userId: string;
  cognitoId: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  profileImageKey?: string;
}): User {
  const now = new Date().toISOString();
  const fullName = `${data.firstName} ${data.lastName}`;

  return {
    PK: userPK(data.userId),
    SK: 'PROFILE',
    userId: data.userId,
    cognitoId: data.cognitoId,
    email: data.email,
    firstName: data.firstName,
    lastName: data.lastName,
    role: data.role,
    profileImageKey: data.profileImageKey,
    isActive: true,
    emailVerified: false,
    createdAt: now,
    entityType: 'USER',
    ...userGSI1Keys(data.role, fullName),
  };
}

/**
 * User safe output (without sensitive data)
 */
export interface UserOutput {
  userId: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  profileImageUrl?: string;
  isActive: boolean;
  emailVerified: boolean;
  createdAt: string;
  updatedAt?: string;
}

/**
 * Convert User to safe output format
 */
export function toUserOutput(user: User, profileImageUrl?: string): UserOutput {
  return {
    userId: user.userId,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role,
    profileImageUrl,
    isActive: user.isActive,
    emailVerified: user.emailVerified,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}
