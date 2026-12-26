# SYSTEM ARCHITECTURE
## Online Examination System

**Document Version:** 1.0  
**Date:** December 21, 2026  
**Architecture Type:** Cloud-Native Serverless

---

## 1. ARCHITECTURE OVERVIEW

### 1.1 Architecture Style

**Serverless Cloud-Native Architecture** using AWS managed services.

**Key Characteristics:**
- No server management required
- Automatic scaling
- Pay-per-use pricing model
- High availability by default
- Event-driven backend processing

### 1.2 Architecture Principles

1. **Serverless First**: Use Lambda for all compute
2. **Managed Services**: Leverage AWS managed services to reduce operational overhead
3. **Security by Design**: Security at every layer
4. **Cost Optimization**: Minimize unnecessary resource usage
5. **Scalability**: Design for concurrent users
6. **Separation of Concerns**: Clear boundaries between components
7. **Stateless Backend**: No session state in Lambda functions

---

## 2. HIGH-LEVEL ARCHITECTURE

```
┌─────────────────────────────────────────────────────────────────┐
│                         CLIENT LAYER                            │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │          React SPA (TypeScript + Vite)                   │  │
│  │  - Admin Dashboard    - Instructor Portal                │  │
│  │  - Student Portal     - Authentication UI                │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ HTTPS
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      API GATEWAY LAYER                          │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │           Amazon API Gateway (REST API)                  │  │
│  │  - Request Validation    - CORS Configuration            │  │
│  │  - Rate Limiting         - Response Transformation       │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                   ┌──────────┴──────────┐
                   │                     │
                   ▼                     ▼
         ┌─────────────────┐   ┌─────────────────┐
         │  Amazon Cognito │   │  AWS Lambda     │
         │                 │   │  Authorizer     │
         │  - User Pools   │   │                 │
         │  - JWT Tokens   │   │  - Validate JWT │
         │  - MFA Support  │   │  - Extract Role │
         └─────────────────┘   └─────────────────┘
                                        │
                                        ▼
┌─────────────────────────────────────────────────────────────────┐
│                     BUSINESS LOGIC LAYER                        │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                   AWS Lambda Functions                   │  │
│  │                                                          │  │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌────────┐  │  │
│  │  │  Users   │  │ Courses  │  │  Exams   │  │Results │  │  │
│  │  │ Service  │  │ Service  │  │ Service  │  │Service │  │  │
│  │  └──────────┘  └──────────┘  └──────────┘  └────────┘  │  │
│  │                                                          │  │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐             │  │
│  │  │Questions │  │ Attempts │  │ Storage  │             │  │
│  │  │ Service  │  │ Service  │  │ Service  │             │  │
│  │  └──────────┘  └──────────┘  └──────────┘             │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                   ┌──────────┴──────────┐
                   │                     │
                   ▼                     ▼
┌─────────────────────────────┐  ┌──────────────────────┐
│      DATA LAYER             │  │   STORAGE LAYER      │
│                             │  │                      │
│  ┌────────────────────────┐ │  │  ┌────────────────┐ │
│  │  Amazon DynamoDB       │ │  │  │   Amazon S3    │ │
│  │                        │ │  │  │                │ │
│  │  - Users Table         │ │  │  │  - Profile Pics│ │
│  │  - Courses Table       │ │  │  │  - Question    │ │
│  │  - Exams Table         │ │  │  │    Images      │ │
│  │  - Questions Table     │ │  │  │  - Documents   │ │
│  │  - Attempts Table      │ │  │  │  - Reports     │ │
│  │  - Results Table       │ │  │  └────────────────┘ │
│  │  - GSI Indexes         │ │  │                      │
│  └────────────────────────┘ │  └──────────────────────┘
└─────────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────────────────────────────┐
│                   MONITORING & LOGGING LAYER                    │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │               Amazon CloudWatch                          │  │
│  │  - Lambda Logs          - API Gateway Logs              │  │
│  │  - Custom Metrics       - Alarms                        │  │
│  │  - Dashboards           - Log Insights                  │  │
│  └──────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 3. COMPONENT ARCHITECTURE

### 3.1 Frontend Architecture

**Technology Stack:**
- React 18+ with TypeScript
- Vite for build tooling
- Tailwind CSS for styling
- React Router for navigation
- Axios for HTTP requests
- Lucide React for icons
- Recharts for analytics visualization

**Component Structure:**

```
src/
├── components/           # Reusable UI components
│   ├── common/
│   │   ├── Button.tsx
│   │   ├── Input.tsx
│   │   ├── Modal.tsx
│   │   ├── Table.tsx
│   │   └── Card.tsx
│   ├── exam/
│   │   ├── QuestionCard.tsx
│   │   ├── Timer.tsx
│   │   ├── NavigationGrid.tsx
│   │   └── SubmitDialog.tsx
│   └── layout/
│       ├── Header.tsx
│       ├── Sidebar.tsx
│       └── Footer.tsx
│
├── pages/                # Route-level page components
│   ├── auth/
│   │   ├── Login.tsx
│   │   ├── Register.tsx
│   │   └── ForgotPassword.tsx
│   ├── admin/
│   │   ├── Dashboard.tsx
│   │   ├── Users.tsx
│   │   ├── Courses.tsx
│   │   └── Analytics.tsx
│   ├── instructor/
│   │   ├── Dashboard.tsx
│   │   ├── Exams.tsx
│   │   ├── Questions.tsx
│   │   ├── Grading.tsx
│   │   └── Results.tsx
│   └── student/
│       ├── Dashboard.tsx
│       ├── Exams.tsx
│       ├── TakeExam.tsx
│       └── Results.tsx
│
├── services/             # API communication
│   ├── api.ts           # Axios configuration
│   ├── auth.service.ts
│   ├── user.service.ts
│   ├── course.service.ts
│   ├── exam.service.ts
│   └── storage.service.ts
│
├── context/              # React Context for state
│   ├── AuthContext.tsx
│   └── ExamContext.tsx
│
├── hooks/                # Custom React hooks
│   ├── useAuth.ts
│   ├── useExam.ts
│   └── useTimer.ts
│
├── types/                # TypeScript type definitions
│   ├── user.types.ts
│   ├── exam.types.ts
│   └── api.types.ts
│
├── utils/                # Utility functions
│   ├── formatters.ts
│   ├── validators.ts
│   └── constants.ts
│
└── routes/               # Route configuration
    ├── AppRoutes.tsx
    ├── PrivateRoute.tsx
    └── RoleRoute.tsx
