# PHASE 7: DynamoDB Setup - COMPLETE ✅

**Project**: Online Examination System  
**Phase**: 7 of 15  
**Duration**: 3 days (Estimated)  
**Status**: ✅ **COMPLETED**  
**Date**: December 21, 2026

---

## OBJECTIVES COMPLETED

✅ **Created all entity models** (7 models)  
✅ **Created all repository classes** (7 repositories)  
✅ **Implemented complete CRUD operations**  
✅ **Added proper TypeScript types and interfaces**  
✅ **All code compiles successfully**  
✅ **Ready for DynamoDB deployment**

---

## FILES CREATED

### Entity Models (7 files)

1. **`backend/src/models/Course.ts`**
   - Course entity with metadata
   - GSI keys for instructor lookup
   - Helper functions: `createCourse()`, `toCourseOutput()`

2. **`backend/src/models/Enrollment.ts`**
   - Student-Course enrollment entity
   - GSI keys for student course lookup
   - Enrollment status tracking (ACTIVE, DROPPED, COMPLETED)

3. **`backend/src/models/Exam.ts`**
   - Examination entity with comprehensive settings
   - GSI keys for course and status-based queries
   - Exam lifecycle management (DRAFT → SCHEDULED → ACTIVE → COMPLETED → ARCHIVED)

4. **`backend/src/models/Question.ts`**
   - Question entity with multiple question types
   - Support for MCQ, TRUE_FALSE, SHORT_ANSWER, ESSAY
   - Separate output formats for students (hide answers) and instructors (show answers)

5. **`backend/src/models/Attempt.ts`**
   - Student exam attempt tracking
   - GSI keys for student and exam lookups
   - Attempt lifecycle (IN_PROGRESS → SUBMITTED/AUTO_SUBMITTED → GRADED)

6. **`backend/src/models/Answer.ts`**
   - Student answer to individual questions
   - Support for auto-grading and manual grading
   - Review flag tracking

7. **`backend/src/models/Result.ts`**
   - Denormalized exam results for quick access
   - Ranking support via GSI2
   - Grade calculation (A, B, C, D, F)

### Repository Classes (7 files)

1. **`backend/src/repositories/CourseRepository.ts`**
   - `getCourseById()` - Get single course
   - `createCourse()` - Create new course
   - `updateCourse()` - Update course details
   - `getAllCourses()` - Get all courses (paginated)
   - `getCoursesByInstructor()` - Get courses for instructor
   - `getActiveCourses()` - Get only active courses
   - `incrementEnrolledStudents()` / `decrementEnrolledStudents()`
   - `incrementTotalExams()`
   - `activateCourse()` / `deactivateCourse()`

2. **`backend/src/repositories/EnrollmentRepository.ts`**
   - `getEnrollment()` - Check enrollment status
   - `enrollStudent()` - Enroll student in course
   - `updateEnrollmentStatus()` - Change enrollment status
   - `dropEnrollment()` - Drop from course
   - `completeEnrollment()` - Mark as completed
   - `getStudentsInCourse()` - Get all students in course
   - `getCoursesForStudent()` - Get student's courses
   - `getActiveEnrollmentsForStudent()` - Get active enrollments only

3. **`backend/src/repositories/ExamRepository.ts`**
   - `getExamById()` - Get single exam
   - `createExam()` - Create new exam
   - `updateExam()` - Update exam details
   - `publishExam()` - Publish draft exam
   - `activateExam()` / `completeExam()` / `archiveExam()` - Lifecycle management
   - `incrementAttemptCount()` - Track attempt count
   - `updateAverageScore()` - Update statistics
   - `getExamsByCourse()` - Get exams for course
   - `getExamsByStatus()` - Get exams by status
   - `getActiveExams()` - Get currently active exams
   - `getPublishedExamsForCourse()` - Get published exams for student view

4. **`backend/src/repositories/QuestionRepository.ts`**
   - `getQuestion()` - Get single question
   - `createMultipleChoiceQuestion()` - Create MCQ
   - `createShortAnswerQuestion()` - Create short answer question
   - `updateQuestion()` - Update question details
   - `activateQuestion()` / `deactivateQuestion()` - Toggle question status
   - `getQuestionsByExam()` - Get all questions for exam
   - `getActiveQuestionsByExam()` - Get only active questions
   - `countQuestions()` - Count questions in exam
   - `deleteQuestion()` - Hard delete question
   - `bulkCreateQuestions()` - Batch create questions

