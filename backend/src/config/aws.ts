/**
 * AWS Configuration
 * Centralized AWS service configuration
 */

export const AWS_CONFIG = {
  region: process.env.AWS_REGION || 'us-east-1',
  dynamodb: {
    tableName: process.env.DYNAMODB_TABLE_NAME || 'OnlineExamSystem-dev',
  },
  s3: {
    bucketName: process.env.S3_BUCKET_NAME || '',
    presignedUrlExpiration: 900, // 15 minutes
  },
  cognito: {
    userPoolId: process.env.COGNITO_USER_POOL_ID || '',
    clientId: process.env.COGNITO_CLIENT_ID || '',
  },
};

export const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*', // Update with specific domain in production
  'Access-Control-Allow-Headers': 'Content-Type,X-Amz-Date,Authorization,X-Api-Key,X-Amz-Security-Token',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
};
