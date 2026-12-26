# REQUIREMENTS SPECIFICATION
## Online Examination System

**Document Version:** 1.0  
**Date:** December 21, 2026  
**Project Type:** Cloud-Based Web Application  
**Classification:** University Cloud Computing Project

---

## 1. EXECUTIVE SUMMARY

This document specifies the complete functional and non-functional requirements for a cloud-based Online Examination System. The system enables educational institutions to conduct electronic examinations securely and reliably, replacing traditional paper-based examination methods.

---

## 2. PROJECT OBJECTIVES

### 2.1 Primary Objectives

1. **Digital Examination Platform**: Create a secure electronic examination environment
2. **Cloud Computing Demonstration**: Showcase practical AWS cloud service integration
3. **Multi-Role Support**: Support administrators, instructors, and students
4. **Scalability**: Handle concurrent examinations and users
5. **Security**: Protect examination integrity and user data

### 2.2 Success Criteria

- All three user roles can perform their designated functions
- Examinations can be created, scheduled, taken, and graded
- System demonstrates genuine AWS cloud service integration
- Security requirements are met
- System is deployable to AWS
- Complete documentation is provided

---

## 3. SYSTEM ACTORS

### 3.1 Administrator

**Description**: System administrator with full platform management capabilities

**Primary Goals**:
- Manage the entire platform
- Oversee users, courses, and examinations
- Monitor system activities
- Generate reports and analytics

**Technical Context**: Has highest privilege level in the system

### 3.2 Instructor

**Description**: Course instructor managing examinations and grading

**Primary Goals**:
- Create and manage examinations for assigned courses
- Create questions with various types
- Monitor examination progress
- Evaluate submissions and release results

**Technical Context**: Has access only to assigned courses and their examinations

### 3.3 Student

**Description**: Examination participant

**Primary Goals**:
- Take scheduled examinations
- View examination results
- Track academic performance

**Technical Context**: Has access only to their own data and enrolled courses

---

## 4. FUNCTIONAL REQUIREMENTS

### FR-1: AUTHENTICATION AND AUTHORIZATION

#### FR-1.1: User Registration
- **Description**: New users can register with email and password
- **Priority**: CRITICAL
- **Actors**: All users
- **Requirements**:
  - Email validation
  - Password strength requirements
  - Role assignment during registration
  - Email verification via Cognito
  - Account activation workflow

#### FR-1.2: User Login
- **Description**: Registered users can authenticate
- **Priority**: CRITICAL
- **Actors**: All users
- **Requirements**:
  - Email and password authentication
  - JWT token generation
  - Role-based redirect after login
  - Session management
  - Invalid credential handling

#### FR-1.3: Password Recovery
- **Description**: Users can reset forgotten passwords
- **Priority**: HIGH
- **Actors**: All users
- **Requirements**:
  - Password reset request via email
  - Secure reset token generation
  - New password validation
  - Account security notifications

#### FR-1.4: Role-Based Access Control
- **Description**: System enforces permissions based on user roles
- **Priority**: CRITICAL
- **Actors**: System
- **Requirements**:
  - Backend role validation
  - Protected API endpoints
  - Protected frontend routes
  - Unauthorized access prevention
  - Role information in JWT claims

#### FR-1.5: User Logout
- **Description**: Users can terminate their session
- **Priority**: MEDIUM
- **Actors**: All users
- **Requirements**:
  - Token invalidation
  - Clear session data
  - Redirect to login page

---

### FR-2: ADMINISTRATOR FUNCTIONS

#### FR-2.1: Administrator Dashboard
- **Description**: Overview of system statistics and activities
- **Priority**: HIGH
- **Actors**: Administrator
- **Requirements**:
  - Total counts: students, instructors, courses, examinations
  - Active and completed examination statistics
  - Recent activity feed
  - Student participation metrics
  - Performance analytics visualization

#### FR-2.2: User Management
- **Description**: Create and manage system users
- **Priority**: CRITICAL
- **Actors**: Administrator
- **Requirements**:
  - Create new users (students, instructors)
  - View all users with filtering and search
  - Update user information
  - Activate/deactivate accounts
  - Assign roles
  - View user activity logs

#### FR-2.3: Course Management
- **Description**: Manage educational courses
- **Priority**: CRITICAL
- **Actors**: Administrator
- **Requirements**:
  - Create courses with name, code, description
  - Edit course information
  - Delete or archive courses
  - Assign instructors to courses
  - Manage student enrollments
  - View course details and statistics

