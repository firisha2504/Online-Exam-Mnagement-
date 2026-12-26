# DATABASE DESIGN
## Online Examination System - DynamoDB Schema

**Document Version:** 1.0  
**Date:** December 21, 2026  
**Database:** Amazon DynamoDB  
**Design Pattern:** Single-Table Design

---

## 1. DESIGN OVERVIEW

### 1.1 Why Single-Table Design?

**Advantages:**
- **Cost Efficiency**: One table is cheaper than multiple tables
- **Performance**: Related data can be fetched in single query
- **Atomic Operations**: Transactions across related entities
- **Scalability**: Better partition distribution
- **Best Practice**: Recommended by AWS for DynamoDB

**Trade-offs:**
- Requires careful upfront design
- More complex access patterns
- Steeper learning curve

**Decision**: Benefits outweigh trade-offs for this project

---

### 1.2 Table Configuration

```
Table Name: OnlineExamSystem

Partition Key: PK (String)
Sort Key: SK (String)

Billing Mode: ON_DEMAND
  - Auto-scales with traffic
  - No capacity planning required
  - Pay per request
  - Ideal for variable workloads

Encryption: AWS Managed (SSE)

Point-in-Time Recovery: ENABLED
  - 35-day backup retention
  - Restore to any point in time

Stream: DISABLED (enable later if needed for notifications)
```

---

## 2. ENTITY DESIGN

### 2.1 USER Entity

**Purpose**: Store user profiles and authentication data

**Pattern**:
```
PK: USER#<userId>
SK: PROFILE
```

**Attributes**:
```typescript
{
  PK: "USER#123e4567-e89b-12d3-a456-426614174000",
  SK: "PROFILE",
  
  // Identity
  userId: "123e4567-e89b-12d3-a456-426614174000",
  cognitoId: "us-east-1:abc123...",
  email: "student@university.edu",
  
  // Profile
  firstName: "John",
  lastName: "Doe",
  role: "STUDENT", // ADMINISTRATOR | INSTRUCTOR | STUDENT
  profileImageKey: "profiles/userId.jpg",
  
  // Status
  isActive: true,
  emailVerified: true,
  
  // Timestamps
  createdAt: "2026-12-21T10:00:00Z",
  updatedAt: "2026-12-21T10:00:00Z",
  
  // Metadata
  entityType: "USER",
  
  // GSI Keys
  GSI1PK: "USER#ROLE#STUDENT",
  GSI1SK: "USER#John Doe"
}
```

**Access Patterns**:
1. Get user by userId: `Query PK=USER#<userId>, SK=PROFILE`
2. Get all users by role: `Query GSI1 PK=USER#ROLE#<role>`
3. Get user by email: `Scan with filter` (infrequent operation)

---

### 2.2 COURSE Entity

**Purpose**: Store course information

**Pattern**:
```
PK: COURSE#<courseId>
SK: METADATA
```

**Attributes**:
```typescript
{
  PK: "COURSE#course-001",
  SK: "METADATA",
  
  // Identity
  courseId: "course-001",
  courseCode: "CS101",
  
  // Details
  courseName: "Introduction to Computer Science",
  description: "Fundamentals of programming and algorithms",
  
  // Association
  instructorId: "instructor-123",
  instructorName: "Prof. Jane Smith",
  
  // Status
  isActive: true,
  
  // Timestamps
  createdAt: "2026-09-01T00:00:00Z",
  updatedAt: "2026-12-21T10:00:00Z",
  
  // Statistics
  enrolledStudents: 45,
  totalExams: 5,
  
  // Metadata
  entityType: "COURSE",
  
  // GSI Keys
  GSI1PK: "INSTRUCTOR#instructor-123",
  GSI1SK: "COURSE#course-001"
}
```

**Access Patterns**:
1. Get course by courseId: `Query PK=COURSE#<courseId>, SK=METADATA`
2. Get all courses: `Query with PK begins_with COURSE#`
3. Get courses by instructor: `Query GSI1 PK=INSTRUCTOR#<instructorId>`

---

### 2.3 ENROLLMENT Entity

**Purpose**: Track student enrollments in courses

**Pattern**:
```
PK: COURSE#<courseId>
SK: STUDENT#<studentId>
```

