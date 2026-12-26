/**
 * Frontend Type Definitions
 * Shared types for the React application
 */

export type UserRole = 'ADMINISTRATOR' | 'INSTRUCTOR' | 'STUDENT';

export type ExamStatus = 'DRAFT' | 'SCHEDULED' | 'ACTIVE' | 'COMPLETED' | 'ARCHIVED';

export type QuestionType = 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'SHORT_ANSWER' | 'ESSAY';

export type AttemptStatus = 'IN_PROGRESS' | 'SUBMITTED' | 'AUTO_SUBMITTED' | 'GRADED';

export type Grade = 'A' | 'B' | 'C' | 'D' | 'F';

export type Result = 'PASS' | 'FAIL';

export interface User {
  userId: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  profileImageUrl?: string;
  isActive: boolean;
  emailVerified: boolean;
  createdAt: string;
}

export interface Course {
  courseId: string;
  courseCode: string;
  courseName: string;
  description: string;
  instructorId: string;
  instructorName: string;
  enrolledStudents: number;
  totalExams: number;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface Enrollment {
  courseId: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  enrollmentStatus: 'ACTIVE' | 'DROPPED' | 'COMPLETED';
  enrolledAt: string;
}

export interface CreateCourseData {
  courseCode: string;
  courseName: string;
  description: string;
  instructorId?: string; // Optional - admin only
}

export interface UpdateCourseData {
  courseName?: string;
  description?: string;
  instructorId?: string; // Admin only
  isActive?: boolean;
}

export interface Exam {
  examId: string;
  courseId: string;
  courseName: string;
  title: string;
  description: string;
  instructions?: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  totalMarks: number;
  passingMarks: number;
  totalQuestions: number;
  isPublished: boolean;
  status: ExamStatus;
  attemptCount?: number;
  averageScore?: number;
  createdAt: string;
  createdBy: string;
  createdByName?: string;
}

export interface QuestionOption {
  optionId: string;
  text: string;
  isCorrect?: boolean; // Only for instructors
}

export interface Question {
  questionId: string;
  examId: string;
  questionNumber: number;
  questionType: QuestionType;
  questionText: string;
  imageUrl?: string;
  options?: QuestionOption[];
  correctAnswers?: string[]; // Only for instructors
  marks: number;
  explanation?: string; // Only after submission
  difficulty?: 'EASY' | 'MEDIUM' | 'HARD';
}

export interface Answer {
  questionId: string;
  questionNumber: number;
  answerType: QuestionType;
  selectedOption?: string; // For MCQ and TRUE_FALSE
  answerText?: string; // For SHORT_ANSWER and ESSAY
  isAnswered: boolean;
  isMarkedForReview: boolean;
  isCorrect?: boolean; // Only after grading
  marksAwarded?: number; // Only after grading
  maxMarks: number;
  feedback?: string; // Instructor feedback
  lastUpdatedAt: string;
}

export interface ExamAttempt {
  attemptId: string;
  examId: string;
  examTitle: string;
  studentId: string;
  studentName: string;
  startedAt: string;
  submittedAt?: string;
  durationMinutes: number;
  endTime: string;
  status: AttemptStatus;
  totalQuestions: number;
  answeredQuestions: number;
  markedForReview: number;
  totalObtainedMarks?: number;
  totalMarks: number;
  percentage?: number;
  grade?: Grade;
  result?: Result;
}

export interface ExamAttemptWithQuestions extends ExamAttempt {
  questions: Question[];
  answers: Record<string, Answer>;
}

export interface ExamResult {
  resultId: string;
  examId: string;
  examTitle: string;
  studentId: string;
  studentName: string;
  attemptId: string;
  courseId: string;
  courseName: string;
  totalMarks: number;
  obtainedMarks: number;
  percentage: number;
  grade: Grade;
  result: Result;
  autoGradedMarks: number;
  manualGradedMarks: number;
  rank?: number;
  classAverage?: number;
  highestScore?: number;
  lowestScore?: number;
  isReleased: boolean;
  submittedAt: string;
  gradedAt?: string;
  releasedAt?: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  pagination?: {
    lastEvaluatedKey?: string;
    hasMore: boolean;
    count: number;
  };
}