```

**State Management Strategy:**
- React Context for authentication state (user, token, role)
- Local component state for UI interactions
- Server state via API calls (no client-side caching initially)
- Exam state in ExamContext during examination

**Routing Strategy:**
- Public routes: Login, Register, Forgot Password
- Protected routes: All dashboards and features
- Role-based routes: Render based on user role
- Redirect to appropriate dashboard after login

---

### 3.2 Backend Architecture

**Technology Stack:**
- Node.js 18.x runtime
- TypeScript for type safety
- AWS SDK v3 for AWS service integration
- Lambda function per business operation

**Backend Structure:**

```
backend/
├── src/
│   ├── functions/              # Lambda function handlers
│   │   ├── auth/
│   │   │   ├── getCurrentUser.ts
│   │   │   └── getUserProfile.ts
│   │   ├── users/
│   │   │   ├── createUser.ts
│   │   │   ├── getUsers.ts
│   │   │   ├── updateUser.ts
│   │   │   └── deleteUser.ts
│   │   ├── courses/
│   │   │   ├── createCourse.ts
│   │   │   ├── getCourses.ts
│   │   │   ├── updateCourse.ts
│   │   │   └── deleteCourse.ts
│   │   ├── exams/
│   │   │   ├── createExam.ts
│   │   │   ├── getExams.ts
│   │   │   ├── getExamById.ts
│   │   │   ├── updateExam.ts
│   │   │   ├── deleteExam.ts
│   │   │   └── publishExam.ts
│   │   ├── questions/
│   │   │   ├── createQuestion.ts
│   │   │   ├── getQuestions.ts
│   │   │   ├── updateQuestion.ts
│   │   │   └── deleteQuestion.ts
│   │   ├── attempts/
│   │   │   ├── startExam.ts
│   │   │   ├── getAttempt.ts
│   │   │   ├── saveAnswer.ts
│   │   │   └── submitExam.ts
│   │   ├── results/
│   │   │   ├── calculateResult.ts
│   │   │   ├── getResults.ts
│   │   │   └── releaseResults.ts
│   │   └── storage/
│   │       ├── generateUploadUrl.ts
│   │       └── generateDownloadUrl.ts
│   │
│   ├── services/               # Business logic
│   │   ├── UserService.ts
│   │   ├── CourseService.ts
│   │   ├── ExamService.ts
│   │   ├── QuestionService.ts
│   │   ├── AttemptService.ts
│   │   ├── GradingService.ts
│   │   └── StorageService.ts
│   │
│   ├── repositories/           # Data access layer
│   │   ├── UserRepository.ts
│   │   ├── CourseRepository.ts
│   │   ├── ExamRepository.ts
│   │   ├── QuestionRepository.ts
│   │   ├── AttemptRepository.ts
│   │   └── ResultRepository.ts
│   │
│   ├── middleware/             # Shared middleware
│   │   ├── authMiddleware.ts
│   │   ├── roleMiddleware.ts
│   │   ├── validationMiddleware.ts
│   │   └── errorHandler.ts
│   │
│   ├── validators/             # Input validation schemas
│   │   ├── userValidator.ts
│   │   ├── examValidator.ts
│   │   └── questionValidator.ts
│   │
│   ├── models/                 # Data models and types
│   │   ├── User.ts
│   │   ├── Course.ts
│   │   ├── Exam.ts
│   │   ├── Question.ts
│   │   ├── Attempt.ts
│   │   └── Result.ts
│   │
│   ├── utils/                  # Utility functions
│   │   ├── dynamodb.ts
│   │   ├── s3.ts
│   │   ├── jwt.ts
│   │   ├── response.ts
│   │   └── logger.ts
│   │
│   ├── config/                 # Configuration
│   │   ├── aws.ts
│   │   ├── dynamodb.ts
│   │   └── constants.ts
│   │
│   └── types/                  # TypeScript types
│       ├── api.types.ts
│       ├── dynamodb.types.ts
│       └── lambda.types.ts
│
└── tests/                      # Test files
    ├── unit/
    └── integration/