#### FR-2.4: System-Wide Examination Management
- **Description**: Monitor and manage all examinations
- **Priority**: HIGH
- **Actors**: Administrator
- **Requirements**:
  - View all examinations across all courses
  - Monitor active examinations
  - View examination participation
  - Access examination results
  - Generate system-wide reports

#### FR-2.5: Analytics and Reporting
- **Description**: Generate insights and reports
- **Priority**: MEDIUM
- **Actors**: Administrator
- **Requirements**:
  - Student performance analytics
  - Examination completion rates
  - Pass/fail statistics across courses
  - Export reports (PDF, CSV)
  - Visualization charts and graphs

---

### FR-3: INSTRUCTOR FUNCTIONS

#### FR-3.1: Instructor Dashboard
- **Description**: Overview of assigned courses and examinations
- **Priority**: HIGH
- **Actors**: Instructor
- **Requirements**:
  - Assigned courses list
  - Active examinations
  - Upcoming examinations
  - Recent student activities
  - Quick access to common tasks

#### FR-3.2: Examination Creation
- **Description**: Create new examinations for courses
- **Priority**: CRITICAL
- **Actors**: Instructor
- **Requirements**:
  - Examination title and description
  - Course association
  - Start date and time
  - End date and time
  - Duration (minutes)
  - Total marks
  - Passing marks
  - Instructions for students
  - Published/unpublished status

#### FR-3.3: Examination Scheduling
- **Description**: Set examination timing and availability
- **Priority**: CRITICAL
- **Actors**: Instructor
- **Requirements**:
  - Configure start date/time
  - Configure end date/time
  - Set examination duration
  - Publish/unpublish examinations
  - Prevent scheduling conflicts

#### FR-3.4: Question Management
- **Description**: Create and manage examination questions
- **Priority**: CRITICAL
- **Actors**: Instructor
- **Requirements**:
  - Support multiple question types:
    - Multiple-choice (single correct answer)
    - True/False
    - Short answer
    - Essay
  - Set question text
  - Add answer options (for MCQ and T/F)
  - Mark correct answers
  - Set marks per question
  - Add question images (via S3)
  - Add explanations
  - Set question order
  - Enable question randomization
  - Edit existing questions
  - Delete questions

#### FR-3.5: Examination Monitoring
- **Description**: Monitor ongoing examinations
- **Priority**: HIGH
- **Actors**: Instructor
- **Requirements**:
  - View students currently taking examination
  - View examination progress
  - View submission status
  - Monitor examination timing

#### FR-3.6: Manual Grading
- **Description**: Evaluate essay and subjective questions
- **Priority**: HIGH
- **Actors**: Instructor
- **Requirements**:
  - View student essay answers
  - Assign marks manually
  - Add feedback comments
  - Save grading progress
  - Bulk grading interface

#### FR-3.7: Result Management
- **Description**: Review and release examination results
- **Priority**: HIGH
- **Actors**: Instructor
- **Requirements**:
  - View all submissions for an examination
  - Review automatically calculated scores
  - Adjust marks if needed (with justification)
  - Release results to students
  - Withdraw released results if needed

#### FR-3.8: Course Reports
- **Description**: Generate course-specific reports
- **Priority**: MEDIUM
- **Actors**: Instructor
- **Requirements**:
  - Course performance summary
  - Student performance rankings
  - Question-level statistics
  - Export functionality

---

### FR-4: STUDENT FUNCTIONS

#### FR-4.1: Student Dashboard
- **Description**: Overview of courses and examinations
- **Priority**: HIGH
- **Actors**: Student
- **Requirements**:
  - Enrolled courses
  - Available examinations
  - Upcoming examinations
  - Completed examinations
  - Recent results
  - Performance summary

#### FR-4.2: Profile Management
- **Description**: View and update personal information
- **Priority**: MEDIUM
- **Actors**: Student
- **Requirements**:
  - View profile information
  - Update profile picture (S3 upload)
  - Update contact information
  - Change password

#### FR-4.3: Course Enrollment
- **Description**: View enrolled courses
- **Priority**: MEDIUM
- **Actors**: Student
- **Requirements**:
  - View course list
  - View course details
  - View course examinations
  - View course results

#### FR-4.4: Examination Discovery
- **Description**: Find available and upcoming examinations
- **Priority**: HIGH
- **Actors**: Student
- **Requirements**:
  - View available examinations
  - Filter by course
  - Filter by status (upcoming, active, completed)
  - View examination details
  - View examination instructions
  - Check examination eligibility

