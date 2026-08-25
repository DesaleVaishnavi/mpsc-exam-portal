import React from 'react';

const QuestionPalette = ({ questions, answers, currentQuestion, onQuestionSelect }) => {
  const getQuestionStatus = (questionId, index) => {
    const answer = answers[index];
    if (!answer) return 'not-answered';
    if (answer.markedForReview) return 'marked-for-review';
    if (answer.selectedAnswer) return 'answered';
    return 'not-answered';
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'answered': return 'bg-green-500 text-white';
      case 'marked-for-review': return 'bg-orange-500 text-white';
      default: return 'bg-gray-300 text-gray-700';
    }
  };

  const getStatusCount = (status) => {
    return questions.filter((q, index) => getQuestionStatus(q.id, index) === status).length;
  };

  return (
    <div className="bg-white p-4 rounded-lg shadow-md">
      <h3 className="text-lg font-semibold mb-4">Question Palette</h3>

      {/* Status Legend */}
      <div className="grid grid-cols-2 gap-2 mb-4 text-xs">
        <div className="flex items-center space-x-2">
          <div className="w-4 h-4 bg-green-500 rounded"></div>
          <span>Answered ({getStatusCount('answered')})</span>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-4 h-4 bg-orange-500 rounded"></div>
          <span>Review ({getStatusCount('marked-for-review')})</span>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-4 h-4 bg-gray-300 rounded"></div>
          <span>Not Answered ({getStatusCount('not-answered')})</span>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-4 h-4 bg-blue-500 rounded"></div>
          <span>Current</span>
        </div>
      </div>

      {/* Question Grid */}
      <div className="grid grid-cols-5 gap-2">
        {questions.map((question, index) => {
          const status = getQuestionStatus(question.id, index);
          const isCurrentQuestion = currentQuestion === index;

          return (
            <button
              key={question.id}
              onClick={() => onQuestionSelect(index)}
              className={`
                w-10 h-10 rounded text-sm font-medium transition-all
                ${isCurrentQuestion ? 'bg-blue-500 text-white ring-2 ring-blue-300' : getStatusColor(status)}
                hover:scale-105 hover:shadow-md
              `}
            >
              {index + 1}
            </button>
          );
        })}
      </div>

      {/* Summary */}
      <div className="mt-4 pt-4 border-t border-gray-200">
        <div className="text-sm text-gray-600">
          <div className="flex justify-between">
            <span>Total Questions:</span>
            <span className="font-medium">{questions.length}</span>
          </div>
          <div className="flex justify-between mt-1">
            <span>Attempted:</span>
            <span className="font-medium text-green-600">{getStatusCount('answered')}</span>
          </div>
          <div className="flex justify-between mt-1">
            <span>Remaining:</span>
            <span className="font-medium text-gray-600">{getStatusCount('not-answered')}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuestionPalette;