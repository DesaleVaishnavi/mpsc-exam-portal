import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Timer from '../components/Timer';
import QuestionPalette from '../components/QuestionPalette';
import ProctoringPanel from '../components/ProctoringPanel';
import apiService from '../services/api';
import { Play, Settings, AlertTriangle, CheckCircle, X, Loader2, AlertCircle } from 'lucide-react';

const TakeTest = () => {
  const navigate = useNavigate();

  // Test configuration state
  const [testConfig, setTestConfig] = useState({
    section: 'general_studies',
    duration: 30,
    negativeMarking: false,
    questionCount: 10
  });

  // Test flow states
  const [step, setStep] = useState('config'); // config, instructions, test, submitted
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Test session state
  const [sessionId, setSessionId] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [violations, setViolations] = useState([]);
  const [testDuration, setTestDuration] = useState(0);

  // Handle config change
  const handleConfigChange = (key, value) => {
    setTestConfig(prev => ({
      ...prev,
      [key]: value
    }));
  };

  // Start test - show instructions
  const startTest = () => {
    setStep('instructions');
  };

  // Proceed to actual test - create session and get questions
  const proceedToTest = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await apiService.createTestSession(testConfig);

      if (response.success) {
        setSessionId(response.data.sessionId);
        setQuestions(response.data.questions);
        setTestDuration(response.data.duration * 60); // Convert to seconds

        // Initialize answers array
        const initialAnswers = response.data.questions.map(q => ({
          questionId: q.id,
          selectedAnswer: null,
          optionIndex: null,
          markedForReview: false,
          timeSpent: 0
        }));
        setAnswers(initialAnswers);

        setStep('test');
      }
    } catch (err) {
      console.error('Error starting test:', err);
      setError(err.message || 'Failed to start test. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Handle answer selection
  const handleAnswerSelect = (selectedOption, optionIndex) => {
    const newAnswers = [...answers];
    const currentAnswer = newAnswers[currentQuestion];

    if (currentAnswer.selectedAnswer === selectedOption) {
      // Deselect if clicking same option
      currentAnswer.selectedAnswer = null;
      currentAnswer.optionIndex = null;
    } else {
      currentAnswer.selectedAnswer = selectedOption;
      currentAnswer.optionIndex = optionIndex;
    }

    setAnswers(newAnswers);
  };

  // Handle mark for review
  const handleMarkForReview = () => {
    const newAnswers = [...answers];
    newAnswers[currentQuestion].markedForReview = !newAnswers[currentQuestion].markedForReview;
    setAnswers(newAnswers);
  };

  // Navigate between questions
  const navigateQuestion = (direction) => {
    if (direction === 'prev' && currentQuestion > 0) {
      setCurrentQuestion(prev => prev - 1);
    } else if (direction === 'next' && currentQuestion < questions.length - 1) {
      setCurrentQuestion(prev => prev + 1);
    }
  };

  // Handle violation from proctoring
  const handleViolation = (violation) => {
    setViolations(prev => [...prev, violation]);
  };

  // Handle exam termination
  const handleExamTermination = async (reason) => {
    try {
      await apiService.terminateTest(sessionId, reason);

      // Navigate to results with termination info
      navigate('/student/results', {
        state: {
          terminated: true,
          reason: reason,
          sessionId: sessionId
        }
      });
    } catch (err) {
      console.error('Error terminating test:', err);
    }
  };

  // Handle time up - submit test automatically
  const handleTimeUp = () => {
    submitTest();
  };

  // Submit test
  const submitTest = async () => {
    try {
      setLoading(true);

      // Prepare answers for submission
      const formattedAnswers = answers.map(a => ({
        questionId: a.questionId,
        selectedAnswer: a.selectedAnswer,
        optionIndex: a.optionIndex,
        markedForReview: a.markedForReview,
        timeSpent: a.timeSpent || 0
      }));

      // Format violations for submission
      const formattedViolations = violations.map(v => ({
        type: v.type,
        severity: v.severity,
        message: v.message,
        timestamp: v.timestamp
      }));

      const response = await apiService.submitTest(sessionId, formattedAnswers, formattedViolations);

      if (response.success) {
        // Navigate to results page
        navigate('/student/results', {
          state: {
            sessionId: sessionId,
            results: response.data,
            questions: questions,
            answers: answers
          }
        });
      }
    } catch (err) {
      console.error('Error submitting test:', err);
      setError(err.message || 'Failed to submit test');
    } finally {
      setLoading(false);
    }
  };

  // Get current answer
  const getCurrentAnswer = () => {
    return answers[currentQuestion]?.selectedAnswer || null;
  };

  // Confirm before submit
  const confirmSubmit = () => {
    const answered = answers.filter(a => a.selectedAnswer).length;
    const unanswered = questions.length - answered;
    const markedForReview = answers.filter(a => a.markedForReview).length;

    const confirmed = window.confirm(
      `Are you sure you want to submit?\n\n` +
      `Answered: ${answered}\n` +
      `Unanswered: ${unanswered}\n` +
      `Marked for Review: ${markedForReview}\n\n` +
      `Click OK to submit or Cancel to continue.`
    );

    if (confirmed) {
      submitTest();
    }
  };

  // Configuration Screen
  if (step === 'config') {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-2xl mx-auto px-4">
          <div className="bg-white rounded-xl shadow-lg p-8">
            <div className="text-center mb-8">
              <div className="bg-blue-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Settings className="h-8 w-8 text-primary" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900">Configure Your Test</h1>
              <p className="text-gray-600 mt-2">Customize your practice test settings</p>
            </div>

            {error && (
              <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-center space-x-3">
                <AlertCircle className="h-5 w-5 text-red-500" />
                <p className="text-red-700">{error}</p>
              </div>
            )}

            <div className="space-y-6">
              {/* Section Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Section
                </label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    onClick={() => handleConfigChange('section', 'general_studies')}
                    className={`p-4 rounded-lg border-2 transition-all ${testConfig.section === 'general_studies'
                      ? 'border-primary bg-blue-50 text-primary'
                      : 'border-gray-200 hover:border-gray-300'
                      }`}
                  >
                    <div className="font-semibold">General Studies</div>
                    <div className="text-sm text-gray-500">History, Geography, Polity</div>
                  </button>
                  <button
                    onClick={() => handleConfigChange('section', 'csat')}
                    className={`p-4 rounded-lg border-2 transition-all ${testConfig.section === 'csat'
                      ? 'border-primary bg-blue-50 text-primary'
                      : 'border-gray-200 hover:border-gray-300'
                      }`}
                  >
                    <div className="font-semibold">CSAT</div>
                    <div className="text-sm text-gray-500">Reasoning, Mathematics</div>
                  </button>
                </div>
              </div>

              {/* Duration Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Test Duration
                </label>
                <div className="grid grid-cols-4 gap-3">
                  {[30, 60, 90, 120].map(duration => (
                    <button
                      key={duration}
                      onClick={() => handleConfigChange('duration', duration)}
                      className={`py-3 rounded-lg border-2 transition-all ${testConfig.duration === duration
                        ? 'border-primary bg-blue-50 text-primary font-semibold'
                        : 'border-gray-200 hover:border-gray-300'
                        }`}
                    >
                      {duration} min
                    </button>
                  ))}
                </div>
              </div>

              {/* Number of Questions */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Number of Questions
                </label>
                <div className="grid grid-cols-4 gap-3">
                  {[5, 10, 20, 30].map(count => (
                    <button
                      key={count}
                      onClick={() => handleConfigChange('questionCount', count)}
                      className={`py-3 rounded-lg border-2 transition-all ${testConfig.questionCount === count
                        ? 'border-primary bg-blue-50 text-primary font-semibold'
                        : 'border-gray-200 hover:border-gray-300'
                        }`}
                    >
                      {count} Q
                    </button>
                  ))}
                </div>
              </div>

              {/* Negative Marking */}
              <div>
                <label className="flex items-center space-x-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={testConfig.negativeMarking}
                    onChange={(e) => handleConfigChange('negativeMarking', e.target.checked)}
                    className="h-5 w-5 text-primary rounded focus:ring-primary"
                  />
                  <div>
                    <span className="font-medium text-gray-900">Enable Negative Marking</span>
                    <p className="text-sm text-gray-500">-0.25 marks for each wrong answer</p>
                  </div>
                </label>
              </div>

              {/* Start Button */}
              <button
                onClick={startTest}
                className="w-full bg-primary text-white py-4 rounded-lg font-semibold hover:bg-blue-700 transition-colors flex items-center justify-center space-x-2"
              >
                <Play className="h-5 w-5" />
                <span>Start Test</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Instructions Screen
  if (step === 'instructions') {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-3xl mx-auto px-4">
          <div className="bg-white rounded-xl shadow-lg p-8">
            <div className="text-center mb-8">
              <div className="bg-yellow-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertTriangle className="h-8 w-8 text-warning" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900">Test Instructions</h1>
              <p className="text-gray-600 mt-2">Please read carefully before starting</p>
            </div>

            {error && (
              <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-center space-x-3">
                <AlertCircle className="h-5 w-5 text-red-500" />
                <p className="text-red-700">{error}</p>
              </div>
            )}

            <div className="bg-gray-50 rounded-lg p-6 mb-8">
              <h3 className="font-semibold text-gray-900 mb-4">Test Details:</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">Section:</span>
                  <span className="ml-2 font-medium">
                    {testConfig.section === 'general_studies' ? 'General Studies' : 'CSAT'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Duration:</span>
                  <span className="ml-2 font-medium">{testConfig.duration} minutes</span>
                </div>
                <div>
                  <span className="text-gray-500">Questions:</span>
                  <span className="ml-2 font-medium">{testConfig.questionCount}</span>
                </div>
                <div>
                  <span className="text-gray-500">Negative Marking:</span>
                  <span className="ml-2 font-medium">{testConfig.negativeMarking ? 'Yes (-0.25)' : 'No'}</span>
                </div>
              </div>
            </div>

            <div className="space-y-4 mb-8">
              <h3 className="font-semibold text-gray-900">Important Instructions:</h3>
              <ul className="space-y-3">
                <li className="flex items-start space-x-3">
                  <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700">Each correct answer carries 1 mark</span>
                </li>
                <li className="flex items-start space-x-3">
                  <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700">You can navigate between questions using the question palette</span>
                </li>
                <li className="flex items-start space-x-3">
                  <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700">Mark questions for review to revisit them later</span>
                </li>
                <li className="flex items-start space-x-3">
                  <AlertTriangle className="h-5 w-5 text-warning mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700">AI proctoring is enabled - avoid tab switching</span>
                </li>
                <li className="flex items-start space-x-3">
                  <AlertTriangle className="h-5 w-5 text-warning mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700">Copy/paste is disabled during the test</span>
                </li>
                <li className="flex items-start space-x-3">
                  <X className="h-5 w-5 text-red-500 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-700">3 major violations will terminate your exam</span>
                </li>
              </ul>
            </div>

            <div className="flex space-x-4">
              <button
                onClick={() => setStep('config')}
                className="flex-1 border border-gray-300 text-gray-700 py-3 rounded-lg font-semibold hover:bg-gray-50 transition-colors"
              >
                Back to Config
              </button>
              <button
                onClick={proceedToTest}
                disabled={loading}
                className="flex-1 bg-primary text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    <span>Loading...</span>
                  </>
                ) : (
                  <>
                    <Play className="h-5 w-5" />
                    <span>Begin Test</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Test Screen
  if (step === 'test' && questions.length > 0) {
    const currentQ = questions[currentQuestion];

    return (
      <div className="min-h-screen bg-gray-100">
        {/* Header */}
        <div className="bg-white shadow-md sticky top-0 z-10">
          <div className="max-w-7xl mx-auto px-4 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <h1 className="text-lg font-semibold text-gray-900">
                  {testConfig.section === 'general_studies' ? 'General Studies' : 'CSAT'} Test
                </h1>
                <span className="px-3 py-1 bg-blue-100 text-primary rounded-full text-sm">
                  Question {currentQuestion + 1} of {questions.length}
                </span>
              </div>
              <div className="flex items-center space-x-4">
                <Timer
                  duration={testDuration}
                  onTimeUp={handleTimeUp}
                  isActive={true}
                />
                <button
                  onClick={confirmSubmit}
                  disabled={loading}
                  className="bg-green-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-green-700 transition-colors disabled:opacity-50"
                >
                  {loading ? 'Submitting...' : 'Submit Test'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Question Area */}
            <div className="lg:col-span-3">
              <div className="bg-white rounded-xl shadow-md p-6">
                {/* Question */}
                <div className="mb-6">
                  <div className="flex items-center space-x-2 mb-4">
                    <span className="bg-primary text-white px-3 py-1 rounded-full text-sm font-medium">
                      Q{currentQuestion + 1}
                    </span>
                    <span className={`px-2 py-1 text-xs rounded-full ${currentQ.difficulty === 'easy' ? 'bg-green-100 text-green-700' :
                      currentQ.difficulty === 'hard' ? 'bg-red-100 text-red-700' :
                        'bg-yellow-100 text-yellow-700'
                      }`}>
                      {currentQ.difficulty}
                    </span>
                  </div>
                  <p className="text-lg text-gray-900 leading-relaxed">
                    {currentQ.question}
                  </p>
                </div>

                {/* Options */}
                <div className="space-y-3 mb-8">
                  {currentQ.options.map((option, index) => (
                    <button
                      key={index}
                      onClick={() => handleAnswerSelect(option, index)}
                      className={`w-full text-left p-4 rounded-lg border-2 transition-all ${getCurrentAnswer() === option
                        ? 'border-primary bg-blue-50 text-primary'
                        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                        }`}
                    >
                      <span className="font-medium mr-3">
                        {['A', 'B', 'C', 'D'][index]}.
                      </span>
                      {option}
                    </button>
                  ))}
                </div>

                {/* Navigation */}
                <div className="flex items-center justify-between pt-4 border-t">
                  <button
                    onClick={() => navigateQuestion('prev')}
                    disabled={currentQuestion === 0}
                    className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>

                  <button
                    onClick={handleMarkForReview}
                    className={`px-6 py-2 rounded-lg ${answers[currentQuestion]?.markedForReview
                      ? 'bg-orange-500 text-white'
                      : 'border border-orange-500 text-orange-500 hover:bg-orange-50'
                      }`}
                  >
                    {answers[currentQuestion]?.markedForReview ? 'Marked for Review' : 'Mark for Review'}
                  </button>

                  <button
                    onClick={() => navigateQuestion('next')}
                    disabled={currentQuestion === questions.length - 1}
                    className="px-6 py-2 bg-primary text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>

            {/* Sidebar */}
            <div className="lg:col-span-1 space-y-4">
              {/* Question Palette */}
              <QuestionPalette
                questions={questions}
                answers={answers}
                currentQuestion={currentQuestion}
                onQuestionSelect={setCurrentQuestion}
              />

              {/* Proctoring Panel */}
              <ProctoringPanel
                onViolation={handleViolation}
                onExamTerminate={handleExamTermination}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Loading or error state
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <Loader2 className="h-12 w-12 text-primary animate-spin mx-auto mb-4" />
        <p className="text-gray-600">Loading test...</p>
      </div>
    </div>
  );
};

export default TakeTest;