#### FR-4.5: Taking Examinations
- **Description**: Complete online examinations
- **Priority**: CRITICAL
- **Actors**: Student
- **Requirements**:
  - Read examination instructions before starting
  - Start examination within allowed time window
  - View real-time countdown timer
  - View all questions
  - Navigate between questions (next, previous)
  - View question navigation grid
  - Answer multiple-choice questions
  - Answer true/false questions
  - Type short answers
  - Type essay answers
  - Automatic answer saving (every 30 seconds)
  - Manual save button
  - Mark questions for review
  - View answered/unanswered indicators
  - Submit examination before time expires
  - Automatic submission when time expires
  - Submission confirmation dialog
  - Prevent duplicate submissions

#### FR-4.6: Examination Resumption
- **Description**: Resume interrupted examinations
- **Priority**: HIGH
- **Actors**: Student
- **Requirements**:
  - Resume if browser closed accidentally
  - Restore previously saved answers
  - Continue from where left off
  - Maintain remaining time accuracy

#### FR-4.7: Results Viewing
- **Description**: View examination results
- **Priority**: HIGH
- **Actors**: Student
- **Requirements**:
  - View released results
  - View obtained marks
  - View total marks
  - View percentage
  - View grade
  - View pass/fail status
  - View correct answers (after instructor approval)
  - View instructor feedback

#### FR-4.8: Performance History
- **Description**: Track academic performance over time
- **Priority**: MEDIUM
- **Actors**: Student
- **Requirements**:
  - View examination history
  - View results by course
  - View performance trends
  - Compare with class average (if enabled)

---

### FR-5: EXAMINATION EXECUTION

#### FR-5.1: Time Management
- **Description**: Enforce examination timing rules
- **Priority**: CRITICAL
- **Actors**: System
- **Requirements**:
  - Server-side time validation
  - Prevent starting before scheduled time
  - Prevent starting after deadline
  - Enforce maximum duration
  - Display countdown timer
  - Auto-submit when time expires
  - Handle timezone differences

#### FR-5.2: Answer Persistence
- **Description**: Save student answers reliably
- **Priority**: CRITICAL
- **Actors**: System
- **Requirements**:
  - Auto-save every 30 seconds
  - Save on answer change
  - Save on navigation
  - Prevent data loss
  - Handle network interruptions
  - Use DynamoDB conditional writes

#### FR-5.3: Examination Security
- **Description**: Maintain examination integrity
- **Priority**: CRITICAL
- **Actors**: System
- **Requirements**:
  - Backend validation of all submissions
  - Prevent unauthorized access
  - Prevent duplicate submissions
  - Prevent answer tampering
  - Prevent time manipulation
  - Never expose correct answers to frontend
  - Log all examination activities

#### FR-5.4: Submission Validation
- **Description**: Validate examination submissions
- **Priority**: CRITICAL
- **Actors**: System
- **Requirements**:
  - Verify student identity
  - Verify examination eligibility
  - Verify timing constraints
  - Verify attempt validity
  - Prevent duplicate submissions via conditional writes
  - Generate submission receipt

---

### FR-6: GRADING AND EVALUATION

#### FR-6.1: Automatic Grading
- **Description**: Grade objective questions automatically
- **Priority**: CRITICAL
- **Actors**: System
- **Requirements**:
  - Grade multiple-choice questions
  - Grade true/false questions
  - Grade short answers (exact match or fuzzy match)
  - Calculate total marks for auto-graded questions
  - Execute immediately after submission

#### FR-6.2: Manual Grading
- **Description**: Instructor grades subjective questions
- **Priority**: HIGH
- **Actors**: Instructor
- **Requirements**:
  - Display essay answers to instructor
  - Provide marking interface
  - Set marks for each essay question
  - Add feedback comments
  - Save partial grading
  - Recalculate total after manual grading

#### FR-6.3: Grade Calculation
- **Description**: Calculate final examination grades
- **Priority**: CRITICAL
- **Actors**: System
- **Requirements**:
  - Sum all question marks
  - Calculate percentage
  - Assign letter grade based on scale
  - Determine pass/fail status
  - Store result in DynamoDB
  - Update student statistics

---

### FR-7: FILE STORAGE

#### FR-7.1: Profile Image Upload
- **Description**: Upload and store profile pictures
- **Priority**: LOW
- **Actors**: Students, Instructors
- **Requirements**:
  - Request presigned upload URL
  - Upload to S3
  - Validate file type (jpg, png)
  - Validate file size (< 5MB)
  - Generate thumbnail
  - Store S3 key in user profile

