import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { resultService, ResultDetail } from '../../services/result.service';

export const ResultDetailPage = () => {
  const { resultId } = useParams<{ resultId: string }>();
  const navigate = useNavigate();
  
  const [result, setResult] = useState<ResultDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (resultId) {
      loadResult();
    }
  }, [resultId]);

  const loadResult = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await resultService.getResultDetail(resultId!);
      setResult(data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load result');
    } finally {
      setLoading(false);
    }
  };

  const getGradeColor = (grade: string) => {
    switch (grade) {
      case 'A': return 'bg-green-100 text-green-800';
      case 'B': return 'bg-blue-100 text-blue-800';
      case 'C': return 'bg-yellow-100 text-yellow-800';
      case 'D': return 'bg-orange-100 text-orange-800';
      case 'F': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading result...</p>
        </div>
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600">{error || 'Result not found'}</p>
          <button
            onClick={() => navigate('/my-results')}
            className="mt-4 text-primary-600 hover:text-primary-700"
          >
            Back to Results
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
            onClick={() => navigate('/my-results')}
            className="text-primary-600 hover:text-primary-700 mb-4 flex items-center"
          >
            ← Back to Results
          </button>
          
          <h1 className="text-3xl font-bold text-gray-900">{result.examTitle}</h1>
        </div>

        {/* Score Summary */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Score Summary</h2>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div>
              <p className="text-sm text-gray-600">Total Score</p>
              <p className="text-2xl font-bold text-gray-900">
                {result.marksObtained}/{result.totalMarks}
              </p>
            </div>
            
            <div>
              <p className="text-sm text-gray-600">Percentage</p>
              <p className="text-2xl font-bold text-gray-900">
                {result.percentage.toFixed(2)}%
              </p>
            </div>
            
            <div>
              <p className="text-sm text-gray-600">Grade</p>
              <span className={`inline-block px-4 py-2 rounded-full text-xl font-bold ${getGradeColor(result.grade)}`}>
                {result.grade}
              </span>
            </div>
            
            <div>
              <p className="text-sm text-gray-600">Status</p>
              <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${
                result.status === 'GRADED'
                  ? 'bg-green-100 text-green-800'
                  : 'bg-yellow-100 text-yellow-800'
              }`}>
                {result.status === 'GRADED' ? 'Graded' : 'Pending'}
              </span>
            </div>
          </div>
        </div>

        {/* Performance Summary */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Performance Breakdown</h2>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-gray-50 rounded">
              <p className="text-2xl font-bold text-gray-900">{result.summary.totalQuestions}</p>
              <p className="text-sm text-gray-600">Total Questions</p>
            </div>
            
            <div className="text-center p-4 bg-green-50 rounded">
              <p className="text-2xl font-bold text-green-600">{result.summary.correctAnswers}</p>
              <p className="text-sm text-gray-600">Correct</p>
            </div>
            
            <div className="text-center p-4 bg-yellow-50 rounded">
              <p className="text-2xl font-bold text-yellow-600">{result.summary.partialCorrect}</p>
              <p className="text-sm text-gray-600">Partial</p>
            </div>
            
            <div className="text-center p-4 bg-red-50 rounded">
              <p className="text-2xl font-bold text-red-600">{result.summary.incorrect}</p>
              <p className="text-sm text-gray-600">Incorrect</p>
            </div>
          </div>
        </div>

        {/* Questions & Answers */}
        <div className="mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Questions & Answers</h2>
          
          <div className="space-y-6">
            {result.questions.map((question, index) => {
              const isCorrect = question.marksAwarded === question.marks;
              const isPartial = question.marksAwarded > 0 && question.marksAwarded < question.marks;
              
              return (
                <div key={question.questionId} className="bg-white rounded-lg shadow p-6">
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="font-semibold text-gray-900">
                      Question {index + 1} ({question.questionType})
                    </h3>
                    <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                      isCorrect ? 'bg-green-100 text-green-800' :
                      isPartial ? 'bg-yellow-100 text-yellow-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {question.marksAwarded}/{question.marks} marks
                    </span>
                  </div>
                  
                  <p className="text-gray-700 mb-4">{question.questionText}</p>
                  
                  <div className="bg-gray-50 p-4 rounded mb-3">
                    <p className="text-sm text-gray-600 mb-1">Your Answer:</p>
                    <p className="whitespace-pre-wrap">{question.answerText}</p>
                  </div>
                  
                  {question.correctAnswer && (
                    <div className="bg-green-50 p-4 rounded mb-3">
                      <p className="text-sm text-gray-600 mb-1">Correct Answer:</p>
                      <p className="font-medium text-green-800">{question.correctAnswer}</p>
                    </div>
                  )}
                  
                  {question.feedback && (
                    <div className="bg-blue-50 p-4 rounded">
                      <p className="text-sm text-gray-600 mb-1">Instructor Feedback:</p>
                      <p className="text-blue-900">{question.feedback}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