**Attributes**:
```typescript
{
  PK: "COURSE#course-001",
  SK: "STUDENT#student-456",
  
  // Identity
  courseId: "course-001",
  studentId: "student-456",
  studentName: "John Doe",
  studentEmail: "john@university.edu",
  
  // Status
  enrollmentStatus: "ACTIVE", // ACTIVE | DROPPED | COMPLETED
  
  // Timestamps
  enrolledAt: "2026-09-05T10:00:00Z",
  
  // Metadata
  entityType: "ENROLLMENT",
  
  // GSI Keys
  GSI1PK: "STUDENT#student-456",
  GSI1SK: "COURSE#course-001"
}
```

**Access Patterns**:
1. Get students in course: `Query PK=COURSE#<courseId>, SK begins_with STUDENT#`
2. Get courses for student: `Query GSI1 PK=STUDENT#<studentId>`
3. Check enrollment: `GetItem PK=COURSE#<courseId>, SK=STUDENT#<studentId>`

---

### 2.4 EXAM Entity

**Purpose**: Store examination details

**Pattern**:
```
PK: EXAM#<examId>
SK: METADATA
```

**Attributes**:
```typescript
{
  PK: "EXAM#exam-001",
  SK: "METADATA",
  
  // Identity
  examId: "exam-001",
  courseId: "course-001",
  courseName: "Introduction to Computer Science",
  
  // Details
  title: "Midterm Examination",
  description: "Covers chapters 1-5",
  instructions: "Answer all questions. No external resources allowed.",
  
  // Timing
  startTime: "2026-12-25T09:00:00Z",
  endTime: "2026-12-25T11:00:00Z",
  durationMinutes: 90,
  
  // Scoring
  totalMarks: 100,
  passingMarks: 50,
  
  // Settings
  isPublished: true,
  randomizeQuestions: false,
  showResultsImmediately: false,
  allowReview: true,
  
  // Statistics
  totalQuestions: 25,
  attemptCount: 42,
  averageScore: 75.5,
  
  // Status
  status: "ACTIVE", // DRAFT | SCHEDULED | ACTIVE | COMPLETED | ARCHIVED
  
  // Timestamps
  createdAt: "2026-12-15T10:00:00Z",
  updatedAt: "2026-12-21T10:00:00Z",
  createdBy: "instructor-123",
  
  // Metadata
  entityType: "EXAM",
  
  // GSI Keys
  GSI1PK: "COURSE#course-001",
  GSI1SK: "EXAM#2026-12-25T09:00:00Z#exam-001",
  
  GSI2PK: "EXAM#STATUS#ACTIVE",
  GSI2SK: "EXAM#2026-12-25T09:00:00Z"
}
```

**Access Patterns**:
1. Get exam by examId: `Query PK=EXAM#<examId>, SK=METADATA`
2. Get exams by course: `Query GSI1 PK=COURSE#<courseId>`
3. Get active exams: `Query GSI2 PK=EXAM#STATUS#ACTIVE`
4. Get exams by time range: `Query GSI2 with SK range`

---

### 2.5 QUESTION Entity

**Purpose**: Store examination questions

**Pattern**:
```
PK: EXAM#<examId>
SK: QUESTION#<questionNumber>#<questionId>
```

**Attributes**:
```typescript
{
  PK: "EXAM#exam-001",
  SK: "QUESTION#001#q-123",
  
  // Identity
  examId: "exam-001",
  questionId: "q-123",
  questionNumber: 1,
  
  // Question Content
  questionType: "MULTIPLE_CHOICE", // MULTIPLE_CHOICE | TRUE_FALSE | SHORT_ANSWER | ESSAY
  questionText: "What is the time complexity of binary search?",
  imageKey: "question-images/exam-001/q-123.png", // Optional
  
  // For MCQ and TRUE_FALSE
  options: [
    { optionId: "a", text: "O(n)", isCorrect: false },
    { optionId: "b", text: "O(log n)", isCorrect: true },
    { optionId: "c", text: "O(n^2)", isCorrect: false },
    { optionId: "d", text: "O(1)", isCorrect: false }
  ],
  
  // For SHORT_ANSWER
  correctAnswers: ["O(log n)", "logarithmic"], // Acceptable answers
  
  // Scoring
  marks: 4,
  negativeMarks: 0,
  
  // Additional
  explanation: "Binary search divides the search space in half each iteration.",
  difficulty: "MEDIUM", // EASY | MEDIUM | HARD
  tags: ["algorithms", "searching"],
  
  // Status
  isActive: true,
  
  // Metadata
  entityType: "QUESTION",
  createdAt: "2026-12-15T11:00:00Z",
  updatedAt: "2026-12-15T11:00:00Z"
}
```