#### FR-7.2: Question Image Upload
- **Description**: Upload images for questions
- **Priority**: MEDIUM
- **Actors**: Instructors
- **Requirements**:
  - Request presigned upload URL
  - Upload to S3
  - Validate file type
  - Validate file size (< 10MB)
  - Associate with question
  - Generate presigned download URL for display

#### FR-7.3: Document Storage
- **Description**: Store course materials and documents
- **Priority**: MEDIUM
- **Actors**: Instructors
- **Requirements**:
  - Upload course documents
  - Support PDF, DOCX formats
  - Validate file size (< 25MB)
  - Generate download links
  - Track downloads

#### FR-7.4: Report Generation
- **Description**: Generate and store reports
- **Priority**: MEDIUM
- **Actors**: Administrators, Instructors
- **Requirements**:
  - Generate PDF reports
  - Generate CSV exports
  - Store in S3
  - Generate temporary download links
  - Set expiration on generated reports

---

### FR-8: NOTIFICATIONS

#### FR-8.1: Examination Notifications
- **Description**: Notify students about examinations
- **Priority**: MEDIUM
- **Actors**: System
- **Requirements**:
  - Notify when examination is published
  - Remind before examination start
  - Notify when results are released

#### FR-8.2: System Notifications
- **Description**: In-app notification center
- **Priority**: LOW
- **Actors**: All users
- **Requirements**:
  - Display unread notifications
  - Mark as read
  - Notification history
  - Clear all notifications

---

## 5. NON-FUNCTIONAL REQUIREMENTS

### NFR-1: PERFORMANCE

#### NFR-1.1: Response Time
- API responses < 500ms for 95% of requests
- Page load time < 2 seconds
- Examination start < 1 second
- Answer save < 300ms

#### NFR-1.2: Throughput
- Support 100 concurrent examination takers
- Support 1000 API requests per minute
- Handle 50 concurrent question submissions

#### NFR-1.3: Scalability
- Auto-scale Lambda functions based on demand
- DynamoDB on-demand pricing for automatic scaling
- Handle peak examination periods

---

### NFR-2: SECURITY

#### NFR-2.1: Authentication Security
- JWT tokens with expiration
- Secure password hashing (Cognito managed)
- Multi-factor authentication support (optional)
- Session timeout after 2 hours of inactivity

#### NFR-2.2: Authorization Security
- Role-based access control at API level
- Backend validation of all permissions
- No trust in frontend role information
- Principle of least privilege

#### NFR-2.3: Data Security
- Encryption in transit (HTTPS)
- Encryption at rest (S3, DynamoDB)
- Private S3 buckets
- Presigned URLs with expiration
- No sensitive data in logs
- No hardcoded credentials

#### NFR-2.4: Examination Security
- Correct answers never sent to frontend
- Server-side time validation
- Backend grading only
- Prevent answer tampering
- Audit trail for all examination activities

---

### NFR-3: RELIABILITY

#### NFR-3.1: Availability
- 99.5% uptime during examination periods
- Graceful degradation on service failures
- Error handling and recovery

#### NFR-3.2: Data Integrity
- No answer loss during examination
- Atomic submission operations
- Conditional writes for critical state changes
- Transaction support where needed

#### NFR-3.3: Fault Tolerance
- Retry logic for transient failures
- Handle network disconnections
- Resume examination capability
- DynamoDB automatic backups

---

### NFR-4: USABILITY

#### NFR-4.1: User Interface
- Intuitive navigation
- Responsive design (desktop, tablet, mobile)
- Consistent design language
- Clear error messages
- Helpful validation feedback

#### NFR-4.2: Accessibility
- WCAG 2.1 Level AA compliance target
- Keyboard navigation support
- Screen reader compatibility
- Sufficient color contrast
- Alternative text for images

#### NFR-4.3: User Experience
- Minimal clicks to complete tasks
- Progress indicators for long operations
- Confirmation for destructive actions
- Auto-save for forms
- Real-time feedback during examination

---

### NFR-5: MAINTAINABILITY

#### NFR-5.1: Code Quality
- TypeScript strict mode
- Consistent code style (ESLint, Prettier)
- Modular architecture
- Separation of concerns
- SOLID principles

#### NFR-5.2: Documentation
- Inline code comments
- API documentation
- Architecture documentation
- Database schema documentation
- Deployment guide
- User guide

#### NFR-5.3: Testing
- Unit tests for critical functions
- Integration tests for API endpoints
- Security tests for authentication
- End-to-end tests for examination flow

---

### NFR-6: PORTABILITY

