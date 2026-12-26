import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { gradingService, SubmissionDetail, QuestionWithAnswer } from '../../services/grading.service';

export const GradeSubmission = () => {
  const { attemptId } = useParams<{ attemptId: string }>();
  const navigate = useNavigate();
  
  const [submission, setSubmission] = useState<SubmissionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [gradingStates, setGradingStates] = useState<Record<string, { marks: number; feedback: string }>>({});
  const [savingQuestions, setSavingQuestions] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (attemptId) {
      loadSubmission();
    }
  }, [attemptId]);

  const loadSubmission = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await gradingService.getSubmissionDetails(attemptId!);
      setSubmission(data);
      
      // Initialize grading states for manual grading questions
      const initialStates: Record<string, { marks: number; feedback: string }> = {};
      data.manualGradingQuestions.forEach(q => {
        initialStates[q.questionId] = {
          marks: q.marksAwarded || 0,
          feedback: q.feedback || ''
        };
      });
      setGradingStates(initialStates);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load submission');
    } finally {
      setLoading(false);
    }
  };

  const handleGradeChange = (questionId: string, marks: number) => {
    setGradingStates(prev => ({
      ...prev,
      [questionId]: { ...prev[questionId], marks }
    }));
  };

  const handleFeedbackChange = (questionId: string, feedback: string) => {
    setGradingStates(prev => ({
      ...prev,
      [questionId]: { ...prev[questionId], feedback }
    }));
  };

  const handleSaveGrade = async (question: QuestionWithAnswer) => {
    try {
      setSavingQuestions(prev => new Set(prev).add(question.questionId));
      
      const { marks, feedback } = gradingStates[question.questionId];
      const result = await gradingService.gradeAnswer(
        attemptId!,
        question.questionId,
        marks,
        feedback
      );

      // Show success message
      alert(`Grade saved successfully! ${result.allGraded ? 'All questions graded.' : ''}`);
      
      // Reload submission to get updated data
      await loadSubmission();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to save grade');
    } finally {
      setSavingQuestions(prev => {
        const next = new Set(prev);
        next.delete(question.questionId);
        return next;
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading submission...</p>
        </div>
      </div>
    );
  }

  if (error || !submission) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600">{error || 'Submission not found'}</p>
          <button
            onClick={() => navigate(-1)}
            className="mt-4 text-primary-600 hover:text-primary-700"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4 max-w-4xl">
        {/* Header */}
        <div className="mb-6">
          <button
            onClick={() => navigate(-1)}
            className="text-primary-600 hover:text-primary-700 mb-4 flex items-center"
          >
            ← Back to Submissions
          </button>
          
          <h1 className="text-3xl font-bold text-gray-900">Grade Submission</h1>
          
          <div className="mt-4 bg-white rounded-lg shadow p-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Student</p>
                <p className="font-semibold">{submission.student.name}</p>
                <p className="text-sm text-gray-500">{submission.student.email}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Submitted At</p>
                <p className="font-semibold">
                  {new Date(submission.submittedAt).toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Auto-Graded Questions */}
        {submission.autoGradedQuestions.length > 0 && (
          <div className="mb-8">
            <h2 className="text-xl font-bold text-gray-900 mb-4">
              Auto-Graded Questions ({submission.autoGradedQuestions.length})
            </h2>
            <div className="space-y-4">
              {submission.autoGradedQuestions.map((question, index) => (
                <div key={question.questionId} className="bg-white rounded-lg shadow p-6">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="font-semibold text-gray-900">
                      Question {index + 1} ({question.questionType})
                    </h3>
                    <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                      question.marksAwarded === question.marks
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {question.marksAwarded}/{question.marks} marks
                    </span>
                  </div>
                  
                  <p className="text-gray-700 mb-3">{question.questionText}</p>
                  
                  <div className="bg-gray-50 p-3 rounded">
                    <p className="text-sm text-gray-600 mb-1">Student Answer:</p>
                    <p className="font-medium">{question.answerText}</p>
                  </div>
                  
                  {question.correctAnswer && (
                    <div className="mt-3 bg-green-50 p-3 rounded">
                      <p className="text-sm text-gray-600 mb-1">Correct Answer:</p>
                      <p className="font-medium text-green-800">{question.correctAnswer}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Manual Grading Questions */}
        {submission.manualGradingQuestions.length > 0 && (
          <div className="mb-8">
            <h2 className="text-xl font-bold text-gray-900 mb-4">
              Questions Requiring Manual Grading ({submission.manualGradingQuestions.length})
            </h2>
            <div className="space-y-6">
              {submission.manualGradingQuestions.map((question, index) => (
                <div key={question.questionId} className="bg-white rounded-lg shadow p-6">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="font-semibold text-gray-900">
                      Question {submission.autoGradedQuestions.length + index + 1} ({question.questionType})
                    </h3>
                    <span className="text-sm text-gray-600">Max: {question.marks} marks</span>
                  </div>
                  
                  <p className="text-gray-700 mb-4">{question.questionText}</p>
                  
                  <div className="bg-gray-50 p-4 rounded mb-4">
                    <p className="text-sm text-gray-600 mb-2">Student Answer:</p>
                    <p className="whitespace-pre-wrap">{question.answerText}</p>
                  </div>
                  
                  {/* Grading Form */}
                  <div className="border-t pt-4 space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Marks Awarded (max {question.marks})
                      </label>
                      <input
                        type="number"
                        min="0"
                        max={question.marks}
                        step="0.5"
                        value={gradingStates[question.questionId]?.marks || 0}
                        onChange={(e) => handleGradeChange(question.questionId, parseFloat(e.target.value))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Feedback (optional)
                      </label>
                      <textarea
                        rows={3}
                        value={gradingStates[question.questionId]?.feedback || ''}
                        onChange={(e) => handleFeedbackChange(question.questionId, e.target.value)}
                        placeholder="Provide feedback for the student..."
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                    
                    <button
                      onClick={() => handleSaveGrade(question)}
                      disabled={savingQuestions.has(question.questionId)}
                      className="w-full bg-primary-600 text-white py-2 px-4 rounded-md hover:bg-primary-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
                    >
                      {savingQuestions.has(question.questionId) ? 'Saving...' : 'Save Grade'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