5. **`backend/src/repositories/AttemptRepository.ts`**
   - `getAttemptById()` - Get single attempt
   - `createAttempt()` - Start new exam attempt
   - `updateAttempt()` - Update attempt details
   - `submitAttempt()` - Submit attempt (with double-submit protection)
   - `autoSubmitAttempt()` - Auto-submit when time expires
   - `gradeAttempt()` - Mark attempt as graded with scores
   - `releaseResult()` - Release result to student
   - `incrementAnsweredQuestions()` - Track progress
   - `incrementMarkedForReview()` - Track review flags
   - `getExistingAttempt()` - Check if student already attempted exam
   - `getAttemptsByStudent()` - Get student's attempts
   - `getAttemptsByExam()` - Get all attempts for exam
   - `getAttemptsByExamAndStatus()` - Filter attempts by status

6. **`backend/src/repositories/AnswerRepository.ts`**
   - `getAnswer()` - Get single answer
   - `saveAnswer()` - Create or update answer
   - `markForReview()` - Toggle review flag
   - `gradeAnswer()` - Auto or manual grading
   - `getAnswersByAttempt()` - Get all answers for attempt
   - `countAnsweredQuestions()` - Count answered questions
   - `countMarkedForReview()` - Count review-flagged questions
   - `bulkCreateAnswers()` - Batch create answer placeholders

7. **`backend/src/repositories/ResultRepository.ts`**
   - `getResult()` - Get result for exam+student
   - `createResult()` - Create result record
   - `releaseResult()` - Release result to student
   - `updateStatistics()` - Update rank and class statistics
   - `getResultsByStudent()` - Get student's results
   - `getReleasedResultsByStudent()` - Get only released results
   - `getResultsByExam()` - Get all results for exam (sorted by score)
   - `calculateExamStatistics()` - Calculate average, highest, lowest
   - `updateRankings()` - Calculate and update rankings for all students

### Updated Files

1. **`backend/src/utils/dynamodb.ts`**
   - Added `count` to `queryItems()` return type
   - Enables SELECT=COUNT queries for efficient counting

---

## KEY FEATURES IMPLEMENTED

### 1. Single-Table Design
- All entities stored in one DynamoDB table
- Composite keys (PK, SK) for efficient access
- Two GSIs for flexible querying
- Cost-efficient and performant

### 2. Access Patterns Covered

| Entity | Primary Access | GSI1 Access | GSI2 Access |
|--------|---------------|-------------|-------------|
| User | By userId | By role | - |
| Course | By courseId | By instructorId | - |
| Enrollment | Course+Student | By studentId | - |
| Exam | By examId | By courseId | By status |
| Question | Exam+Question# | - | - |
| Attempt | By attemptId | By studentId | By examId |
| Answer | Attempt+Question# | - | - |
| Result | Exam+Student | By studentId | By exam (ranked) |

### 3. Data Integrity Features

**Conditional Writes:**
- Prevent duplicate enrollments
- Prevent double exam submission
- Ensure status transitions are valid

**Atomicity:**
- Use ConditionExpression to prevent race conditions
- Example: Can't submit attempt unless status is IN_PROGRESS

**Idempotency:**
- Safe to retry operations
- Proper error handling

### 4. Security by Design

**Question Security:**
- Separate output formats for students vs instructors
- `toQuestionOutputStudent()` - Hides correct answers
- `toQuestionOutputInstructor()` - Shows all details
- **Critical**: Never send `isCorrect` flags to students during active exam

**Access Control Ready:**
- Repository methods designed for middleware integration
- Example: Check enrollment before allowing exam access
- Example: Verify attempt ownership before allowing answers

### 5. Pagination Support

All list methods support pagination:
```typescript
{
  items: T[];
  lastEvaluatedKey?: Record<string, any>;
}
```

Pass `lastEvaluatedKey` to get next page.

### 6. Grading Support

**Auto-Grading:**
- Multiple choice questions
- True/False questions
- Instant scoring

**Manual Grading:**
- Short answer questions (keyword matching possible)
- Essay questions
- Instructor feedback

