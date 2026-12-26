/**
 * Start Attempt Lambda Function
 * Creates a new exam attempt for a student
 */

import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { successResponse, errorResponse } from '../../utils/response.js';
import { attemptRepository } from '../../repositories/AttemptRepository.js';
import { examRepository } from '../../repositories/ExamRepository.js';
import { enrollmentRepository } from '../../repositories/EnrollmentRepository.js';
import { questionRepository } from '../../repositories/QuestionRepository.js';
import { answerRepository } from '../../repositories/AnswerRepository.js';
import { createAnswer } from '../../models/Answer.js';
import { toAttemptOutput } from '../../models/Attempt.js';
import { logger } from '../../utils/logger.js';
import { v4 as uuidv4 } from 'uuid';

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    logger.info('Start attempt request', { pathParameters: event.pathParameters });

    // Get user from request context
    const userId = event.requestContext.authorizer?.claims?.sub;
    const userRole = event.requestContext.authorizer?.claims?.['custom:role'];
    const userName = event.requestContext.authorizer?.claims?.name || 'Unknown User';

    if (!userId) {
      return errorResponse(401, 'UNAUTHORIZED', 'User not authenticated');
    }

    // Only students can take exams
    if (userRole !== 'STUDENT') {
      return errorResponse(403, 'FORBIDDEN', 'Only students can take exams');
    }

    // Get exam ID from path parameters
    const examId = event.pathParameters?.examId;

    if (!examId) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Exam ID is required');
    }

    // Get exam
    const exam = await examRepository.getExamById(examId);

    if (!exam) {
      return errorResponse(404, 'EXAM_NOT_FOUND', 'Exam not found');
    }

    // Check if exam is published
    if (!exam.isPublished) {
      return errorResponse(400, 'EXAM_NOT_PUBLISHED', 'This exam is not published yet');
    }

    // Check if exam is active
    const now = new Date();
    const startTime = new Date(exam.startTime);
    const endTime = new Date(exam.endTime);

    if (now < startTime) {
      return errorResponse(400, 'EXAM_NOT_STARTED', 'This exam has not started yet');
    }

    if (now > endTime) {
      return errorResponse(400, 'EXAM_ENDED', 'This exam has already ended');
    }

    // Check enrollment
    const enrollment = await enrollmentRepository.getEnrollment(exam.courseId, userId);
    if (!enrollment || enrollment.enrollmentStatus !== 'ACTIVE') {
      return errorResponse(403, 'NOT_ENROLLED', 'You must be enrolled in this course to take this exam');
    }

    // Check if student already has an attempt
    const existingAttempt = await attemptRepository.getExistingAttempt(examId, userId);
    if (existingAttempt) {
      if (existingAttempt.status === 'IN_PROGRESS') {
        // Return existing in-progress attempt
        return successResponse(200, toAttemptOutput(existingAttempt), 'Resuming existing attempt');
      } else {
        return errorResponse(400, 'ALREADY_ATTEMPTED', 'You have already completed this exam');
      }
    }

    // Get questions for the exam
    const questions = await questionRepository.getActiveQuestionsByExam(examId);

    if (questions.length === 0) {
      return errorResponse(400, 'NO_QUESTIONS', 'This exam has no questions');
    }

    // Generate attempt ID
    const attemptId = uuidv4();

    // Create attempt
    const attempt = await attemptRepository.createAttempt({
      attemptId,
      examId,
      studentId: userId,
      studentName: userName,
      courseId: exam.courseId,
      durationMinutes: exam.durationMinutes,
      totalQuestions: questions.length,
      totalMarks: exam.totalMarks,
      ipAddress: event.requestContext.identity?.sourceIp || undefined,
      userAgent: event.requestContext.identity?.userAgent || undefined,
    });

    // Create answer placeholders for all questions
    const answers = questions.map(q => createAnswer({
      attemptId,
      questionId: q.questionId,
      questionNumber: q.questionNumber,
      answerType: q.questionType,
      maxMarks: q.marks,
    }));

    await answerRepository.bulkCreateAnswers(answers);

    // Increment exam attempt count
    await examRepository.incrementAttemptCount(examId);

    logger.info('Attempt started successfully', { attemptId, examId, studentId: userId });

    return successResponse(201, toAttemptOutput(attempt), 'Exam attempt started successfully');
  } catch (error: any) {
    logger.error('Start attempt failed', error);

    if (error.name === 'ConditionalCheckFailedException') {
      return errorResponse(409, 'ATTEMPT_EXISTS', 'An attempt is already in progress');
    }

    return errorResponse(500, 'INTERNAL_ERROR', 'Failed to start exam attempt');
  }
}