```

**Lambda Function Pattern:**

Each Lambda function follows this structure:

```typescript
// Handler function
export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
  try {
    // 1. Extract and validate input
    const input = JSON.parse(event.body || '{}');
    
    // 2. Validate authentication and authorization
    const user = await authMiddleware(event);
    checkPermission(user, 'required-permission');
    
    // 3. Validate input
    const validatedInput = validateInput(input);
    
    // 4. Execute business logic
    const result = await service.executeOperation(validatedInput);
    
    // 5. Return success response
    return successResponse(200, result);
    
  } catch (error) {
    // 6. Handle errors
    return errorResponse(error);
  }
};
```

---

### 3.3 Database Architecture

**Database Type:** Amazon DynamoDB (NoSQL)

**Architecture Decision:** **Single-Table Design**

**Rationale:**
1. Cost-effective (one table vs. multiple tables)
2. Better performance for related data access
3. Atomic transactions across related entities
4. DynamoDB best practice
5. Reduced API calls

**Table Structure:**

```
Table Name: OnlineExamSystem

Partition Key (PK): String
Sort Key (SK): String
Attributes: Various (flexible schema)
```

**Entity Patterns:**

```
USER:
  PK: USER#<userId>
  SK: PROFILE
  Attributes: email, name, role, cognitoId, createdAt, etc.