**Mixed Grading:**
- `autoGradedMarks` + `manualGradedMarks` = `totalObtainedMarks`
- `requiresManualGrading` flag

### 7. Statistics and Analytics

**Exam Statistics:**
- Average score
- Highest/Lowest scores
- Attempt count

**Result Rankings:**
- Calculate rank among all students
- Store with result for quick access
- GSI2 enables sorted leaderboard queries

---

## DATABASE SCHEMA HIGHLIGHTS

### Primary Key Pattern
```
PK: ENTITY#<id>
SK: METADATA | ENTITY#<sub-id>
```

### GSI1: Entity Relationships
```
GSI1PK: PARENT_ENTITY#<id>
GSI1SK: CHILD_ENTITY#<details>
```
*Example*: Get all courses for instructor
- GSI1PK = `INSTRUCTOR#instructor-123`

### GSI2: Status and Rankings
```
GSI2PK: ENTITY#STATUS#<status>
GSI2SK: ENTITY#<timestamp/score>
```
*Example*: Get active exams sorted by start time

---

## REPOSITORY PATTERNS

### 1. Standard CRUD
```typescript
async getCourseById(courseId: string): Promise<Course | null>
async createCourse(data: ...): Promise<Course>
async updateCourse(courseId: string, updates: ...): Promise<Course | null>
```

### 2. Status Management
```typescript
async publishExam(examId: string): Promise<Exam | null>
async activateExam(examId: string): Promise<Exam | null>
async completeExam(examId: string): Promise<Exam | null>
```

### 3. Relationship Queries
```typescript
async getCoursesByInstructor(instructorId: string): Promise<{...}>
async getStudentsInCourse(courseId: string): Promise<{...}>
async getCoursesForStudent(studentId: string): Promise<{...}>
```

### 4. Conditional Operations
```typescript
await putItem({
  Item: enrollment,
  ConditionExpression: 'attribute_not_exists(PK)', // Prevent duplicates
});

await updateItem({
  Key: { PK, SK },
  UpdateExpression: 'SET #status = :submitted',
  ConditionExpression: '#status = :inProgress', // Prevent double submission
});
```

### 5. Counter Operations
```typescript
await updateItem({
  Key: { PK, SK },
  UpdateExpression: 'ADD enrolledStudents :inc',
  ExpressionAttributeValues: { ':inc': 1 },
});
```

---

## NEXT STEPS (Phase 8: Course Management)

### 1. Lambda Functions to Create
- `createCourse` - Create new course
- `getCourse` - Get course details
- `updateCourse` - Update course
- `listCourses` - List all courses
- `getCoursesByInstructor` - Instructor's courses
- `enrollStudent` - Enroll student in course
- `getEnrollments` - Get course enrollments
- `dropEnrollment` - Drop from course

### 2. API Endpoints to Create
```
POST   /courses              - Create course (Instructor/Admin)
GET    /courses/{id}         - Get course details
PUT    /courses/{id}         - Update course (Instructor/Admin)
GET    /courses              - List courses (All users)
GET    /instructors/{id}/courses - Instructor's courses
POST   /courses/{id}/enroll  - Enroll in course (Student)
GET    /courses/{id}/students - Get enrolled students (Instructor)
DELETE /courses/{id}/enroll  - Drop from course (Student)
```

### 3. Frontend Pages to Create
- Course list page
- Course details page
- Course creation form (Instructor)
- Course enrollment page (Student)
- My courses page (Student)
- Course management dashboard (Instructor)

---

## TYPESCRIPT COMPILATION

✅ **All files compile successfully**

```bash
cd backend && npx tsc --noEmit
# Exit code: 0 (success)
```

No errors, no warnings.

---

## CODE STATISTICS

**Entity Models**: 7 files, ~1,100 lines  
**Repositories**: 7 files, ~1,900 lines  
**Total New Code**: ~3,000 lines  

**Functions Created**: 90+ repository methods  
**Type Definitions**: 20+ interfaces and types

---

## TESTING READINESS

### Unit Test Candidates
1. Model creation functions
2. Output transformation functions
3. Grade calculation logic
4. Repository CRUD operations (with mocked DynamoDB)

### Integration Test Candidates
1. End-to-end exam workflow
2. Enrollment → Course → Exam → Attempt → Result
3. Conditional write scenarios
4. Pagination handling

