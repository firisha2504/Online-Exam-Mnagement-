# Backend - Online Examination System

AWS Lambda functions built with Node.js and TypeScript.

## Tech Stack

- **Node.js 18**: Runtime environment
- **TypeScript**: Type safety
- **AWS SDK v3**: AWS service integration
- **AWS Lambda**: Serverless compute

## Project Structure

```
src/
├── functions/      # Lambda function handlers
│   ├── auth/      # Authentication functions
│   ├── users/     # User management
│   ├── courses/   # Course management
│   ├── exams/     # Exam management
│   ├── questions/ # Question management
│   ├── attempts/  # Exam attempt functions
│   ├── results/   # Results and grading
│   └── storage/   # S3 file operations
├── services/       # Business logic layer
├── repositories/   # Data access layer (DynamoDB)
├── middleware/     # Auth, validation, error handling
├── validators/     # Input validation schemas
├── models/         # Data models and types
├── utils/          # Utility functions
├── config/         # Configuration
└── types/          # TypeScript type definitions
```

## Development

### Install Dependencies

```bash
npm install
```

### Build TypeScript

```bash
npm run build
```

### Watch Mode (Auto-rebuild on changes)

```bash
npm run watch
```

### Lint Code

```bash
npm run lint
```

## AWS Services Integration

### DynamoDB
- Single-table design
- 9 entities with GSIs
- Conditional writes for data integrity
- On-demand billing mode

### S3
- Private bucket
- Presigned URLs for uploads/downloads
- File type and size validation
- Lifecycle policies for cleanup

### Cognito
- User authentication
- JWT token generation
- Password policies
- MFA support (optional)

### Lambda
- 25+ functions planned
- Modular architecture
- Shared utilities and middleware
- CloudWatch logging

## Environment Variables

The following environment variables are set by SAM template:

```
DYNAMODB_TABLE_NAME=OnlineExamSystem-dev
S3_BUCKET_NAME=online-exam-system-123456789012-dev
NODE_ENV=dev
LOG_LEVEL=info
```

## Lambda Function Pattern

Each Lambda function follows this structure:

```typescript
import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { successResponse, errorResponse } from '../../utils/response';
import { logger } from '../../utils/logger';

export const handler = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
  try {
    logger.info('Function started', { path: event.path });
    
    // 1. Extract and validate input
    // 2. Validate authentication
    // 3. Execute business logic
    // 4. Return response
    
    return successResponse(200, result);
  } catch (error) {
    logger.error('Function failed', error);
    return errorResponse(500, 'INTERNAL_ERROR', 'An error occurred');
  }
};
```

## Features

### Implemented
- ✅ Project structure
- ✅ TypeScript configuration
- ✅ Utility functions (response, logger)
- ✅ Type definitions
- ✅ AWS configuration

### To Be Implemented
- ⏳ Phase 6: Authentication functions
- ⏳ Phase 7: DynamoDB repositories
- ⏳ Phase 8: S3 storage functions
- ⏳ Phase 9: All business logic functions

## Notes

- Phase 5 (Project Initialization): COMPLETED ✅
- Next: Phase 6 (Authentication Implementation)
- All Lambda functions will be added in phases 6-9
