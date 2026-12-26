# API DESIGN
## Online Examination System - REST API Specification

**Document Version:** 1.0  
**Date:** December 21, 2026  
**API Type:** RESTful API  
**Protocol:** HTTPS  
**Format:** JSON

---

## 1. API OVERVIEW

### 1.1 Base URL

```
Development: https://{api-id}.execute-api.{region}.amazonaws.com/dev
Production:  https://{api-id}.execute-api.{region}.amazonaws.com/prod
```

### 1.2 Authentication

**Type**: Bearer Token (JWT)

**Header**:
```
Authorization: Bearer <JWT_TOKEN>
```

**Token Source**: Amazon Cognito User Pools

**Token Expiration**: 1 hour

### 1.3 Standard Response Format

**Success Response**:
```json
{
  "success": true,
  "data": { ... } | [ ... ],
  "message": "Operation successful"
}
```

**Error Response**:
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": { ... } // Optional
  }
}
```

**Paginated Response**:
```json
{
  "success": true,
  "data": [ ... ],
  "pagination": {
    "lastEvaluatedKey": "encoded-key",
    "hasMore": true,
    "count": 25
  }
}
```

### 1.4 HTTP Status Codes

| Code | Description | Usage |
|------|-------------|-------|
| 200 | OK | Successful GET, PUT |
| 201 | Created | Successful POST (resource created) |
| 204 | No Content | Successful DELETE |
| 400 | Bad Request | Invalid input, validation error |
| 401 | Unauthorized | Missing or invalid authentication |
| 403 | Forbidden | Insufficient permissions |
| 404 | Not Found | Resource not found |
| 409 | Conflict | Duplicate submission, conflict |
| 422 | Unprocessable Entity | Business logic validation failed |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Server Error | Server error |
| 503 | Service Unavailable | Temporary unavailability |

### 1.5 Error Codes

```
AUTH_001: Invalid credentials
AUTH_002: Token expired
AUTH_003: Unauthorized access
AUTH_004: Insufficient permissions

USER_001: User not found
USER_002: User already exists
USER_003: Invalid user data

COURSE_001: Course not found
COURSE_002: Course already exists
COURSE_003: Cannot delete course with active exams

EXAM_001: Exam not found
EXAM_002: Exam not published
EXAM_003: Exam not started yet
EXAM_004: Exam has ended
EXAM_005: Exam already in progress

ATTEMPT_001: Attempt not found
ATTEMPT_002: Attempt already exists
ATTEMPT_003: Attempt already submitted
ATTEMPT_004: Invalid attempt status

QUESTION_001: Question not found
QUESTION_002: Invalid question data

RESULT_001: Result not found
RESULT_002: Result not released yet

STORAGE_001: Invalid file type
STORAGE_002: File size exceeds limit
STORAGE_003: Upload failed