COURSE:
  PK: COURSE#<courseId>
  SK: METADATA
  Attributes: name, code, description, instructorId, createdAt, etc.

COURSE ENROLLMENT:
  PK: COURSE#<courseId>
  SK: STUDENT#<studentId>
  Attributes: enrolledAt, status

EXAM:
  PK: EXAM#<examId>
  SK: METADATA
  Attributes: courseId, title, startTime, endTime, duration, totalMarks, etc.

QUESTION:
  PK: EXAM#<examId>
  SK: QUESTION#<questionId>
  Attributes: type, text, options, correctAnswer, marks, imageKey, etc.

EXAM ATTEMPT:
  PK: ATTEMPT#<attemptId>
  SK: METADATA
  Attributes: examId, studentId, startedAt, submittedAt, status, etc.

ANSWER:
  PK: ATTEMPT#<attemptId>
  SK: ANSWER#<questionId>
  Attributes: answer, savedAt, marks (after grading)

RESULT:
  PK: RESULT#<resultId>
  SK: METADATA
  Attributes: attemptId, examId, studentId, totalMarks, obtainedMarks, percentage, grade, etc.
```

**Global Secondary Indexes (GSI):**

```
GSI1:
  PK: GSI1PK
  SK: GSI1SK
  Purpose: Query exams by course

GSI2:
  PK: GSI2PK
  SK: GSI2SK
  Purpose: Query attempts by student

GSI3:
  PK: GSI3PK
  SK: GSI3SK
  Purpose: Query results by exam
```

**Access Patterns:**
(Detailed in separate database design document)

---

### 3.4 Storage Architecture

**Service:** Amazon S3

**Bucket Structure:**

```
Bucket Name: online-exam-system-<environment>-<account-id>

Folder Structure:
├── profiles/
│   └── <userId>.<extension>
├── examination-images/
│   └── <examId>/<imageId>.<extension>
├── question-attachments/
│   └── <questionId>/<attachmentId>.<extension>
├── documents/
│   └── <courseId>/<documentId>.<extension>
└── generated-reports/
    └── <reportId>.<extension>
```

**Security Configuration:**
- **Block all public access**: Enabled
- **Bucket policy**: Deny all public access
- **CORS**: Allowed for presigned URL uploads from frontend domain
- **Encryption**: AES-256 (SSE-S3)
- **Versioning**: Disabled (cost optimization)
- **Lifecycle policy**: Delete generated reports after 7 days

**Upload Flow:**

```
1. Client requests upload URL from Lambda
   → POST /storage/upload-url
   → Body: { fileType, folder, fileName }

2. Lambda validates:
   - User authentication
   - File type allowed
   - User has permission for folder
   - File size within limits

3. Lambda generates presigned POST URL
   - Expiration: 15 minutes
   - File size limit enforced
   - File type enforced

4. Lambda returns presigned URL to client

5. Client uploads directly to S3 using presigned URL
   - No data passes through Lambda
   - Cost-effective
   - Fast upload

6. Client confirms upload to Lambda (optional)
   → POST /storage/confirm-upload
   → Updates database with S3 key
```

**Download Flow:**

```
1. Client requests download URL from Lambda
   → POST /storage/download-url
   → Body: { s3Key }

2. Lambda validates:
   - User authentication
   - User has permission to access file
   - File exists

3. Lambda generates presigned GET URL
   - Expiration: 5 minutes
   - Response headers: Content-Disposition for download

4. Lambda returns presigned URL to client

5. Client downloads directly from S3
```

---

### 3.5 Authentication & Authorization Architecture

**Authentication Service:** Amazon Cognito User Pools

**Authentication Flow:**

```
1. USER REGISTRATION:
   Frontend → API Gateway → Lambda (createUser) → Cognito
   - Create Cognito user
   - Store additional profile in DynamoDB
   - Send verification email
   - Return success