#### NFR-6.1: Cloud Platform
- AWS-specific implementation
- Infrastructure as Code (AWS SAM)
- Environment-based configuration
- No vendor lock-in where possible

#### NFR-6.2: Browser Compatibility
- Chrome (latest 2 versions)
- Firefox (latest 2 versions)
- Safari (latest 2 versions)
- Edge (latest 2 versions)

---

### NFR-7: COST EFFICIENCY

#### NFR-7.1: AWS Cost Optimization
- Serverless architecture (no always-on servers)
- DynamoDB on-demand pricing
- S3 lifecycle policies
- CloudWatch log retention limits
- Free tier utilization where possible
- No NAT Gateways unless required

#### NFR-7.2: Resource Optimization
- Minimal Lambda memory allocation
- Short Lambda timeout values
- Efficient DynamoDB queries (no Scans)
- Pagination for large datasets

---

### NFR-8: COMPLIANCE

#### NFR-8.1: Data Privacy
- No unnecessary personal data collection
- Secure handling of student information
- Clear data retention policies

#### NFR-8.2: Academic Integrity
- Examination integrity enforcement
- Audit trails for all examination activities
- Tamper detection
- Cheating prevention measures

---

## 6. SYSTEM CONSTRAINTS

### 6.1 Technical Constraints

- **Frontend**: Must use React + TypeScript + Vite + Tailwind CSS
- **Backend**: Must use Node.js + TypeScript + AWS Lambda
- **Database**: Must use Amazon DynamoDB
- **Storage**: Must use Amazon S3
- **Authentication**: Must use Amazon Cognito
- **API**: Must use Amazon API Gateway

### 6.2 Development Constraints

- University project timeline
- Limited AWS budget
- Free tier preference
- No deployment without approval
- Phased implementation approach

### 6.3 Operational Constraints

- No 24/7 operational support
- Limited monitoring setup
- Development environment only initially
- Manual deployment process

---

## 7. ASSUMPTIONS

1. Users have stable internet connectivity during examinations
2. Users have modern web browsers
3. Instructors will manually grade essay questions within reasonable time
4. Student enrollment is managed by administrators
5. One active examination attempt per student per examination
6. Examination questions are finalized before publishing
7. AWS account has necessary service quotas
8. Users understand basic web application navigation

---

## 8. DEPENDENCIES

### 8.1 External Dependencies

- AWS Account with appropriate permissions
- AWS Free Tier or budget allocation
- npm/Node.js development environment
- AWS SAM CLI for deployment
- Modern web browser for users

### 8.2 Internal Dependencies

- Cognito must be configured before authentication testing
- DynamoDB tables must exist before Lambda testing
- S3 bucket must exist before file uploads
- API Gateway must be deployed before frontend integration

---

## 9. ACCEPTANCE CRITERIA

### 9.1 Functional Acceptance

✅ All three user roles can log in and access their respective dashboards  
✅ Administrators can create users, courses, and manage the system  
✅ Instructors can create examinations with multiple question types  
✅ Students can take examinations with working timer and auto-save  
✅ Automatic grading works for objective questions  
✅ Manual grading interface works for essay questions  
✅ Results are calculated correctly and displayed to students  
✅ File uploads work with S3 presigned URLs  
✅ All major features are implemented and functional

### 9.2 Technical Acceptance

✅ DynamoDB is used for all application data  
✅ S3 is used for all file storage with presigned URLs  
✅ Lambda functions implement all backend logic  
✅ API Gateway provides REST API  
✅ Cognito handles authentication  
✅ No hardcoded AWS credentials  
✅ Infrastructure as Code (SAM template) provided  
✅ Application is deployable to AWS

### 9.3 Quality Acceptance

✅ Security requirements are met  
✅ No critical bugs  
✅ Code follows coding standards  
✅ Documentation is complete  
✅ Basic tests pass  
✅ Performance meets requirements

---

## 10. OUT OF SCOPE

The following items are explicitly **NOT** in scope for this project:

❌ Real-time video proctoring  
❌ AI-based cheating detection  
❌ Plagiarism detection  
❌ Mobile native applications  
❌ Offline examination capability  
❌ Integration with external LMS platforms  
❌ Payment processing  
❌ Multi-language support  
❌ Advanced analytics with ML  
❌ Question bank sharing across institutions  
❌ Peer review features  
❌ Discussion forums  
❌ Live chat support  
❌ SCORM compliance

---

## DOCUMENT APPROVAL

**Status**: Draft - Pending Review

**Prepared By**: Kiro AI Agent  
**Review Required**: Project Owner

---

**END OF REQUIREMENTS SPECIFICATION**