GENERAL_001: Validation error
GENERAL_002: Database error
GENERAL_003: Internal server error
```

---

## 2. AUTHENTICATION ENDPOINTS

### 2.1 Get Current User

**Endpoint**: `GET /me`

**Description**: Get authenticated user's profile

**Authentication**: Required

**Request**:
```
GET /me
Authorization: Bearer <token>
```

**Response** (200):
```json
{
  "success": true,
  "data": {
    "userId": "123e4567-e89b-12d3-a456-426614174000",
    "email": "john.doe@university.edu",
    "firstName": "John",
    "lastName": "Doe",
    "role": "STUDENT",
    "profileImageUrl": "https://presigned-url...",
    "isActive": true,
    "emailVerified": true,
    "createdAt": "2026-09-01T00:00:00Z"
  }
}
```

**Errors**:
- 401: Token invalid or expired
- 404: User not found

---

## 3. USER MANAGEMENT ENDPOINTS

### 3.1 List Users

**Endpoint**: `GET /users`

**Description**: Get list of all users (paginated)

**Authentication**: Required (Administrator only)

**Query Parameters**:
- `role` (optional): Filter by role (ADMINISTRATOR, INSTRUCTOR, STUDENT)
- `limit` (optional): Items per page (default: 25, max: 100)
- `lastKey` (optional): Pagination token

**Request**:
```
GET /users?role=STUDENT&limit=25
Authorization: Bearer <token>
```

**Response** (200):
```json
{
  "success": true,
  "data": [
    {
      "userId": "user-001",
      "email": "john@university.edu",
      "firstName": "John",
      "lastName": "Doe",
      "role": "STUDENT",
      "isActive": true,
      "createdAt": "2026-09-01T00:00:00Z"
    }
  ],
  "pagination": {
    "lastEvaluatedKey": "encoded-key",
    "hasMore": true,
    "count": 25
  }
}
```

**Errors**:
- 401: Unauthorized
- 403: Not an administrator

---

### 3.2 Create User

**Endpoint**: `POST /users`

**Description**: Create a new user

**Authentication**: Required (Administrator only)

**Request Body**:
```json
{
  "email": "newuser@university.edu",
  "firstName": "Jane",
  "lastName": "Smith",
  "role": "STUDENT",
  "temporaryPassword": "TempPass123!"
}
```

**Response** (201):
```json
{
  "success": true,
  "data": {
    "userId": "new-user-id",
    "email": "newuser@university.edu",
    "firstName": "Jane",
    "lastName": "Smith",
    "role": "STUDENT",
    "isActive": true,
    "emailVerified": false,
    "createdAt": "2026-12-21T10:00:00Z"
  },
  "message": "User created successfully. Verification email sent."
}
```

**Validation Rules**:
- Email: Valid email format, unique
- FirstName: 1-50 characters
- LastName: 1-50 characters
- Role: ADMINISTRATOR | INSTRUCTOR | STUDENT
- Password: Min 8 chars, uppercase, lowercase, number, special char

**Errors**:
- 400: Validation error
- 403: Not an administrator
- 409: User already exists

---

### 3.3 Update User

**Endpoint**: `PUT /users/{userId}`

**Description**: Update user information

**Authentication**: Required (Administrator or self)

**Path Parameters**:
- `userId`: User ID to update

**Request Body**:
```json
{
  "firstName": "John",
  "lastName": "Doe Updated",
  "profileImageKey": "profiles/user-123.jpg"
}
```

**Response** (200):
```json
{
  "success": true,
  "data": {
    "userId": "user-123",
    "email": "john@university.edu",
    "firstName": "John",
    "lastName": "Doe Updated",
    "role": "STUDENT",
    "updatedAt": "2026-12-21T10:30:00Z"
  },
  "message": "User updated successfully"
}
```

**Errors**:
- 403: Insufficient permissions
- 404: User not found

---

### 3.4 Deactivate User

**Endpoint**: `DELETE /users/{userId}`

**Description**: Deactivate a user account

**Authentication**: Required (Administrator only)

**Path Parameters**:
- `userId`: User ID to deactivate

**Response** (200):
```json
{
  "success": true,
  "message": "User deactivated successfully"
}
```

**Errors**:
- 403: Not an administrator
- 404: User not found

---

## 4. COURSE MANAGEMENT ENDPOINTS

### 4.1 List Courses

**Endpoint**: `GET /courses`

**Description**: Get list of courses

**Authentication**: Required

**Query Parameters**:
- `instructorId` (optional): Filter by instructor
- `limit` (optional): Items per page

**Response** (200):
```json
{
  "success": true,
  "data": [
    {
      "courseId": "course-001",
      "courseCode": "CS101",
      "courseName": "Introduction to Computer Science",
      "description": "Fundamentals of programming",
      "instructorId": "instructor-123",
      "instructorName": "Prof. Jane Smith",
      "enrolledStudents": 45,
      "totalExams": 5,
      "isActive": true,
      "createdAt": "2026-09-01T00:00:00Z"
    }
  ]
}
```

---

### 4.2 Get Course Details

**Endpoint**: `GET /courses/{courseId}`

**Description**: Get detailed course information

**Authentication**: Required

**Response** (200):
```json
{
  "success": true,
  "data": {
    "courseId": "course-001",
    "courseCode": "CS101",
    "courseName": "Introduction to Computer Science",
    "description": "Fundamentals of programming and algorithms",
    "instructorId": "instructor-123",
    "instructorName": "Prof. Jane Smith",
    "enrolledStudents": 45,
    "totalExams": 5,
    "isActive": true,
    "createdAt": "2026-09-01T00:00:00Z",
    "upcomingExams": [
      {
        "examId": "exam-001",
        "title": "Midterm Examination",
        "startTime": "2026-12-25T09:00:00Z"
      }
    ]
  }
}
```

---

### 4.3 Create Course

**Endpoint**: `POST /courses`

**Description**: Create a new course

**Authentication**: Required (Administrator only)

**Request Body**:
```json
{
  "courseCode": "CS101",
  "courseName": "Introduction to Computer Science",
  "description": "Fundamentals of programming and algorithms",
  "instructorId": "instructor-123"
}
```

**Response** (201):
```json
{
  "success": true,
  "data": {
    "courseId": "course-new",
    "courseCode": "CS101",
    "courseName": "Introduction to Computer Science",
    "createdAt": "2026-12-21T10:00:00Z"
  },
  "message": "Course created successfully"
}
```

---

### 4.4 Update Course

**Endpoint**: `PUT /courses/{courseId}`

**Description**: Update course information

**Authentication**: Required (Administrator only)

**Request Body**:
```json
{
  "courseName": "Introduction to CS - Updated",
  "description": "Updated description",
  "instructorId": "new-instructor-456"
}
```

**Response** (200):
```json
{
  "success": true,
  "data": {
    "courseId": "course-001",
    "courseName": "Introduction to CS - Updated",
    "updatedAt": "2026-12-21T11:00:00Z"
  },
  "message": "Course updated successfully"
}
```

---

### 4.5 Delete Course

**Endpoint**: `DELETE /courses/{courseId}`

**Description**: Delete or archive a course

**Authentication**: Required (Administrator only)

**Response** (200):
```json
{
  "success": true,
  "message": "Course deleted successfully"
}
```

**Errors**:
- 409: Cannot delete course with active exams

---

## 5. EXAMINATION MANAGEMENT ENDPOINTS

### 5.1 List Exams

**Endpoint**: `GET /exams`

**Description**: Get list of exams (filtered by role and permissions)

**Authentication**: Required

**Query Parameters**:
- `courseId` (optional): Filter by course
- `status` (optional): DRAFT, SCHEDULED, ACTIVE, COMPLETED, ARCHIVED
- `limit` (optional): Items per page

**Response** (200):
```json
{
  "success": true,
  "data": [
    {
      "examId": "exam-001",
      "courseId": "course-001",
      "courseName": "Introduction to Computer Science",
      "title": "Midterm Examination",
      "description": "Covers chapters 1-5",
      "startTime": "2026-12-25T09:00:00Z",
      "endTime": "2026-12-25T11:00:00Z",
      "durationMinutes": 90,
      "totalMarks": 100,
      "totalQuestions": 25,
      "isPublished": true,
      "status": "SCHEDULED"
    }
  ]
}
```

---

### 5.2 Get Exam Details

**Endpoint**: `GET /exams/{examId}`

**Description**: Get detailed exam information

**Authentication**: Required

**Response** (200):
```json
{
  "success": true,
  "data": {
    "examId": "exam-001",
    "courseId": "course-001",
    "courseName": "Introduction to Computer Science",
    "title": "Midterm Examination",
    "description": "Covers chapters 1-5",
    "instructions": "Answer all questions. No external resources allowed.",
    "startTime": "2026-12-25T09:00:00Z",
    "endTime": "2026-12-25T11:00:00Z",
    "durationMinutes": 90,
    "totalMarks": 100,
    "passingMarks": 50,
    "totalQuestions": 25,
    "isPublished": true,
    "status": "SCHEDULED",
    "attemptCount": 0,
    "createdAt": "2026-12-15T10:00:00Z",
    "createdBy": "instructor-123",
    "createdByName": "Prof. Jane Smith"
  }
}
```

---

### 5.3 Create Exam

**Endpoint**: `POST /exams`

**Description**: Create a new examination

**Authentication**: Required (Instructor only)

**Request Body**:
```json
{
  "courseId": "course-001",
  "title": "Final Examination",
  "description": "Comprehensive final exam",
  "instructions": "Answer all questions. Duration: 2 hours.",
  "startTime": "2027-01-15T09:00:00Z",
  "endTime": "2027-01-15T12:00:00Z",
  "durationMinutes": 120,
  "totalMarks": 100,
  "passingMarks": 50,
  "randomizeQuestions": false,
  "showResultsImmediately": false
}
```

**Response** (201):
```json
{
  "success": true,
  "data": {
    "examId": "exam-new",
    "courseId": "course-001",
    "title": "Final Examination",
    "status": "DRAFT",
    "createdAt": "2026-12-21T10:00:00Z"
  },
  "message": "Exam created successfully"
}
```

**Validation Rules**:
- startTime must be in future
- endTime must be after startTime
- durationMinutes must be positive
- passingMarks must be <= totalMarks
- Instructor must be assigned to course

---

### 5.4 Update Exam

**Endpoint**: `PUT /exams/{examId}`

**Description**: Update examination details

**Authentication**: Required (Instructor - course owner)

**Request Body**:
```json
{
  "title": "Updated Title",
  "description": "Updated description",
  "instructions": "Updated instructions",
  "startTime": "2027-01-15T10:00:00Z"
}
```

**Response** (200):
```json
{
  "success": true,
  "data": {
    "examId": "exam-001",
    "title": "Updated Title",
    "updatedAt": "2026-12-21T11:00:00Z"
  },
  "message": "Exam updated successfully"
}
```

**Restrictions**:
- Cannot update if exam has started
- Cannot update if students have attempted

---

### 5.5 Publish Exam

**Endpoint**: `POST /exams/{examId}/publish`

**Description**: Publish an exam (make it visible to students)

**Authentication**: Required (Instructor - course owner)

**Request Body**:
```json
{
  "isPublished": true
}
```

**Response** (200):
```json
{
  "success": true,
  "message": "Exam published successfully"
}
```

**Validation**:
- Exam must have at least 1 question
- Exam must have valid start/end times

---

### 5.6 Delete Exam

**Endpoint**: `DELETE /exams/{examId}`

**Description**: Delete an examination

**Authentication**: Required (Instructor - course owner)

**Response** (200):
```json
{
  "success": true,
  "message": "Exam deleted successfully"
}
```

**Restrictions**:
- Cannot delete if students have attempted
- Can archive instead of delete if attempts exist

---

## 6. QUESTION MANAGEMENT ENDPOINTS

### 6.1 Get Questions

**Endpoint**: `GET /exams/{examId}/questions`

**Description**: Get all questions for an exam

**Authentication**: Required

**Response for Instructor** (200):
```json
{
  "success": true,
  "data": [
    {
      "questionId": "q-123",
      "questionNumber": 1,
      "questionType": "MULTIPLE_CHOICE",
      "questionText": "What is the time complexity of binary search?",
      "imageUrl": "https://presigned-url...",
      "options": [
        { "optionId": "a", "text": "O(n)", "isCorrect": false },
        { "optionId": "b", "text": "O(log n)", "isCorrect": true },
        { "optionId": "c", "text": "O(n^2)", "isCorrect": false },
        { "optionId": "d", "text": "O(1)", "isCorrect": false }
      ],
      "marks": 4,
      "explanation": "Binary search divides the search space in half.",
      "difficulty": "MEDIUM"
    }
  ]
}
```

**Response for Student (during exam)** (200):
```json
{
  "success": true,
  "data": [
    {
      "questionId": "q-123",
      "questionNumber": 1,
      "questionType": "MULTIPLE_CHOICE",
      "questionText": "What is the time complexity of binary search?",
      "imageUrl": "https://presigned-url...",
      "options": [
        { "optionId": "a", "text": "O(n)" },
        { "optionId": "b", "text": "O(log n)" },
        { "optionId": "c", "text": "O(n^2)" },
        { "optionId": "d", "text": "O(1)" }
      ],
      "marks": 4
    }
  ]
}
```

**Note**: Correct answers, explanations removed for students

---

### 6.2 Create Question

**Endpoint**: `POST /exams/{examId}/questions`

**Description**: Create a new question for an exam

**Authentication**: Required (Instructor - course owner)

**Request Body (Multiple Choice)**:
```json
{
  "questionType": "MULTIPLE_CHOICE",
  "questionText": "What is the time complexity of binary search?",
  "imageKey": "question-images/exam-001/q-123.png",
  "options": [
    { "optionId": "a", "text": "O(n)", "isCorrect": false },
    { "optionId": "b", "text": "O(log n)", "isCorrect": true },
    { "optionId": "c", "text": "O(n^2)", "isCorrect": false },
    { "optionId": "d", "text": "O(1)", "isCorrect": false }
  ],
  "marks": 4,
  "explanation": "Binary search divides the search space in half.",
  "difficulty": "MEDIUM"
}
```

**Request Body (Essay)**:
```json
{
  "questionType": "ESSAY",
  "questionText": "Explain the difference between stack and heap memory.",
  "marks": 10,
  "difficulty": "HARD"
}
```

**Response** (201):
```json
{
  "success": true,
  "data": {
    "questionId": "q-new",
    "examId": "exam-001",
    "questionNumber": 26,
    "questionType": "MULTIPLE_CHOICE",
    "createdAt": "2026-12-21T10:00:00Z"
  },
  "message": "Question created successfully"
}
```

**Validation Rules**:
- MCQ must have 2-6 options
- MCQ must have exactly 1 correct answer
- TRUE_FALSE must have exactly 2 options
- Essay requires no options
- Marks must be positive

---

### 6.3 Update Question

**Endpoint**: `PUT /questions/{questionId}`

**Description**: Update an existing question

**Authentication**: Required (Instructor - course owner)

**Request Body**:
```json
{
  "questionText": "Updated question text",
  "marks": 5
}
```

**Response** (200):
```json
{
  "success": true,
  "data": {
    "questionId": "q-123",
    "updatedAt": "2026-12-21T11:00:00Z"
  },
  "message": "Question updated successfully"
}
```

**Restrictions**:
- Cannot update if exam has started and students have answered

---

### 6.4 Delete Question

**Endpoint**: `DELETE /questions/{questionId}`

**Description**: Delete a question

**Authentication**: Required (Instructor - course owner)

**Response** (200):
```json
{
  "success": true,
  "message": "Question deleted successfully"
}
```

**Restrictions**:
- Cannot delete if students have attempted the exam

---

## 7. EXAM ATTEMPT ENDPOINTS

### 7.1 Start Exam

**Endpoint**: `POST /exams/{examId}/start`

**Description**: Start a new exam attempt

**Authentication**: Required (Student only)

**Response** (201):
```json
{
  "success": true,
  "data": {
    "attemptId": "attempt-new",
    "examId": "exam-001",
    "studentId": "student-456",
    "startedAt": "2026-12-25T09:05:00Z",
    "durationMinutes": 90,
    "endTime": "2026-12-25T10:35:00Z",
    "status": "IN_PROGRESS",
    "totalQuestions": 25,
    "answeredQuestions": 0
  },
  "message": "Exam started successfully"
}
```

**Validation**:
- Student must be enrolled in course
- Exam must be published
- Current time must be between startTime and endTime
- Student must not have existing attempt
- Backend validates all timing (server time, not client time)

**Errors**:
- 403: Not enrolled in course
- 409: Attempt already exists
- 422: Exam not available (not started, ended, not published)

---

### 7.2 Get Attempt Details

**Endpoint**: `GET /attempts/{attemptId}`

**Description**: Get exam attempt details with questions and saved answers

**Authentication**: Required (Student - owner, or Instructor - course owner)

**Response** (200):
```json
{
  "success": true,
  "data": {
    "attemptId": "attempt-789",
    "examId": "exam-001",
    "examTitle": "Midterm Examination",
    "studentId": "student-456",
    "startedAt": "2026-12-25T09:05:00Z",
    "submittedAt": null,
    "durationMinutes": 90,
    "endTime": "2026-12-25T10:35:00Z",
    "status": "IN_PROGRESS",
    "totalQuestions": 25,
    "answeredQuestions": 15,
    "markedForReview": 3,
    "questions": [
      {
        "questionId": "q-123",
        "questionNumber": 1,
        "questionType": "MULTIPLE_CHOICE",
        "questionText": "What is the time complexity...",
        "options": [
          { "optionId": "a", "text": "O(n)" },
          { "optionId": "b", "text": "O(log n)" },
          { "optionId": "c", "text": "O(n^2)" },
          { "optionId": "d", "text": "O(1)" }
        ],
        "marks": 4,
        "savedAnswer": {
          "selectedOption": "b",
          "isMarkedForReview": false,
          "lastUpdatedAt": "2026-12-25T09:15:00Z"
        }
      }
    ]
  }
}
```

**Note**: 
- For students during exam: No correct answers included
- For instructors after submission: Include correct answers and grading

---

### 7.3 Save Answer

**Endpoint**: `PUT /attempts/{attemptId}/answers`

**Description**: Save or update an answer (auto-save and manual save)

**Authentication**: Required (Student - owner)

**Request Body**:
```json
{
  "questionId": "q-123",
  "answerType": "MULTIPLE_CHOICE",
  "selectedOption": "b",
  "isMarkedForReview": false
}
```

**Request Body (Essay)**:
```json
{
  "questionId": "q-456",
  "answerType": "ESSAY",
  "answerText": "Stack memory is used for static allocation...",
  "isMarkedForReview": false
}
```

**Response** (200):
```json
{
  "success": true,
  "data": {
    "questionId": "q-123",
    "savedAt": "2026-12-25T09:15:00Z"
  },
  "message": "Answer saved successfully"
}
```

**Validation**:
- Attempt must be IN_PROGRESS
- Attempt must not be expired
- Student must own the attempt
- Uses conditional write to prevent conflicts

**Errors**:
- 403: Not your attempt
- 409: Attempt already submitted
- 422: Time expired

---

### 7.4 Submit Exam

**Endpoint**: `POST /attempts/{attemptId}/submit`

**Description**: Submit the exam (final submission)

**Authentication**: Required (Student - owner)

**Response** (200):
```json
{
  "success": true,
  "data": {
    "attemptId": "attempt-789",
    "submittedAt": "2026-12-25T10:30:00Z",
    "status": "SUBMITTED",
    "answeredQuestions": 25,
    "totalQuestions": 25
  },
  "message": "Exam submitted successfully. Results will be available after grading."
}
```

**Server-Side Actions**:
1. Validate attempt is IN_PROGRESS
2. Validate student owns attempt
3. Use conditional write to prevent duplicate submission
4. Update status to SUBMITTED
5. Trigger auto-grading for objective questions
6. Calculate preliminary score
7. Create RESULT entity

**Validation**:
- Attempt must be IN_PROGRESS
- Student must own the attempt
- Uses conditional write: `ConditionExpression: status = IN_PROGRESS`

**Errors**:
- 403: Not your attempt
- 409: Already submitted

---

## 8. RESULTS ENDPOINTS

### 8.1 Get Results (List)

**Endpoint**: `GET /results`

**Description**: Get exam results (filtered by role)

**Authentication**: Required

**Query Parameters**:
- `studentId` (optional): Filter by student (admin/instructor)
- `examId` (optional): Filter by exam
- `courseId` (optional): Filter by course

**Response for Student** (200):
```json
{
  "success": true,
  "data": [
    {
      "resultId": "result-123",
      "examId": "exam-001",
      "examTitle": "Midterm Examination",
      "courseId": "course-001",
      "courseName": "Introduction to CS",
      "totalMarks": 100,
      "obtainedMarks": 87,
      "percentage": 87,
      "grade": "A",
      "result": "PASS",
      "submittedAt": "2026-12-25T10:30:00Z",
      "isReleased": true,
      "releasedAt": "2026-12-26T09:00:00Z"
    }
  ]
}
```

---

### 8.2 Get Result Details

**Endpoint**: `GET /results/{resultId}`

**Description**: Get detailed result with question-wise breakdown

**Authentication**: Required

**Response** (200):
```json
{
  "success": true,
  "data": {
    "resultId": "result-123",
    "attemptId": "attempt-789",
    "examId": "exam-001",
    "examTitle": "Midterm Examination",
    "studentId": "student-456",
    "studentName": "John Doe",
    "courseId": "course-001",
    "totalMarks": 100,
    "obtainedMarks": 87,
    "percentage": 87,
    "grade": "A",
    "result": "PASS",
    "autoGradedMarks": 72,
    "manualGradedMarks": 15,
    "submittedAt": "2026-12-25T10:30:00Z",
    "gradedAt": "2026-12-25T14:00:00Z",
    "isReleased": true,
    "releasedAt": "2026-12-26T09:00:00Z",
    "questionResults": [
      {
        "questionNumber": 1,
        "questionText": "What is the time complexity...",
        "questionType": "MULTIPLE_CHOICE",
        "maxMarks": 4,
        "marksAwarded": 4,
        "isCorrect": true,
        "studentAnswer": "b",
        "correctAnswer": "b",
        "explanation": "Binary search divides..."
      }
    ]
  }
}
```

**Note**: 
- Correct answers and explanations only shown after result is released
- Students see only their own results
- Instructors see results for their courses

---

### 8.3 Get Student Results

**Endpoint**: `GET /students/{studentId}/results`

**Description**: Get all results for a specific student

**Authentication**: Required (Student - self, or Administrator/Instructor)

**Response** (200):
```json
{
  "success": true,
  "data": {
    "studentId": "student-456",
    "studentName": "John Doe",
    "totalExamsTaken": 10,
    "averagePercentage": 82.5,
    "results": [
      {
        "resultId": "result-123",
        "examTitle": "Midterm Examination",
        "courseName": "Introduction to CS",
        "obtainedMarks": 87,
        "totalMarks": 100,
        "percentage": 87,
        "grade": "A",
        "result": "PASS",
        "submittedAt": "2026-12-25T10:30:00Z"
      }
    ]
  }
}
```

---

### 8.4 Release Results

**Endpoint**: `POST /results/{resultId}/release`

**Description**: Release exam results to students

**Authentication**: Required (Instructor - course owner)

**Request Body**:
```json
{
  "isReleased": true
}
```

**Response** (200):
```json
{
  "success": true,
  "message": "Results released successfully"
}
```

**Validation**:
- All manual grading must be complete
- Results must not already be released

---

## 9. STORAGE ENDPOINTS

### 9.1 Generate Upload URL

**Endpoint**: `POST /storage/upload-url`

**Description**: Get presigned URL for file upload to S3

**Authentication**: Required

**Request Body**:
```json
{
  "fileType": "image/jpeg",
  "fileName": "profile.jpg",
  "folder": "profiles"
}
```

**Response** (200):
```json
{
  "success": true,
  "data": {
    "uploadUrl": "https://s3.amazonaws.com/bucket/...",
    "s3Key": "profiles/user-123-1703174400.jpg",
    "expiresIn": 900,
    "fields": {
      "key": "profiles/user-123-1703174400.jpg",
      "bucket": "online-exam-system-dev",
      "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
      "X-Amz-Credential": "...",
      "X-Amz-Date": "...",
      "Policy": "...",
      "X-Amz-Signature": "..."
    }
  },
  "message": "Upload URL generated successfully"
}
```

**Validation**:
- File type must be allowed
- File size must be within limits
- User must have permission for folder

**Allowed File Types**:
- profiles/: image/jpeg, image/png (max 5MB)
- question-attachments/: image/jpeg, image/png (max 10MB)
- documents/: application/pdf, application/msword (max 25MB)

---

### 9.2 Generate Download URL

**Endpoint**: `POST /storage/download-url`

**Description**: Get presigned URL for file download from S3

**Authentication**: Required

**Request Body**:
```json
{
  "s3Key": "profiles/user-123.jpg"
}
```

**Response** (200):
```json
{
  "success": true,
  "data": {
    "downloadUrl": "https://s3.amazonaws.com/bucket/...",
    "expiresIn": 300
  },
  "message": "Download URL generated successfully"
}
```

**Validation**:
- File must exist
- User must have permission to access file
- Different permissions for different folders

---

## 10. ANALYTICS ENDPOINTS

### 10.1 Get System Analytics

**Endpoint**: `GET /reports/analytics`

**Description**: Get system-wide analytics

**Authentication**: Required (Administrator only)

**Response** (200):
```json
{
  "success": true,
  "data": {
    "totalStudents": 100,
    "totalInstructors": 10,
    "totalCourses": 15,
    "totalExams": 50,
    "activeExams": 3,
    "completedExams": 40,
    "totalAttempts": 1500,
    "averageScore": 76.5,
    "passRate": 82.3,
    "recentActivities": [
      {
        "type": "EXAM_SUBMITTED",
        "studentName": "John Doe",
        "examTitle": "Midterm Exam",
        "timestamp": "2026-12-21T10:30:00Z"
      }
    ]
  }
}
```

---

### 10.2 Get Exam Analytics

**Endpoint**: `GET /reports/exam/{examId}`

**Description**: Get analytics for a specific exam

**Authentication**: Required (Instructor - course owner)

**Response** (200):
```json
{
  "success": true,
  "data": {
    "examId": "exam-001",
    "examTitle": "Midterm Examination",
    "totalAttempts": 45,
    "averageScore": 75.5,
    "highestScore": 95,
    "lowestScore": 42,
    "passRate": 86.7,
    "questionStatistics": [
      {
        "questionNumber": 1,
        "questionText": "What is the time complexity...",
        "averageScore": 3.8,
        "maxScore": 4,
        "correctPercentage": 95
      }
    ],
    "scoreDistribution": {
      "A": 15,
      "B": 18,
      "C": 8,
      "D": 2,
      "F": 2
    }
  }
}
```

---

## 11. PAGINATION

All list endpoints support pagination using the following parameters:

**Request**:
```
GET /exams?limit=25&lastKey=eyJQSyI6IkVYQU0jMDAxIn0=
```

**Response**:
```json
{
  "success": true,
  "data": [ ... ],
  "pagination": {
    "lastEvaluatedKey": "eyJQSyI6IkVYQU0jMDI1In0=",
    "hasMore": true,
    "count": 25
  }
}
```

**Usage**:
1. First request: Don't include `lastKey`
2. If `hasMore` is true, make next request with `lastKey`
3. Continue until `hasMore` is false

---

## 12. RATE LIMITING

**Default Limits**:
- 1000 requests per minute per user
- Burst: 2000 requests

**Response (429)**:
```json
{
  "success": false,
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Too many requests. Please try again later.",
    "retryAfter": 60
  }
}
```

---

## 13. API TESTING

### 13.1 Postman Collection

A Postman collection will be provided with:
- All endpoint examples
- Environment variables
- Authentication setup
- Sample requests and responses

### 13.2 Testing Checklist

✅ Authentication flow  
✅ User CRUD operations  
✅ Course management  
✅ Exam creation and publishing  
✅ Question management  
✅ Exam taking flow (start, answer, submit)  
✅ Results retrieval  
✅ File upload and download  
✅ Error handling  
✅ Permission validation  
✅ Pagination  

---

## DOCUMENT APPROVAL

**Status**: Draft - Pending Review

**API Design Review Required**: Yes

**Prepared By**: Kiro AI Agent  
**Review Required**: Project Owner

---

**END OF API DESIGN DOCUMENT**