2. USER LOGIN:
   Frontend → Cognito (Amplify SDK or custom)
   - Validate credentials
   - Return JWT tokens (IdToken, AccessToken, RefreshToken)
   - Frontend stores tokens in memory/localStorage

3. AUTHENTICATED REQUEST:
   Frontend → API Gateway (with Authorization header)
   - API Gateway validates JWT with Cognito
   - Extract claims (sub, email, cognito:groups)
   - Lambda Authorizer generates IAM policy
   - Forward request to Lambda with user context

4. AUTHORIZATION IN LAMBDA:
   Lambda receives event.requestContext.authorizer.claims
   - Extract userId (sub claim)
   - Query DynamoDB for user role
   - Validate permission for operation
   - Proceed or return 403 Forbidden
```

**JWT Token Structure:**

```json
{
  "sub": "cognito-user-id",
  "email": "user@example.com",
  "cognito:groups": ["Administrators"],
  "iss": "https://cognito-idp.region.amazonaws.com/poolId",
  "exp": 1703174400,
  "iat": 1703170800
}
```

**Role Management:**

Roles stored in DynamoDB, not Cognito Groups (for flexibility):
- Administrator
- Instructor
- Student

**Permission Enforcement:**
- Backend validates role for every operation
- Never trust frontend role information
- Use middleware for consistent checks

---

### 3.6 API Gateway Architecture

**API Type:** REST API (not HTTP API, for full feature support)

**Configuration:**
- **Throttling**: 1000 requests/second per account
- **Burst**: 2000 requests
- **CORS**: Enabled for frontend domain
- **Request Validation**: Enabled for required fields
- **API Keys**: Not used (Cognito authentication)
- **Usage Plans**: Not required initially

**Endpoint Structure:**

```
Base URL: https://<api-id>.execute-api.<region>.amazonaws.com/<stage>

Authentication Endpoints:
  GET  /me                              # Get current user

User Management:
  GET    /users                         # List users (admin only)
  POST   /users                         # Create user (admin only)
  GET    /users/{id}                    # Get user details
  PUT    /users/{id}                    # Update user
  DELETE /users/{id}                    # Delete user (admin only)

Course Management:
  GET    /courses                       # List courses
  POST   /courses                       # Create course (admin)
  GET    /courses/{id}                  # Get course details
  PUT    /courses/{id}                  # Update course
  DELETE /courses/{id}                  # Delete course

Exam Management:
  GET    /exams                         # List exams (filtered by role)
  POST   /exams                         # Create exam (instructor)
  GET    /exams/{id}                    # Get exam details
  PUT    /exams/{id}                    # Update exam
  DELETE /exams/{id}                    # Delete exam
  POST   /exams/{id}/publish            # Publish exam

Question Management:
  GET    /exams/{id}/questions          # List questions
  POST   /exams/{id}/questions          # Create question
  PUT    /questions/{id}                # Update question
  DELETE /questions/{id}                # Delete question

Exam Attempts:
  POST   /exams/{id}/start              # Start exam attempt
  GET    /attempts/{id}                 # Get attempt details
  PUT    /attempts/{id}/answers         # Save/update answers
  POST   /attempts/{id}/submit          # Submit exam

Results:
  GET    /results                       # List results (filtered by role)
  GET    /results/{id}                  # Get result details
  GET    /students/{id}/results         # Student's results
  POST   /results/{id}/release          # Release result (instructor)

Storage:
  POST   /storage/upload-url            # Get presigned upload URL
  POST   /storage/download-url          # Get presigned download URL

Reports:
  GET    /reports/analytics             # System analytics
  GET    /reports/exam/{id}             # Exam report
```

**Standard Response Format:**

```json
Success Response:
{
  "success": true,
  "data": { ... },
  "message": "Operation successful"
}

Error Response:
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable message"
  }
}