**Access Patterns**:
1. Get all questions for exam: `Query PK=EXAM#<examId>, SK begins_with QUESTION#`
2. Get specific question: `GetItem PK=EXAM#<examId>, SK=QUESTION#<number>#<id>`
3. Count questions: `Query with Select=COUNT`

**Important Security Note**:
- When sending questions to students, **NEVER include**:
  - `isCorrect` flags in options
  - `correctAnswers` array
  - `explanation` (until after submission)
- These must be filtered out in Lambda before sending to frontend

---

### 2.6 EXAM ATTEMPT Entity

**Purpose**: Track student examination attempts

**Pattern**:
```
PK: ATTEMPT#<attemptId>
SK: METADATA
```

**Attributes**:
```typescript
{
  PK: "ATTEMPT#attempt-789",
  SK: "METADATA",
  
  // Identity
  attemptId: "attempt-789",
  examId: "exam-001",
  studentId: "student-456",
  studentName: "John Doe",
  courseId: "course-001",
  
  // Timing
  startedAt: "2026-12-25T09:05:00Z",
  submittedAt: "2026-12-25T10:30:00Z", // null if not submitted
  durationMinutes: 90,
  timeSpentMinutes: 85,
  
  // Status
  status: "IN_PROGRESS", // IN_PROGRESS | SUBMITTED | AUTO_SUBMITTED | GRADED
  
  // Progress
  totalQuestions: 25,
  answeredQuestions: 25,
  markedForReview: 3,
  
  // Scoring (after grading)
  autoGradedMarks: 72,
  manualGradedMarks: 15,
  totalObtainedMarks: 87, // Set after full grading
  totalMarks: 100,
  percentage: 87,
  grade: "A",
  result: "PASS", // PASS | FAIL
  
  // Metadata
  entityType: "ATTEMPT",
  ipAddress: "192.168.1.100",
  userAgent: "Mozilla/5.0...",
  
  // Flags
  isResultReleased: false,
  requiresManualGrading: true,
  
  // GSI Keys
  GSI1PK: "STUDENT#student-456",
  GSI1SK: "ATTEMPT#2026-12-25T09:05:00Z",
  
  GSI2PK: "EXAM#exam-001",
  GSI2SK: "ATTEMPT#student-456"
}
```

**Access Patterns**:
1. Get attempt by attemptId: `Query PK=ATTEMPT#<attemptId>, SK=METADATA`
2. Get attempts by student: `Query GSI1 PK=STUDENT#<studentId>`
3. Get attempts for exam: `Query GSI2 PK=EXAM#<examId>`
4. Check if student already attempted: `Query GSI2 PK=EXAM#<examId>, SK=ATTEMPT#<studentId>`

---

### 2.7 ANSWER Entity

**Purpose**: Store student answers for questions

**Pattern**:
```
PK: ATTEMPT#<attemptId>
SK: ANSWER#<questionNumber>#<questionId>
```

**Attributes**:
```typescript
{
  PK: "ATTEMPT#attempt-789",
  SK: "ANSWER#001#q-123",
  
  // Identity
  attemptId: "attempt-789",
  questionId: "q-123",
  questionNumber: 1,
  
  // Answer Data
  answerType: "MULTIPLE_CHOICE",
  
  // For MCQ and TRUE_FALSE
  selectedOption: "b",
  
  // For SHORT_ANSWER and ESSAY
  answerText: "The time complexity is O(log n)",
  
  // Status
  isAnswered: true,
  isMarkedForReview: false,
  
  // Grading
  isCorrect: true, // Set after grading
  marksAwarded: 4,
  maxMarks: 4,
  feedback: "", // Instructor feedback for essays
  
  // Timestamps
  firstAnsweredAt: "2026-12-25T09:10:00Z",
  lastUpdatedAt: "2026-12-25T09:15:00Z",
  
  // Metadata
  entityType: "ANSWER",
  autoGraded: true
}
```