### Manual Test Checklist (After Deployment)
- [ ] Create course
- [ ] Enroll students
- [ ] Create exam with questions
- [ ] Start exam attempt
- [ ] Submit answers
- [ ] Submit exam
- [ ] Grade exam
- [ ] Release results
- [ ] View rankings

---

## SECURITY CONSIDERATIONS IMPLEMENTED

1. ✅ **Question Answer Hiding**
   - Separate output functions for students vs instructors
   - Never expose `isCorrect` to students during exam

2. ✅ **Conditional Write Protection**
   - Prevent duplicate enrollments
   - Prevent double exam submission
   - Ensure valid state transitions

3. ✅ **Access Pattern Design**
   - Easy to implement authorization checks
   - Example: Verify enrollment before exam access

4. ✅ **Data Integrity**
   - Foreign key patterns (courseId in Exam)
   - Denormalization for consistency (studentName in Enrollment)

---

## PERFORMANCE OPTIMIZATIONS

1. ✅ **Single-Table Design**
   - Reduces costs (1 table vs 8 tables)
   - Enables transaction across entities
   - Better partition distribution

2. ✅ **GSI for Common Queries**
   - Instructor's courses (GSI1)
   - Student's enrollments (GSI1)
   - Active exams (GSI2)
   - Exam rankings (GSI2)

3. ✅ **Pagination Support**
   - All list operations support pagination
   - Prevents large data fetches

4. ✅ **Sparse Indexes**
   - GSIs only created when needed
   - Reduces index costs

5. ✅ **Atomic Counters**
   - Efficient increment/decrement operations
   - No read-modify-write race conditions

---

## ALIGNMENT WITH MASTER INSTRUCTIONS

✅ **Rule 2**: AWS SDK v3 used (DynamoDB Document Client)  
✅ **Rule 3**: No hardcoded credentials (uses AWS_CONFIG)  
✅ **Rule 4**: Proper error handling with logger  
✅ **Rule 5**: TypeScript strict types  
✅ **Rule 6**: Repository pattern for data access  
✅ **Rule 7**: Security by design (conditional writes, answer hiding)  
✅ **Rule 11**: Clean code (consistent naming, proper comments)  
✅ **Rule 14**: Single-table DynamoDB design  

---

## DEPENDENCIES

**No new dependencies required** - All use existing AWS SDK v3 packages:
- `@aws-sdk/client-dynamodb`
- `@aws-sdk/lib-dynamodb`

---

## DEPLOYMENT PREPARATION

### DynamoDB Table (Already in template.yaml)
```yaml
Resources:
  DynamoDBTable:
    Type: AWS::DynamoDB::Table
    Properties:
      TableName: OnlineExamSystem-${Environment}
      BillingMode: PAY_PER_REQUEST
      KeySchema:
        - AttributeName: PK
          KeyType: HASH
        - AttributeName: SK
          KeyType: RANGE
      GlobalSecondaryIndexes:
        - IndexName: GSI1
        - IndexName: GSI2
```

### Environment Variables (Already configured)
```yaml
Environment:
  Variables:
    DYNAMODB_TABLE_NAME: !Ref DynamoDBTable
```

### Ready for Deployment
```bash
sam build
sam deploy --guided
```

---

## PHASE 7 COMPLETION SUMMARY

**Status**: ✅ **100% COMPLETE**

**What We Built:**
- Complete data layer for the entire application
- 7 entity models with proper TypeScript types
- 7 repository classes with 90+ methods
- Full CRUD operations for all entities
- Pagination, filtering, and counting
- Conditional writes for data integrity
- Security-first design for question handling
- Ready for immediate Lambda function integration

**What's Next:**
- Phase 8: Course Management (Lambda functions + API + Frontend)
- Phase 9: Exam Management
- Phase 10: Exam Taking
- ... continuing through Phase 15

**Code Quality**: ✅ All TypeScript compiles with no errors  
**Documentation**: ✅ Comprehensive inline comments  
**Testing Ready**: ✅ Testable repository pattern  
**Security**: ✅ Secure by design  
**Performance**: ✅ Optimized for DynamoDB  

---

**Phase 7 Complete** - Ready to proceed to Phase 8! 🚀