Paginated Response:
{
  "success": true,
  "data": [ ... ],
  "pagination": {
    "lastEvaluatedKey": "...",
    "hasMore": true
  }
}
```

---

## 4. SECURITY ARCHITECTURE

### 4.1 Defense in Depth

**Layer 1: Network Security**
- HTTPS only (TLS 1.2+)
- API Gateway with AWS WAF (optional)
- VPC not required (serverless, managed services)

**Layer 2: Authentication**
- Cognito-managed user authentication
- JWT tokens with expiration
- Secure password hashing (bcrypt by Cognito)
- MFA support (optional)

**Layer 3: Authorization**
- API Gateway Cognito authorizer
- Lambda function-level permission checks
- DynamoDB item-level access control
- S3 presigned URLs with time limits

**Layer 4: Data Security**
- Encryption in transit (HTTPS)
- Encryption at rest (DynamoDB, S3)
- No sensitive data in CloudWatch logs
- Private S3 buckets

**Layer 5: Application Security**
- Input validation at API Gateway and Lambda
- Output sanitization
- SQL injection not applicable (NoSQL)
- XSS prevention in React (auto-escaping)
- CSRF protection via JWT

### 4.2 Examination Security

**Timing Security:**
- Server-side time validation
- Backend enforces start/end times
- Backend enforces duration
- No client-side time trust

**Answer Security:**
- Correct answers never sent to frontend
- Grading happens only on backend
- Students cannot see answers until released

**Submission Security:**
- Conditional writes prevent duplicate submissions
- Transaction support for atomic operations
- Audit trail for all submissions

**Access Control:**
- Students can only access their own attempts
- Instructors can only access their course exams
- Administrators have full access

---

## 5. SCALABILITY ARCHITECTURE

### 5.1 Horizontal Scaling

**Lambda:**
- Auto-scales to 1000 concurrent executions (default limit)
- Each invocation is independent
- Stateless design

**DynamoDB:**
- On-demand capacity mode (auto-scaling)
- Handles sudden traffic spikes
- Partition key design prevents hot partitions

**S3:**
- Unlimited storage
- Unlimited requests per second (after partitioning)

**API Gateway:**
- Handles 10,000 requests/second by default
- Can request limit increase

### 5.2 Performance Optimization

**Lambda Optimizations:**
- Minimal dependencies
- Connection reuse (AWS SDK clients)
- Appropriate memory allocation
- Short timeout values

**DynamoDB Optimizations:**
- Query operations (not Scan)
- Appropriate partition key distribution
- Sparse indexes
- Pagination for large result sets

**Frontend Optimizations:**
- Code splitting
- Lazy loading
- Image optimization
- CDN for static assets (future)

---

## 6. MONITORING & LOGGING ARCHITECTURE

### 6.1 CloudWatch Logs

**Log Groups:**
- `/aws/lambda/createUser`
- `/aws/lambda/startExam`
- `/aws/lambda/submitExam`
- ... (one per Lambda)
- `/aws/apigateway/online-exam-api`

**Log Retention:**
- 7 days for general logs
- 30 days for critical operations (submissions, grading)

**Logging Strategy:**
- Structured JSON logs
- Request/response logging
- Error logging with stack traces
- No sensitive data (passwords, answers) in logs

### 6.2 CloudWatch Metrics

**Custom Metrics:**
- Exam starts per minute
- Exam submissions per minute
- Failed authentications per minute
- API errors per minute

**Lambda Metrics (automatic):**
- Invocation count
- Duration
- Error count
- Throttles

**DynamoDB Metrics (automatic):**
- Read/write capacity usage
- Throttled requests
- Latency

### 6.3 Alarms

**Critical Alarms:**
- Lambda error rate > 5%
- API Gateway 5xx errors > 10/minute
- DynamoDB throttling
- S3 upload failures

---

## 7. DISASTER RECOVERY & BACKUP

### 7.1 DynamoDB Backup

**Strategy:**
- Point-in-time recovery (PITR): Enabled
- Automatic continuous backups
- 35-day retention
- Recovery to any point in time

**Manual Backups:**
- Create before major changes
- Stored for compliance

### 7.2 S3 Backup

**Strategy:**
- S3 versioning: Disabled (cost optimization)
- Cross-region replication: Not required
- Local redundancy: Automatic (S3 standard)

### 7.3 Recovery Procedures

**Scenario 1: Accidental Data Deletion**
- Restore from DynamoDB PITR
- Recovery time: Minutes

**Scenario 2: Lambda Function Failure**
- Automatic retry by API Gateway
- Rollback deployment via SAM

**Scenario 3: Total Region Failure**
- Multi-region deployment not in scope
- Accept downtime for university project

---

## 8. DEPLOYMENT ARCHITECTURE

### 8.1 Infrastructure as Code

**Tool:** AWS SAM (Serverless Application Model)

**Template Structure:**

```
template.yaml                 # Main SAM template
├── Resources
│   ├── DynamoDB Tables
│   ├── S3 Buckets
│   ├── Cognito User Pool
│   ├── Lambda Functions
│   ├── API Gateway
│   ├── IAM Roles
│   └── CloudWatch Log Groups
├── Parameters                # Environment-specific
├── Outputs                   # API endpoints, resource ARNs
```

### 8.2 Deployment Environments

**Environments:**
1. **Development**: Local testing with SAM local
2. **Staging**: AWS deployment for testing (future)
3. **Production**: Final deployment (future)

**Initial Focus:** Development environment only

### 8.3 Deployment Process

```
1. Code changes committed to Git
2. Build process:
   - npm install (frontend & backend)
   - TypeScript compilation
   - Run tests