**Access Patterns**:
1. Get all answers for attempt: `Query PK=ATTEMPT#<attemptId>, SK begins_with ANSWER#`
2. Get specific answer: `GetItem PK=ATTEMPT#<attemptId>, SK=ANSWER#<number>#<id>`
3. Update answer: `UpdateItem with condition PK and SK`

**Security Considerations**:
- Use conditional writes to prevent concurrent updates
- Validate that attempt is still IN_PROGRESS before allowing updates
- Verify student owns the attempt

---

### 2.8 RESULT Entity

**Purpose**: Store final examination results (denormalized for quick access)

**Pattern**:
```
PK: RESULT#<examId>#<studentId>
SK: METADATA
```

**Attributes**:
```typescript
{
  PK: "RESULT#exam-001#student-456",
  SK: "METADATA",
  
  // Identity
  examId: "exam-001",
  examTitle: "Midterm Examination",
  studentId: "student-456",
  studentName: "John Doe",
  attemptId: "attempt-789",
  courseId: "course-001",
  
  // Scores
  totalMarks: 100,
  obtainedMarks: 87,
  percentage: 87,
  grade: "A", // A | B | C | D | F
  result: "PASS", // PASS | FAIL
  
  // Breakdown
  autoGradedMarks: 72,
  manualGradedMarks: 15,
  
  // Statistics
  rank: 5, // Among all students who took this exam
  classAverage: 75.5,
  highestScore: 95,
  lowestScore: 42,
  
  // Status
  isReleased: true,
  
  // Timestamps
  submittedAt: "2026-12-25T10:30:00Z",
  gradedAt: "2026-12-25T14:00:00Z",
  releasedAt: "2026-12-26T09:00:00Z",
  
  // Metadata
  entityType: "RESULT",
  
  // GSI Keys
  GSI1PK: "STUDENT#student-456",
  GSI1SK: "RESULT#2026-12-25T10:30:00Z",
  
  GSI2PK: "EXAM#exam-001",
  GSI2SK: "RESULT#87#student-456" // For ranking by score
}
```

**Access Patterns**:
1. Get result for student+exam: `GetItem PK=RESULT#<examId>#<studentId>, SK=METADATA`
2. Get all results for student: `Query GSI1 PK=STUDENT#<studentId>`
3. Get all results for exam: `Query GSI2 PK=EXAM#<examId>`
4. Get exam results sorted by score: `Query GSI2 with SK in descending order`

---

### 2.9 NOTIFICATION Entity

**Purpose**: Store user notifications (future feature)

**Pattern**:
```
PK: USER#<userId>
SK: NOTIFICATION#<timestamp>#<notificationId>
```

**Attributes**:
```typescript
{
  PK: "USER#student-456",
  SK: "NOTIFICATION#2026-12-25T08:00:00Z#notif-123",
  
  // Identity
  notificationId: "notif-123",
  userId: "student-456",
  
  // Content
  type: "EXAM_REMINDER", // EXAM_REMINDER | RESULT_RELEASED | EXAM_PUBLISHED
  title: "Exam Reminder",
  message: "Your exam 'Midterm Examination' starts in 1 hour",
  
  // Related Entity
  relatedEntityType: "EXAM",
  relatedEntityId: "exam-001",
  
  // Status
  isRead: false,
  
  // Timestamps
  createdAt: "2026-12-25T08:00:00Z",
  
  // Metadata
  entityType: "NOTIFICATION"
}
```

**Access Patterns**:
1. Get notifications for user: `Query PK=USER#<userId>, SK begins_with NOTIFICATION#`
2. Get unread count: `Query with filter isRead=false, Select=COUNT`
3. Mark as read: `UpdateItem`

---

## 3. GLOBAL SECONDARY INDEXES

### 3.1 GSI1: Entity Relationships

**Purpose**: Query related entities efficiently

**Configuration**:
```
Index Name: GSI1
Partition Key: GSI1PK (String)
Sort Key: GSI1SK (String)
Projection: ALL
```

**Usage Examples**:

