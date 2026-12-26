/**
 * Take Exam Page
 * Student interface for taking an exam
 */

import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { attemptService } from '../../services/attempt.service';
import { examService } from '../../services/exam.service';
import type { Exam, Question, Answer } from '../../types';

export function TakeExam() {
  const { examId } = useParams<{ examId: string }>();
  const navigate = useNavigate();

  const [exam, setExam] = useState<Exam | null>(null);
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState<number>(0); // in seconds
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [saving, setSaving] = useState(false);

  // Load exam and start attempt
  useEffect(() => {
    if (examId) {
      startExam();
    }
  }, [examId]);

  // Timer countdown
  useEffect(() => {
    if (timeRemaining <= 0 || !attemptId) return;

    const timer = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) {
          // Time expired - auto submit
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeRemaining, attemptId]);

  const startExam = async () => {
    if (!examId) return;

    try {
      setLoading(true);
      setError(null);

      // Get exam details
      const examData = await examService.getExam(examId);
      setExam(examData);

      // Start attempt
      const attempt = await attemptService.startAttempt(examId);
      setAttemptId(attempt.attemptId);

      // Load attempt details
      const attemptDetails = await attemptService.getAttempt(attempt.attemptId);
      setQuestions(attemptDetails.questions);
      setAnswers(attemptDetails.answers);

      // Set timer
      setTimeRemaining(examData.durationMinutes * 60);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to start exam');
    } finally {
      setLoading(false);
    }
  };

  const saveAnswer = useCallback(async (questionId: string, questionNumber: number, data: { selectedOption?: string; answerText?: string }) => {
    if (!attemptId || saving) return;

    try {
      setSaving(true);
      const savedAnswer = await attemptService.saveAnswer(attemptId, {
        questionId,
        questionNumber,
        ...data,
      });

      // Update local answers
      setAnswers(prev => ({
        ...prev,
        [questionId]: savedAnswer,
      }));
    } catch (err: any) {
      console.error('Failed to save answer:', err);
      // Don't show error to user for auto-save failures
    } finally {
      setSaving(false);
    }
  }, [attemptId, saving]);

  const handleAnswerChange = (questionId: string, questionNumber: number, type: 'mcq' | 'text', value: string) => {
    // Optimistic update
    const updatedAnswer: any = answers[questionId] || {};
    if (type === 'mcq') {
      updatedAnswer.selectedOption = value;
    } else {
      updatedAnswer.answerText = value;
    }
    setAnswers(prev => ({ ...prev, [questionId]: updatedAnswer }));

    // Debounce save
    const data = type === 'mcq' ? { selectedOption: value } : { answerText: value };
    saveAnswer(questionId, questionNumber, data);
  };

  const handleSubmit = async () => {
    if (!attemptId) return;

    if (!confirm('Are you sure you want to submit your exam? You cannot change your answers after submission.')) {
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      await attemptService.submitAttempt(attemptId);
      navigate('/exam-submitted', { state: { attemptId } });
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to submit exam');
      setSubmitting(false);
    }
  };

  const handleAutoSubmit = async () => {
    if (!attemptId || submitting) return;
    
    try {
      await attemptService.submitAttempt(attemptId);
      navigate('/exam-submitted', { state: { attemptId, autoSubmitted: true } });
    } catch (err) {
      console.error('Auto-submit failed:', err);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getTimeWarningColor = () => {
    if (timeRemaining <= 60) return 'text-red-600'; // 1 minute
    if (timeRemaining <= 300) return 'text-orange-600'; // 5 minutes
    if (timeRemaining <= 600) return 'text-yellow-600'; // 10 minutes
    return 'text-gray-700';
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-lg">Loading exam...</div>
      </div>
    );
  }

  if (error || !exam || !attemptId) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error || 'Failed to load exam'}
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];
  const currentAnswer = currentQuestion ? answers[currentQuestion.questionId] : null;
  const answeredCount = Object.values(answers).filter(a => a?.isAnswered).length;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header with Timer */}
      <div className="bg-white shadow-md sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-xl font-bold text-gray-900">{exam.title}</h1>
              <p className="text-sm text-gray-500">{exam.courseName}</p>
            </div>
            <div className="text-right">
              <div className={`text-3xl font-bold ${getTimeWarningColor()}`}>
                {formatTime(timeRemaining)}
              </div>
              <div className="text-sm text-gray-500">Time Remaining</div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Question Navigation Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow p-4 sticky top-24">
              <h3 className="font-semibold text-gray-900 mb-3">Questions</h3>
              <div className="text-sm text-gray-600 mb-3">
                Answered: {answeredCount}/{questions.length}
              </div>
              <div className="grid grid-cols-5 gap-2">
                {questions.map((q, index) => {
                  const ans = answers[q.questionId];
                  const isAnswered = ans?.isAnswered;
                  const isCurrent = index === currentQuestionIndex;

                  return (
                    <button
                      key={q.questionId}
                      onClick={() => setCurrentQuestionIndex(index)}
                      className={`
                        w-10 h-10 rounded flex items-center justify-center text-sm font-medium
                        ${isCurrent ? 'ring-2 ring-blue-500' : ''}
                        ${isAnswered ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}
                        hover:opacity-80 transition-opacity
                      `}
                    >
                      {index + 1}
                    </button>
                  );
                })}
              </div>
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="w-full mt-4 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:bg-gray-400 transition-colors font-medium"
              >
                {submitting ? 'Submitting...' : 'Submit Exam'}
              </button>
            </div>
          </div>

          {/* Question Display */}
          <div className="lg:col-span-3">
            {currentQuestion && (
              <div className="bg-white rounded-lg shadow p-6">
                <div className="mb-4">
                  <span className="text-sm text-gray-500">
                    Question {currentQuestionIndex + 1} of {questions.length}
                  </span>
                  <span className="ml-4 text-sm font-medium text-blue-600">
                    {currentQuestion.marks} marks
                  </span>
                </div>

                <div className="prose max-w-none mb-6">
                  <p className="text-lg text-gray-900 whitespace-pre-line">
                    {currentQuestion.questionText}
                  </p>
                </div>

                {/* Answer Input */}
                <div className="space-y-3">
                  {(currentQuestion.questionType === 'MULTIPLE_CHOICE' || currentQuestion.questionType === 'TRUE_FALSE') && currentQuestion.options && (
                    <div className="space-y-2">
                      {currentQuestion.options.map((option) => (
                        <label
                          key={option.optionId}
                          className={`
                            flex items-center p-4 border-2 rounded-lg cursor-pointer transition-colors
                            ${currentAnswer?.selectedOption === option.optionId
                              ? 'border-blue-500 bg-blue-50'
                              : 'border-gray-200 hover:border-gray-300'
                            }
                          `}
                        >
                          <input
                            type="radio"
                            name={`question-${currentQuestion.questionId}`}
                            value={option.optionId}
                            checked={currentAnswer?.selectedOption === option.optionId}
                            onChange={(e) => handleAnswerChange(
                              currentQuestion.questionId,
                              currentQuestion.questionNumber,
                              'mcq',
                              e.target.value
                            )}
                            className="mr-3"
                          />
                          <span className="flex-1">{option.text}</span>
                        </label>
                      ))}
                    </div>
                  )}

                  {(currentQuestion.questionType === 'SHORT_ANSWER' || currentQuestion.questionType === 'ESSAY') && (
                    <textarea
                      value={currentAnswer?.answerText || ''}
                      onChange={(e) => handleAnswerChange(
                        currentQuestion.questionId,
                        currentQuestion.questionNumber,
                        'text',
                        e.target.value
                      )}
                      placeholder="Type your answer here..."
                      rows={currentQuestion.questionType === 'ESSAY' ? 10 : 4}
                      className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
                    />
                  )}
                </div>

                {/* Auto-save indicator */}
                {saving && (
                  <div className="mt-3 text-sm text-gray-500">Saving...</div>
                )}

                {/* Navigation */}
                <div className="flex justify-between mt-6 pt-6 border-t">
                  <button
                    onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))}
                    disabled={currentQuestionIndex === 0}
                    className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => setCurrentQuestionIndex(prev => Math.min(questions.length - 1, prev + 1))}
                    disabled={currentQuestionIndex === questions.length - 1}
                    className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
