import React, { useState, useEffect } from 'react';
import { useLocation, Link, useSearchParams } from 'react-router-dom';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Award, Clock, AlertTriangle, CheckCircle, X, Eye, Home, Loader2, AlertCircle, RotateCcw } from 'lucide-react';
import apiService from '../services/api';

const TestResults = () => {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAnswers, setShowAnswers] = useState(false);

  // Results data
  const [session, setSession] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [violations, setViolations] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    correct: 0,
    incorrect: 0,
    unanswered: 0,
    score: 0,
    violationCount: 0
  });

  useEffect(() => {
    fetchResults();
  }, []);

  const fetchResults = async () => {
    try {
      setLoading(true);
      setError(null);

      // Get sessionId from navigation state or URL params
      const sessionId = location.state?.sessionId || searchParams.get('sessionId');

      // Check for terminated test first
      if (location.state?.terminated) {
        setSession({ status: 'terminated' });
        setSummary({
          total: 0, correct: 0, incorrect: 0, unanswered: 0, score: 0, violationCount: 0
        });
        setLoading(false);
        return;
      }

      if (!sessionId) {
        setError('No test session found. Please take a test first.');
        setLoading(false);
        return;
      }

      // Fetch detailed results from API
      const response = await apiService.getTestResults(sessionId);

      if (response.success) {
        setSession(response.data.session);
        setAnswers(response.data.answers || []);
        setViolations(response.data.violations || []);
        setSummary(response.data.summary);
      } else {
        setError('Failed to load results');
      }
    } catch (err) {
      console.error('Error fetching results:', err);
      // If API fails, try to use data from navigation state
      if (location.state?.results) {
        const { results } = location.state;
        setSummary({
          total: results.totalQuestions,
          correct: results.correctCount,
          incorrect: results.incorrectCount,
          unanswered: results.unansweredCount,
          score: results.totalScore,
          violationCount: 0
        });
        setSession({
          id: results.sessionId,
          total_score: results.totalScore,
          status: 'completed'
        });
      } else {
        setError(err.message || 'Failed to load results');
      }
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (percentage) => {
    if (percentage >= 70) return 'text-green-600';
    if (percentage >= 40) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreBgColor = (percentage) => {
    if (percentage >= 70) return 'bg-green-100';
    if (percentage >= 40) return 'bg-yellow-100';
    return 'bg-red-100';
  };

  const getScoreMessage = (percentage) => {
    if (percentage >= 80) return 'Excellent Work! 🎉';
    if (percentage >= 60) return 'Good Job! 👍';
    if (percentage >= 40) return 'Good Effort! 💪';
    return 'Keep Practicing! 📚';
  };

  const COLORS = ['#10b981', '#ef4444', '#6b7280'];

  const pieData = [
    { name: 'Correct', value: summary.correct },
    { name: 'Incorrect', value: summary.incorrect },
    { name: 'Unanswered', value: summary.unanswered }
  ].filter(d => d.value > 0);

  const percentage = summary.total > 0 ? ((summary.correct / summary.total) * 100) : 0;

  // Get option letter from index
  const getOptionLetter = (index) => ['A', 'B', 'C', 'D'][index];

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 text-primary animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading your results...</p>
        </div>
      </div>
    );
  }

  // Terminated test view
  if (session?.status === 'terminated') {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-2xl mx-auto px-4">
          <div className="bg-white rounded-xl shadow-lg p-8 text-center">
            <div className="bg-red-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
              <X className="h-10 w-10 text-red-600" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Test Terminated</h1>
            <p className="text-gray-600 mb-6">
              {location.state?.reason || 'Your test was terminated due to multiple violations.'}
            </p>
            <div className="bg-red-50 rounded-lg p-4 mb-6">
              <p className="text-red-700 text-sm">
                Multiple proctoring violations were detected during your test session.
                Please ensure you follow all test guidelines in your next attempt.
              </p>
            </div>
            <Link
              to="/student/dashboard"
              className="inline-flex items-center space-x-2 bg-primary text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Home className="h-5 w-5" />
              <span>Back to Dashboard</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (error && !session) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-2xl mx-auto px-4">
          <div className="bg-white rounded-xl shadow-lg p-8 text-center">
            <div className="bg-red-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
              <AlertCircle className="h-10 w-10 text-red-600" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Error Loading Results</h1>
            <p className="text-gray-600 mb-6">{error}</p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={fetchResults}
                className="inline-flex items-center justify-center space-x-2 bg-primary text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
              >
                <RotateCcw className="h-5 w-5" />
                <span>Try Again</span>
              </button>
              <Link
                to="/student/dashboard"
                className="inline-flex items-center justify-center space-x-2 border border-gray-300 text-gray-700 px-6 py-3 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <Home className="h-5 w-5" />
                <span>Back to Dashboard</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        {/* Score Card */}
        <div className="bg-white rounded-xl shadow-lg p-8 mb-8">
          <div className="text-center">
            <div className={`w-32 h-32 rounded-full ${getScoreBgColor(percentage)} flex items-center justify-center mx-auto mb-6`}>
              <div>
                <div className={`text-4xl font-bold ${getScoreColor(percentage)}`}>
                  {percentage.toFixed(1)}%
                </div>
                <div className="text-sm text-gray-500">Score</div>
              </div>
            </div>

            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              {getScoreMessage(percentage)}
            </h1>
            <p className="text-gray-600 mb-6">
              You scored <span className="font-semibold">{summary.correct}</span> out of <span className="font-semibold">{summary.total}</span> questions
            </p>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-green-50 rounded-lg p-4">
                <div className="flex items-center justify-center mb-2">
                  <CheckCircle className="h-6 w-6 text-green-600" />
                </div>
                <div className="text-2xl font-bold text-green-600">{summary.correct}</div>
                <div className="text-sm text-gray-500">Correct</div>
              </div>
              <div className="bg-red-50 rounded-lg p-4">
                <div className="flex items-center justify-center mb-2">
                  <X className="h-6 w-6 text-red-600" />
                </div>
                <div className="text-2xl font-bold text-red-600">{summary.incorrect}</div>
                <div className="text-sm text-gray-500">Incorrect</div>
              </div>
              <div className="bg-gray-100 rounded-lg p-4">
                <div className="flex items-center justify-center mb-2">
                  <Clock className="h-6 w-6 text-gray-600" />
                </div>
                <div className="text-2xl font-bold text-gray-600">{summary.unanswered}</div>
                <div className="text-sm text-gray-500">Unanswered</div>
              </div>
              <div className="bg-orange-50 rounded-lg p-4">
                <div className="flex items-center justify-center mb-2">
                  <AlertTriangle className="h-6 w-6 text-orange-600" />
                </div>
                <div className="text-2xl font-bold text-orange-600">{summary.violationCount || 0}</div>
                <div className="text-sm text-gray-500">Violations</div>
              </div>
            </div>
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
          {/* Pie Chart */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <h3 className="text-lg font-semibold mb-4">Answer Distribution</h3>
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={2}
                    dataKey="value"
                    label={({ name, value }) => `${name}: ${value}`}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-64 flex items-center justify-center text-gray-500">
                No data available
              </div>
            )}
            <div className="flex justify-center space-x-6 mt-4">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <span className="text-sm text-gray-600">Correct ({summary.correct})</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                <span className="text-sm text-gray-600">Incorrect ({summary.incorrect})</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-gray-500 rounded-full"></div>
                <span className="text-sm text-gray-600">Unanswered ({summary.unanswered})</span>
              </div>
            </div>
          </div>

          {/* Performance Summary */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <h3 className="text-lg font-semibold mb-4">Performance Summary</h3>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-600">Accuracy</span>
                  <span className="font-medium">{percentage.toFixed(1)}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div
                    className={`h-3 rounded-full transition-all duration-500 ${percentage >= 70 ? 'bg-green-500' : percentage >= 40 ? 'bg-yellow-500' : 'bg-red-500'
                      }`}
                    style={{ width: `${Math.min(percentage, 100)}%` }}
                  ></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-600">Attempt Rate</span>
                  <span className="font-medium">
                    {summary.total > 0 ? (((summary.correct + summary.incorrect) / summary.total) * 100).toFixed(1) : 0}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div
                    className="bg-blue-500 h-3 rounded-full transition-all duration-500"
                    style={{ width: `${summary.total > 0 ? ((summary.correct + summary.incorrect) / summary.total) * 100 : 0}%` }}
                  ></div>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-200">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">Total Score:</span>
                    <span className="ml-2 font-semibold">{parseFloat(summary.score || 0).toFixed(2)}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Questions:</span>
                    <span className="ml-2 font-semibold">{summary.total}</span>
                  </div>
                </div>
              </div>

              {session?.negative_marking && summary.incorrect > 0 && (
                <div className="bg-yellow-50 rounded-lg p-3 mt-4">
                  <p className="text-sm text-yellow-700">
                    <strong>Note:</strong> Negative marking was enabled.
                    You lost {(summary.incorrect * 0.25).toFixed(2)} marks due to {summary.incorrect} wrong answer(s).
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Violations */}
        {violations && violations.length > 0 && (
          <div className="bg-white rounded-xl shadow-md p-6 mb-8">
            <h3 className="text-lg font-semibold mb-4 flex items-center space-x-2">
              <AlertTriangle className="h-5 w-5 text-orange-500" />
              <span>Proctoring Violations ({violations.length})</span>
            </h3>
            <div className="space-y-3">
              {violations.map((violation, index) => (
                <div key={index} className="flex items-center justify-between bg-orange-50 rounded-lg p-3">
                  <div className="flex items-center space-x-3">
                    <AlertTriangle className="h-4 w-4 text-orange-500" />
                    <span className="text-gray-700">{violation.details || violation.violation_type}</span>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full ${violation.severity === 'high' ? 'bg-red-100 text-red-700' :
                      violation.severity === 'medium' ? 'bg-orange-100 text-orange-700' :
                        'bg-yellow-100 text-yellow-700'
                    }`}>
                    {violation.severity}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Answer Review */}
        {answers.length > 0 && (
          <div className="bg-white rounded-xl shadow-md overflow-hidden mb-8">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-lg font-semibold flex items-center space-x-2">
                <Eye className="h-5 w-5 text-primary" />
                <span>Answer Review ({answers.length} questions)</span>
              </h3>
              <button
                onClick={() => setShowAnswers(!showAnswers)}
                className="text-primary hover:text-blue-700 font-medium flex items-center space-x-1"
              >
                <Eye className="h-4 w-4" />
                <span>{showAnswers ? 'Hide Answers' : 'Show Answers'}</span>
              </button>
            </div>

            {showAnswers && (
              <div className="divide-y divide-gray-200">
                {answers.map((answer, index) => (
                  <div key={index} className="p-6">
                    <div className="flex items-start space-x-4">
                      {/* Question Number with Status */}
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${answer.isCorrect ? 'bg-green-100' :
                          answer.selectedAnswer ? 'bg-red-100' :
                            'bg-gray-100'
                        }`}>
                        {answer.isCorrect ? (
                          <CheckCircle className="h-5 w-5 text-green-600" />
                        ) : answer.selectedAnswer ? (
                          <X className="h-5 w-5 text-red-600" />
                        ) : (
                          <span className="text-gray-600 font-medium">{index + 1}</span>
                        )}
                      </div>

                      <div className="flex-1">
                        {/* Question Text */}
                        <p className="text-gray-900 font-medium mb-3">
                          Q{index + 1}. {answer.question}
                        </p>

                        {/* Options Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {answer.options && answer.options.map((option, optIndex) => {
                            const optionLetter = getOptionLetter(optIndex);
                            const isCorrectOption = answer.correctAnswer === optionLetter;
                            const isSelectedOption = answer.selectedAnswer === optionLetter;

                            let optionClass = 'border-gray-200 bg-white';
                            if (isCorrectOption) {
                              optionClass = 'border-green-500 bg-green-50';
                            } else if (isSelectedOption && !isCorrectOption) {
                              optionClass = 'border-red-500 bg-red-50';
                            }

                            return (
                              <div
                                key={optIndex}
                                className={`p-3 rounded-lg border-2 flex items-center justify-between ${optionClass}`}
                              >
                                <div className="flex items-center space-x-2">
                                  <span className={`font-medium ${isCorrectOption ? 'text-green-700' :
                                      isSelectedOption ? 'text-red-700' : 'text-gray-700'
                                    }`}>
                                    {optionLetter}.
                                  </span>
                                  <span className={
                                    isCorrectOption ? 'text-green-700' :
                                      isSelectedOption && !isCorrectOption ? 'text-red-700' : 'text-gray-700'
                                  }>
                                    {option}
                                  </span>
                                </div>
                                <div className="flex items-center space-x-1">
                                  {isCorrectOption && (
                                    <span className="text-xs bg-green-500 text-white px-2 py-0.5 rounded">
                                      Correct
                                    </span>
                                  )}
                                  {isSelectedOption && !isCorrectOption && (
                                    <span className="text-xs bg-red-500 text-white px-2 py-0.5 rounded">
                                      Your Answer
                                    </span>
                                  )}
                                  {isSelectedOption && isCorrectOption && (
                                    <span className="text-xs bg-green-500 text-white px-2 py-0.5 rounded">
                                      ✓ You got it!
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Status Labels */}
                        <div className="mt-3 flex items-center space-x-2">
                          {!answer.selectedAnswer && (
                            <span className="text-sm text-gray-500 italic">Not answered</span>
                          )}
                          {answer.selectedAnswer && (
                            <span className={`text-sm ${answer.isCorrect ? 'text-green-600' : 'text-red-600'}`}>
                              Your answer: <strong>{answer.selectedAnswer}</strong>
                              {!answer.isCorrect && <span> (Correct: <strong>{answer.correctAnswer}</strong>)</span>}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            to="/student/take-test"
            className="inline-flex items-center justify-center space-x-2 bg-primary text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Award className="h-5 w-5" />
            <span>Take Another Test</span>
          </Link>
          <Link
            to="/student/dashboard"
            className="inline-flex items-center justify-center space-x-2 border border-gray-300 text-gray-700 px-6 py-3 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <Home className="h-5 w-5" />
            <span>Back to Dashboard</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default TestResults;