```
1. Get courses by instructor:
   GSI1PK = "INSTRUCTOR#instructor-123"
   
2. Get enrollments by student:
   GSI1PK = "STUDENT#student-456"
   
3. Get exams by course:
   GSI1PK = "COURSE#course-001"
   
4. Get attempts by student:
   GSI1PK = "STUDENT#student-456"
   
5. Get results by student:
   GSI1PK = "STUDENT#student-456"
```

---

### 3.2 GSI2: Status and Time-Based Queries

**Purpose**: Query entities by status and time

**Configuration**:
```
Index Name: GSI2
Partition Key: GSI2PK (String)
Sort Key: GSI2SK (String)
Projection: ALL
```

**Usage Examples**:

```
1. Get active exams:
   GSI2PK = "EXAM#STATUS#ACTIVE"
   
2. Get attempts for exam:
   GSI2PK = "EXAM#exam-001"
   
3. Get results for exam sorted by score:
   GSI2PK = "EXAM#exam-001"
   GSI2SK begins_with "RESULT#"
```

---

### 3.3 GSI3: Search and Filter (Sparse Index - Future)

**Purpose**: Enable search functionality

**Configuration**:
```
Index Name: GSI3
Partition Key: GSI3PK (String)
Sort Key: GSI3SK (String)
Projection: KEYS_ONLY
```

**Note**: Not implemented initially; can add later for advanced search

---

## 4. ACCESS PATTERNS SUMMARY

### 4.1 User Operations

| Operation | Method | Keys | Index |
|-----------|--------|------|-------|
| Get user by ID | Query | PK=USER#{id}, SK=PROFILE | Main |
| Get all users by role | Query | PK=USER#ROLE#{role} | GSI1 |
| Update user profile | UpdateItem | PK+SK | Main |
| Deactivate user | UpdateItem | PK+SK | Main |

### 4.2 Course Operations

| Operation | Method | Keys | Index |
|-----------|--------|------|-------|
| Get course by ID | Query | PK=COURSE#{id}, SK=METADATA | Main |
| Get all courses | Query | PK begins_with COURSE# | Main |
| Get courses by instructor | Query | PK=INSTRUCTOR#{id} | GSI1 |
| Get students in course | Query | PK=COURSE#{id}, SK begins_with STUDENT# | Main |
| Get courses for student | Query | PK=STUDENT#{id} | GSI1 |

### 4.3 Exam Operations

| Operation | Method | Keys | Index |
|-----------|--------|------|-------|
| Get exam by ID | Query | PK=EXAM#{id}, SK=METADATA | Main |
| Get exams by course | Query | PK=COURSE#{id} | GSI1 |
| Get active exams | Query | PK=EXAM#STATUS#ACTIVE | GSI2 |
| Get questions for exam | Query | PK=EXAM#{id}, SK begins_with QUESTION# | Main |

### 4.4 Attempt Operations

| Operation | Method | Keys | Index |
|-----------|--------|------|-------|
| Get attempt by ID | Query | PK=ATTEMPT#{id}, SK=METADATA | Main |
| Get attempts by student | Query | PK=STUDENT#{id} | GSI1 |
| Get attempts for exam | Query | PK=EXAM#{id} | GSI2 |
| Check existing attempt | Query | PK=EXAM#{id}, SK=ATTEMPT#{studentId} | GSI2 |
| Get answers for attempt | Query | PK=ATTEMPT#{id}, SK begins_with ANSWER# | Main |
| Save answer | PutItem / UpdateItem | PK+SK with condition | Main |

### 4.5 Result Operations

| Operation | Method | Keys | Index |
|-----------|--------|------|-------|
| Get result by exam+student | GetItem | PK=RESULT#{examId}#{studentId}, SK=METADATA | Main |
| Get results by student | Query | PK=STUDENT#{id} | GSI1 |
| Get results for exam | Query | PK=EXAM#{id} | GSI2 |
| Get ranked results | Query | PK=EXAM#{id}, sort by SK | GSI2 |

---

## 5. DATA EXAMPLES

### 5.1 Complete Item Examples

