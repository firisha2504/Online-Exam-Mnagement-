/**
 * User Repository
 * Data access layer for User entity
 */

import { getItem, putItem, updateItem, queryItems, buildUpdateExpression } from '../utils/dynamodb.js';
import { User, userPK, createUser } from '../models/User.js';
import type { UserRole } from '../types/common.js';
import { logger } from '../utils/logger.js';

export class UserRepository {
  /**
   * Get user by ID
   */
  async getUserById(userId: string): Promise<User | null> {
    logger.info('Getting user by ID', { userId });

    return await getItem<User>({
      Key: {
        PK: userPK(userId),
        SK: 'PROFILE',
      },
    });
  }

  /**
   * Get user by Cognito ID
   */
  async getUserByCognitoId(cognitoId: string): Promise<User | null> {
    logger.info('Getting user by Cognito ID', { cognitoId });

    // We need to scan or use a GSI for this
    // For now, we'll store cognitoId as userId for simplicity
    // In production, you might want a GSI on cognitoId
    return await this.getUserById(cognitoId);
  }

  /**
   * Get user by email
   */
  async getUserByEmail(email: string): Promise<User | null> {
    logger.info('Getting user by email', { email });

    // This requires a GSI on email or a scan
    // For now, we'll use query with GSI1 and filter
    // In production, consider adding email to GSI
    throw new Error('Not implemented - requires email GSI');
  }

  /**
   * Create new user
   */
  async createUser(data: {
    userId: string;
    cognitoId: string;
    email: string;
    firstName: string;
    lastName: string;
    role: UserRole;
    profileImageKey?: string;
  }): Promise<User> {
    logger.info('Creating user', { userId: data.userId, email: data.email });

    const user = createUser(data);

    await putItem({
      Item: user,
      ConditionExpression: 'attribute_not_exists(PK)',
    });

    return user;
  }

  /**
   * Update user
   */
  async updateUser(
    userId: string,
    updates: {
      firstName?: string;
      lastName?: string;
      profileImageKey?: string;
      isActive?: boolean;
      emailVerified?: boolean;
    }
  ): Promise<User | null> {
    logger.info('Updating user', { userId, updates });

    // If name changed, update GSI1SK
    const user = await this.getUserById(userId);
    if (!user) {
      return null;
    }

    const updatedFields: Record<string, any> = {
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    // Update GSI1SK if name changed
    if (updates.firstName || updates.lastName) {
      const firstName = updates.firstName || user.firstName;
      const lastName = updates.lastName || user.lastName;
      const fullName = `${firstName} ${lastName}`;
      updatedFields.GSI1SK = `USER#${fullName}`;
    }

    const { UpdateExpression, ExpressionAttributeNames, ExpressionAttributeValues } =
      buildUpdateExpression(updatedFields);

    return await updateItem<User>({
      Key: {
        PK: userPK(userId),
        SK: 'PROFILE',
      },
      UpdateExpression,
      ExpressionAttributeNames,
      ExpressionAttributeValues,
      ConditionExpression: 'attribute_exists(PK)',
    });
  }

  /**
   * Deactivate user
   */
  async deactivateUser(userId: string): Promise<User | null> {
    logger.info('Deactivating user', { userId });

    return await this.updateUser(userId, { isActive: false });
  }

  /**
   * Activate user
   */
  async activateUser(userId: string): Promise<User | null> {
    logger.info('Activating user', { userId });

    return await this.updateUser(userId, { isActive: true });
  }

  /**
   * Get users by role
   */
  async getUsersByRole(role: UserRole, limit?: number, lastEvaluatedKey?: Record<string, any>): Promise<{
    users: User[];
    lastEvaluatedKey?: Record<string, any>;
  }> {
    logger.info('Getting users by role', { role, limit });

    const result = await queryItems<User>({
      IndexName: 'GSI1',
      KeyConditionExpression: 'GSI1PK = :pk',
      ExpressionAttributeValues: {
        ':pk': `USER#ROLE#${role}`,
      },
      Limit: limit,
      ExclusiveStartKey: lastEvaluatedKey,
    });

    return {
      users: result.items,
      lastEvaluatedKey: result.lastEvaluatedKey,
    };
  }

  /**
   * Get all users (paginated)
   */
  async getAllUsers(limit?: number, lastEvaluatedKey?: Record<string, any>): Promise<{
    users: User[];
    lastEvaluatedKey?: Record<string, any>;
  }> {
    logger.info('Getting all users', { limit });

    const result = await queryItems<User>({
      KeyConditionExpression: 'begins_with(PK, :pk) AND SK = :sk',
      ExpressionAttributeValues: {
        ':pk': 'USER#',
        ':sk': 'PROFILE',
      },
      Limit: limit,
      ExclusiveStartKey: lastEvaluatedKey,
    });

    return {
      users: result.items,
      lastEvaluatedKey: result.lastEvaluatedKey,
    };
  }
}

// Export singleton instance
export const userRepository = new UserRepository();
