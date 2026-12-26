import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { resultService, Result } from '../../services/result.service';

export const MyResults = () => {
  const navigate = useNavigate();
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadResults();
  }, []);

  const loadResults = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await resultService.getMyResults();
      setResults(data.results);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load results');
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
          <p className="mt-4 text-gray-600">Loading results...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4 max-w-6xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">My Results</h1>
          <p className="text-gray-600 mt-2">View your exam results and performance</p>
        </div>

        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}

        {results.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <p className="text-gray-600">No results found</p>
            <p className="text-sm text-gray-500 mt-2">
              Your exam results will appear here once grading is complete
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {results.map((result) => (
              <div
                key={result.resultId}
                className="bg-white rounded-lg shadow hover:shadow-md transition-shadow p-6"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold text-gray-900">
                      {result.examTitle}
                    </h3>
                    <p className="text-sm text-gray-600 mt-1">
                      {result.courseCode} - {result.courseTitle}
                    </p>
                    
                    <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <p className="text-sm text-gray-600">Score</p>
                        <p className="text-lg font-semibold">
                          {result.marksObtained}/{result.totalMarks}
                        </p>
                      </div>
                      
                      <div>
                        <p className="text-sm text-gray-600">Percentage</p>
                        <p className="text-lg font-semibold">
                          {result.percentage.toFixed(2)}%
                        </p>
                      </div>
                      
                      <div>
                        <p className="text-sm text-gray-600">Grade</p>
                        <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${getGradeColor(result.grade)}`}>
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
                    
                    <div className="mt-4 flex items-center text-sm text-gray-600">
                      <span>Submitted: {new Date(result.submittedAt).toLocaleDateString()}</span>
                      {result.gradedAt && (
                        <>
                          <span className="mx-2">•</span>
                          <span>Graded: {new Date(result.gradedAt).toLocaleDateString()}</span>
                        </>
                      )}
                    </div>
                  </div>
                  
                  <button
                    onClick={() => navigate(`/results/${result.resultId}`)}
                    className="ml-4 px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700"
                  >
                    View Details
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