**User Item:**
```json
{
  "PK": "USER#123e4567-e89b-12d3-a456-426614174000",
  "SK": "PROFILE",
  "userId": "123e4567-e89b-12d3-a456-426614174000",
  "cognitoId": "us-east-1:abc123def456",
  "email": "john.doe@university.edu",
  "firstName": "John",
  "lastName": "Doe",
  "role": "STUDENT",
  "profileImageKey": "profiles/123e4567.jpg",
  "isActive": true,
  "emailVerified": true,
  "createdAt": "2026-09-01T00:00:00Z",
  "updatedAt": "2026-12-21T10:00:00Z",
  "entityType": "USER",
  "GSI1PK": "USER#ROLE#STUDENT",
  "GSI1SK": "USER#John Doe"
}
```

**Question Item (MCQ):**
```json
{
  "PK": "EXAM#exam-001",
  "SK": "QUESTION#001#q-123",
  "examId": "exam-001",
  "questionId": "q-123",
  "questionNumber": 1,
  "questionType": "MULTIPLE_CHOICE",
  "questionText": "What is the time complexity of binary search?",
  "options": [
    { "optionId": "a", "text": "O(n)", "isCorrect": false },
    { "optionId": "b", "text": "O(log n)", "isCorrect": true },
    { "optionId": "c", "text": "O(n^2)", "isCorrect": false },
    { "optionId": "d", "text": "O(1)", "isCorrect": false }
  ],
  "marks": 4,
  "explanation": "Binary search divides the search space in half.",
  "difficulty": "MEDIUM",
  "isActive": true,
  "entityType": "QUESTION",
  "createdAt": "2026-12-15T11:00:00Z"
}
```

**Answer Item:**
```json
{
  "PK": "ATTEMPT#attempt-789",
  "SK": "ANSWER#001#q-123",
  "attemptId": "attempt-789",
  "questionId": "q-123",
  "questionNumber": 1,
  "answerType": "MULTIPLE_CHOICE",
  "selectedOption": "b",
  "isAnswered": true,
  "isMarkedForReview": false,
  "isCorrect": true,
  "marksAwarded": 4,
  "maxMarks": 4,
  "firstAnsweredAt": "2026-12-25T09:10:00Z",
  "lastUpdatedAt": "2026-12-25T09:15:00Z",
  "entityType": "ANSWER",
  "autoGraded": true
}
```

---

## 6. QUERY EXAMPLES

### 6.1 Get All Questions for Exam

```typescript
const params = {
  TableName: 'OnlineExamSystem',
  KeyConditionExpression: 'PK = :pk AND begins_with(SK, :sk)',
  ExpressionAttributeValues: {
    ':pk': 'EXAM#exam-001',
    ':sk': 'QUESTION#'
  }
};

// IMPORTANT: Filter out correct answers before sending to students!
const questions = items.map(q => ({
  ...q,
  options: q.options?.map(opt => ({
    optionId: opt.optionId,
    text: opt.text
    // isCorrect removed!
  })),
  correctAnswers: undefined,
  explanation: undefined
}));
```

### 6.2 Check if Student Already Attempted Exam

```typescript
const params = {
  TableName: 'OnlineExamSystem',
  IndexName: 'GSI2',
  KeyConditionExpression: 'GSI2PK = :pk AND GSI2SK = :sk',
  ExpressionAttributeValues: {
    ':pk': 'EXAM#exam-001',
    ':sk': 'ATTEMPT#student-456'
  },
  Limit: 1
};
```

### 6.3 Save Answer with Conditional Write

```typescript
const params = {
  TableName: 'OnlineExamSystem',
  Item: {
    PK: 'ATTEMPT#attempt-789',
    SK: 'ANSWER#001#q-123',
    // ... answer data
  },
  ConditionExpression: 'attribute_not_exists(PK) OR #status = :inProgress',
  ExpressionAttributeNames: {
    '#status': 'status'
  },
  ExpressionAttributeValues: {
    ':inProgress': 'IN_PROGRESS'
  }
};
```

### 6.4 Prevent Duplicate Submission

```typescript
const params = {
  TableName: 'OnlineExamSystem',
  Key: {
    PK: 'ATTEMPT#attempt-789',
    SK: 'METADATA'
  },
  UpdateExpression: 'SET #status = :submitted, submittedAt = :now',
  ConditionExpression: '#status = :inProgress',
  ExpressionAttributeNames: {
    '#status': 'status'
  },
  ExpressionAttributeValues: {
    ':submitted': 'SUBMITTED',
    ':inProgress': 'IN_PROGRESS',
    ':now': new Date().toISOString()
  }
};
```

