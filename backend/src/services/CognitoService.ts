/**
 * Cognito Service
 * Handle AWS Cognito operations
 */

import {
  CognitoIdentityProviderClient,
  AdminCreateUserCommand,
  AdminSetUserPasswordCommand,
  AdminGetUserCommand,
  AdminUpdateUserAttributesCommand,
  AdminDisableUserCommand,
  AdminEnableUserCommand,
  type AdminCreateUserCommandInput,
  type AdminSetUserPasswordCommandInput,
} from '@aws-sdk/client-cognito-identity-provider';
import { AWS_CONFIG } from '../config/aws.js';
import { logger } from '../utils/logger.js';
import type { UserRole } from '../types/common.js';

const cognitoClient = new CognitoIdentityProviderClient({
  region: AWS_CONFIG.region,
});

export class CognitoService {
  /**
   * Create a new user in Cognito
   */
  async createUser(data: {
    email: string;
    firstName: string;
    lastName: string;
    role: UserRole;
    temporaryPassword?: string;
  }): Promise<{ userId: string; cognitoUsername: string }> {
    logger.info('Creating Cognito user', { email: data.email });

    try {
      const params: AdminCreateUserCommandInput = {
        UserPoolId: AWS_CONFIG.cognito.userPoolId,
        Username: data.email,
        UserAttributes: [
          {
            Name: 'email',
            Value: data.email,
          },
          {
            Name: 'email_verified',
            Value: 'true', // Auto-verify for admin-created users
          },
          {
            Name: 'name',
            Value: `${data.firstName} ${data.lastName}`,
          },
          {
            Name: 'custom:role',
            Value: data.role,
          },
        ],
        DesiredDeliveryMediums: ['EMAIL'],
        MessageAction: data.temporaryPassword ? 'SUPPRESS' : 'RESEND',
      };

      const command = new AdminCreateUserCommand(params);
      const response = await cognitoClient.send(command);

      const cognitoUsername = response.User?.Username || data.email;
      const userId = response.User?.Attributes?.find(attr => attr.Name === 'sub')?.Value || cognitoUsername;

      // Set permanent password if provided
      if (data.temporaryPassword) {
        await this.setUserPassword(cognitoUsername, data.temporaryPassword, true);
      }

      logger.info('Cognito user created successfully', { userId, email: data.email });

      return {
        userId,
        cognitoUsername,
      };
    } catch (error) {
      logger.error('Failed to create Cognito user', error);
      throw error;
    }
  }

  /**
   * Set user password
   */
  async setUserPassword(
    username: string,
    password: string,
    permanent: boolean = false
  ): Promise<void> {
    logger.info('Setting user password', { username });

    try {
      const params: AdminSetUserPasswordCommandInput = {
        UserPoolId: AWS_CONFIG.cognito.userPoolId,
        Username: username,
        Password: password,
        Permanent: permanent,
      };

      const command = new AdminSetUserPasswordCommand(params);
      await cognitoClient.send(command);

      logger.info('User password set successfully', { username });
    } catch (error) {
      logger.error('Failed to set user password', error);
      throw error;
    }
  }

  /**
   * Get user from Cognito
   */
  async getUser(username: string): Promise<any> {
    logger.info('Getting Cognito user', { username });

    try {
      const command = new AdminGetUserCommand({
        UserPoolId: AWS_CONFIG.cognito.userPoolId,
        Username: username,
      });

      const response = await cognitoClient.send(command);
      return response;
    } catch (error) {
      logger.error('Failed to get Cognito user', error);
      throw error;
    }
  }

  /**
   * Update user attributes
   */
  async updateUserAttributes(
    username: string,
    attributes: Array<{ Name: string; Value: string }>
  ): Promise<void> {
    logger.info('Updating user attributes', { username });

    try {
      const command = new AdminUpdateUserAttributesCommand({
        UserPoolId: AWS_CONFIG.cognito.userPoolId,
        Username: username,
        UserAttributes: attributes,
      });

      await cognitoClient.send(command);
      logger.info('User attributes updated successfully', { username });
    } catch (error) {
      logger.error('Failed to update user attributes', error);
      throw error;
    }
  }

  /**
   * Disable user
   */
  async disableUser(username: string): Promise<void> {
    logger.info('Disabling Cognito user', { username });

    try {
      const command = new AdminDisableUserCommand({
        UserPoolId: AWS_CONFIG.cognito.userPoolId,
        Username: username,
      });

      await cognitoClient.send(command);
      logger.info('User disabled successfully', { username });
    } catch (error) {
      logger.error('Failed to disable user', error);
      throw error;
    }
  }

  /**
   * Enable user
   */
  async enableUser(username: string): Promise<void> {
    logger.info('Enabling Cognito user', { username });

    try {
      const command = new AdminEnableUserCommand({
        UserPoolId: AWS_CONFIG.cognito.userPoolId,
        Username: username,
      });

      await cognitoClient.send(command);
      logger.info('User enabled successfully', { username });
    } catch (error) {
      logger.error('Failed to enable user', error);
      throw error;
    }
  }
}

// Export singleton instance
export const cognitoService = new CognitoService();
