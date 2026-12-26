/**
 * Create Question Lambda Function
 * Adds a question to an exam
 */

import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { successResponse, errorResponse } from '../../utils/response.js';
import { questionRepository } from '../../repositories/QuestionRepository.js';
import { examRepository } from '../../repositories/ExamRepository.js';
import { courseRepository } from '../../repositories/CourseRepository.js';
import { toQuestionOutputInstructor } from '../../models/Question.js';
import type { QuestionType, Difficulty, QuestionOption } from '../../models/Question.js';
import { logger } from '../../utils/logger.js';
import { v4 as uuidv4 } from 'uuid';

interface CreateQuestionRequest {
  examId: string;
  questionType: QuestionType;
  questionText: string;
  questionNumber: number;
  imageKey?: string;
  options?: QuestionOption[]; // For MCQ and TRUE_FALSE
  correctAnswers?: string[]; // For SHORT_ANSWER
  marks: number;
  negativeMarks?: number;
  explanation?: string;
  difficulty?: Difficulty;
  tags?: string[];
}

export async function handler(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  try {
    logger.info('Create question request', { event });

    // Get user from request context
    const userId = event.requestContext.authorizer?.claims?.sub;
    const userRole = event.requestContext.authorizer?.claims?.['custom:role'];

    if (!userId) {
      return errorResponse(401, 'UNAUTHORIZED', 'User not authenticated');
    }

    // Parse request body
    const body: CreateQuestionRequest = JSON.parse(event.body || '{}');

    // Validate required fields
    if (!body.examId || !body.questionType || !body.questionText || 
        body.questionNumber === undefined || !body.marks) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Missing required fields');
    }

    // Validate marks
    if (body.marks <= 0) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Marks must be greater than 0');
    }

    // Get exam
    const exam = await examRepository.getExamById(body.examId);
    if (!exam) {
      return errorResponse(404, 'EXAM_NOT_FOUND', 'Exam not found');
    }

    // Check if exam is published
    if (exam.isPublished) {
      return errorResponse(400, 'EXAM_PUBLISHED', 'Cannot add questions to published exam');
    }

    // Check permissions
    if (userRole === 'INSTRUCTOR') {
      const course = await courseRepository.getCourseById(exam.courseId);
      if (!course || course.instructorId !== userId) {
        return errorResponse(403, 'FORBIDDEN', 'You can only add questions to your own course exams');
      }
    } else if (userRole !== 'ADMINISTRATOR') {
      return errorResponse(403, 'FORBIDDEN', 'Only instructors and administrators can add questions');
    }

    // Validate question type specific fields
    if (body.questionType === 'MULTIPLE_CHOICE' || body.questionType === 'TRUE_FALSE') {
      if (!body.options || body.options.length === 0) {
        return errorResponse(400, 'VALIDATION_ERROR', 'Options are required for multiple choice and true/false questions');
      }

      // Validate at least one correct answer
      const hasCorrectAnswer = body.options.some(opt => opt.isCorrect);
      if (!hasCorrectAnswer) {
        return errorResponse(400, 'VALIDATION_ERROR', 'At least one option must be marked as correct');
      }

      // For TRUE_FALSE, ensure exactly 2 options
      if (body.questionType === 'TRUE_FALSE' && body.options.length !== 2) {
        return errorResponse(400, 'VALIDATION_ERROR', 'True/False questions must have exactly 2 options');
      }
    }

    if (body.questionType === 'SHORT_ANSWER') {
      if (!body.correctAnswers || body.correctAnswers.length === 0) {
        return errorResponse(400, 'VALIDATION_ERROR', 'Correct answers are required for short answer questions');
      }
    }

    // Generate question ID
    const questionId = uuidv4();

    // Create question based on type
    let question;
    
    if (body.questionType === 'MULTIPLE_CHOICE' || body.questionType === 'TRUE_FALSE') {
      question = await questionRepository.createMultipleChoiceQuestion({
        examId: body.examId,
        questionId,
        questionNumber: body.questionNumber,
        questionText: body.questionText.trim(),
        options: body.options!,
        marks: body.marks,
        negativeMarks: body.negativeMarks,
        explanation: body.explanation,
        difficulty: body.difficulty,
        tags: body.tags,
        imageKey: body.imageKey,
      });
    } else {
      question = await questionRepository.createShortAnswerQuestion({
        examId: body.examId,
        questionId,
        questionNumber: body.questionNumber,
        questionText: body.questionText.trim(),
        correctAnswers: body.correctAnswers || [],
        marks: body.marks,
        negativeMarks: body.negativeMarks,
        explanation: body.explanation,
        difficulty: body.difficulty,
        tags: body.tags,
        imageKey: body.imageKey,
      });
    }

    logger.info('Question created successfully', { examId: body.examId, questionId });

    return successResponse(201, toQuestionOutputInstructor(question), 'Question created successfully');
  } catch (error: any) {
    logger.error('Create question failed', error);

    if (error.name === 'ConditionalCheckFailedException') {
      return errorResponse(409, 'QUESTION_EXISTS', 'A question with this number already exists');
    }

    return errorResponse(500, 'INTERNAL_ERROR', 'Failed to create question');
  }
}