---

## 7. SECURITY CONSIDERATIONS

### 7.1 Data Access Rules

**Students can:**
- Read their own user profile
- Read their enrolled courses
- Read published exams for enrolled courses
- Read questions (without correct answers) during active attempt
- Create and update their own attempts (while IN_PROGRESS)
- Read their own results (if released)

**Students cannot:**
- Read other students' attempts or answers
- Read correct answers before submission
- Modify submitted attempts
- Read unreleased results

**Instructors can:**
- Read their assigned courses
- Create/read/update/delete exams for their courses
- Read all attempts and answers for their exams
- Grade submissions
- Release results

**Instructors cannot:**
- Access other instructors' courses
- Modify student attempts directly
- Access unrelated courses

**Administrators can:**
- Full access to all entities
- Create/manage users
- Assign instructors to courses
- View all analytics

### 7.2 Conditional Write Patterns

**Critical Operations Requiring Conditions:**

1. **Exam Submission**: Ensure status is IN_PROGRESS
2. **Answer Saving**: Ensure attempt is still active
3. **Result Release**: Ensure grading is complete
4. **Exam Start**: Ensure no existing attempt

---

## 8. PERFORMANCE OPTIMIZATION

### 8.1 Hot Partition Avoidance

**Strategies:**
- Use composite partition keys where appropriate
- Distribute writes across different partitions
- Avoid single high-traffic partition keys

**Example**: Exams are partitioned by examId, not by "ALL_EXAMS"

### 8.2 Query Optimization

**Best Practices:**
- Always use Query, not Scan
- Use sparse indexes for conditional queries
- Implement pagination for large result sets
- Use ProjectionExpression to retrieve only needed attributes

### 8.3 Write Optimization

**Strategies:**
- Use BatchWriteItem for bulk operations (up to 25 items)
- Use TransactWriteItems for atomic operations (up to 100 items)
- Implement exponential backoff for throttling

---

## 9. COST ESTIMATION

### 9.1 Storage Costs

**Assumptions:**
- 100 students
- 10 courses
- 50 exams
- 25 questions per exam
- 10 exam attempts per student per semester

**Estimated Items:**
- Users: 110 (100 students + 10 instructors)
- Courses: 10
- Enrollments: 500 (50 enrollments per student)
- Exams: 50
- Questions: 1,250 (50 exams × 25 questions)
- Attempts: 1,000 (100 students × 10 exams)
- Answers: 25,000 (1,000 attempts × 25 questions)
- Results: 1,000

**Total Items**: ~29,000 items

**Average Item Size**: 1 KB

**Total Storage**: ~29 MB

**Storage Cost**: $0.25 per GB-month
**Monthly Cost**: **~$0.01** (negligible)

### 9.2 Request Costs

**On-Demand Pricing:**
- Write: $1.25 per million requests
- Read: $0.25 per million requests

**Estimated Monthly Requests:**
- Writes: ~10,000
- Reads: ~100,000

**Monthly Cost**: **~$0.04**

**Total DynamoDB Cost**: **~$0.05/month** (well within free tier)

---

## 10. BACKUP AND RECOVERY

### 10.1 Point-in-Time Recovery (PITR)

**Configuration:**
- Enabled on table creation
- 35-day retention
- Recovery to any point in time
- No performance impact

### 10.2 Manual Backups

**Strategy:**
- Create before major schema changes
- Create before bulk data operations
- Stored indefinitely until manually deleted

### 10.3 Recovery Procedures

**Accidental Deletion:**
1. Identify deletion timestamp
2. Restore to 1 minute before deletion
3. Verify restored data
4. Resume operations

**Data Corruption:**
1. Identify corruption source
2. Restore to last known good state
3. Replay operations if possible

---

## DOCUMENT APPROVAL

**Status**: Draft - Pending Review

**Database Design Review Required**: Yes

**Prepared By**: Kiro AI Agent  
**Review Required**: Project Owner

---

**END OF DATABASE DESIGN DOCUMENT**