3. Package with SAM:
   - sam build
   - sam package
4. Deploy with SAM:
   - sam deploy --guided (first time)
   - sam deploy (subsequent)
5. Verify deployment:
   - API Gateway endpoint
   - Lambda functions
   - DynamoDB tables
   - S3 bucket
6. Update frontend environment variables
7. Build and deploy frontend (S3 + CloudFront or local)
```

---

## 9. COST ARCHITECTURE

### 9.1 Cost Estimation

**Monthly Cost Estimates** (assuming 100 students, 10 exams/month):

**Lambda:**
- Requests: ~50,000/month
- Duration: ~100ms average
- Cost: **~$0** (free tier covers 1M requests)

**DynamoDB:**
- On-demand pricing
- Reads: ~100,000/month
- Writes: ~20,000/month
- Storage: ~1GB
- Cost: **~$1-2/month**

**S3:**
- Storage: ~5GB
- Requests: ~10,000/month
- Data transfer: ~10GB/month
- Cost: **~$0.50/month**

**API Gateway:**
- Requests: ~50,000/month
- Cost: **~$0.20/month** (free tier covers 1M)

**Cognito:**
- MAU: ~100 users
- Cost: **~$0** (free tier covers 50,000 MAU)

**CloudWatch:**
- Logs: ~1GB/month
- Metrics: Custom metrics
- Cost: **~$1/month**

**Total Estimated Cost: ~$3-5/month** (mostly DynamoDB)

**Free Tier Benefits:**
- Lambda: 1M requests, 400,000 GB-seconds/month
- DynamoDB: 25GB storage, 25 read/write capacity
- S3: 5GB storage, 20,000 GET, 2,000 PUT
- API Gateway: 1M requests
- Cognito: 50,000 MAU

### 9.2 Cost Optimization Strategies

1. Use on-demand DynamoDB (pay per request, no provisioned capacity waste)
2. Efficient DynamoDB queries (avoid scans)
3. S3 lifecycle policies (delete old reports)
4. Short CloudWatch log retention
5. Minimal Lambda memory allocation
6. Batch operations where possible
7. No NAT Gateway (not needed for serverless)
8. No load balancers (not needed for serverless)

---

## 10. LIMITATIONS & CONSTRAINTS

### 10.1 Technical Limitations

1. **Concurrent Exam Limit**: Lambda concurrency limit (1000 by default)
2. **DynamoDB Throughput**: On-demand has soft limits
3. **API Gateway Timeout**: 29 seconds maximum
4. **Lambda Timeout**: 15 minutes maximum (use 30 seconds for APIs)
5. **S3 File Size**: Practical limit ~5GB for presigned URLs

### 10.2 Operational Constraints

1. No 24/7 monitoring initially
2. Manual deployment process
3. Limited error tracking (basic CloudWatch)
4. No automated testing in CI/CD initially

### 10.3 Security Considerations

1. No video proctoring
2. No advanced cheating detection
3. Basic audit trail only
4. No IP restrictions
5. No browser lockdown

---

## 11. FUTURE ENHANCEMENTS

### Phase 2 Enhancements (Future):

1. **Multi-region deployment** for disaster recovery
2. **CloudFront CDN** for frontend hosting
3. **DynamoDB Streams** for real-time notifications
4. **EventBridge** for scheduled tasks
5. **SES** for email notifications
6. **Elasticsearch** for advanced search
7. **QuickSight** for advanced analytics
8. **CI/CD pipeline** with CodePipeline
9. **Automated testing** with CodeBuild
10. **WAF** for API Gateway protection

---

## 12. ARCHITECTURE DECISION RECORDS

### ADR-001: Single-Table DynamoDB Design

**Decision**: Use single-table design for DynamoDB

**Context**: Need to store multiple entity types (users, courses, exams, questions, attempts, results)

**Alternatives Considered:**
1. Multiple tables (one per entity)
2. Single table with generic PK/SK

**Decision**: Single-table design

**Rationale:**
- Lower cost
- Better performance for related data
- Industry best practice
- Atomic transactions

**Consequences:**
- More complex query patterns
- Requires careful upfront design
- Steeper learning curve

---

### ADR-002: Presigned URLs for S3 Access

**Decision**: Use presigned URLs for all S3 uploads and downloads

**Context**: Need secure file access without making S3 public

**Alternatives Considered:**
1. Public S3 bucket
2. Upload through Lambda (Lambda proxy)
3. Presigned URLs

**Decision**: Presigned URLs

**Rationale:**
- Security (private bucket)
- Performance (direct S3 access)
- Cost (no data through Lambda)
- Scalability (S3 handles load)

**Consequences:**
- Requires URL generation logic
- Short expiration times
- Client-side upload complexity

---

### ADR-003: Serverless Architecture

**Decision**: Use serverless architecture (Lambda, API Gateway, DynamoDB, S3)

**Context**: Need scalable, cost-effective cloud solution

**Alternatives Considered:**
1. EC2 instances with Express.js server
2. ECS containers
3. Serverless

**Decision**: Serverless

**Rationale:**
- No server management
- Auto-scaling
- Pay-per-use pricing
- University project requirements
- Low operational overhead

**Consequences:**
- Cold start latency
- Vendor lock-in
- Learning curve for serverless patterns

---

## 13. ARCHITECTURE VALIDATION

### 13.1 Requirements Traceability

✅ **DynamoDB**: Primary database for all application data  
✅ **S3**: File storage with presigned URLs  
✅ **Lambda**: All backend business logic  
✅ **API Gateway**: REST API communication  
✅ **Cognito**: Authentication and user management  
✅ **IAM**: Permissions and access control  
✅ **CloudWatch**: Logging and monitoring  

### 13.2 Non-Functional Requirements

✅ **Performance**: Serverless auto-scales  
✅ **Security**: Multi-layer security architecture  
✅ **Scalability**: Designed for horizontal scaling  
✅ **Cost**: Optimized for minimal cost  
✅ **Maintainability**: Clean architecture, modular design  
✅ **Reliability**: Managed services with high SLAs  

---

## DOCUMENT APPROVAL

**Status**: Draft - Pending Review

**Architecture Review Required**: Yes

**Prepared By**: Kiro AI Agent  
**Review Required**: Project Owner

---

**END OF ARCHITECTURE DOCUMENT**
