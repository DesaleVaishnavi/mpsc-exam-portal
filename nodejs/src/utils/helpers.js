// Utility functions for the application

/**
 * Format seconds into HH:MM:SS or MM:SS format
 */
export const formatTime = (seconds) => {
  if (!seconds || seconds < 0) return '0:00';

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
};

/**
 * Format minutes into human readable format (e.g., "1h 30m")
 */
export const formatMinutes = (minutes) => {
  if (!minutes) return '0m';
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours > 0) {
    return `${hours}h ${mins}m`;
  }
  return `${mins}m`;
};

/**
 * Calculate test score with optional negative marking
 */
export const calculateScore = (answers, negativeMarking = false) => {
  let correct = 0;
  let incorrect = 0;
  let unanswered = 0;
  let totalScore = 0;

  answers.forEach(answer => {
    if (answer.isCorrect === true) {
      correct++;
      totalScore += 1;
    } else if (answer.selectedAnswer && answer.isCorrect === false) {
      incorrect++;
      if (negativeMarking) {
        totalScore -= 0.25;
      }
    } else {
      unanswered++;
    }
  });

  const total = answers.length;
  const percentage = total > 0 ? ((correct / total) * 100).toFixed(2) : 0;

  return {
    correct,
    incorrect,
    unanswered,
    total,
    totalScore: Math.max(0, totalScore),
    percentage
  };
};

/**
 * Generate a 6-digit OTP
 */
export const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

/**
 * Validate email format
 */
export const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Validate phone number (Indian format)
 */
export const validatePhone = (phone) => {
  const phoneRegex = /^[6-9]\d{9}$/;
  return phoneRegex.test(phone);
};

/**
 * Get question status for palette
 */
export const getQuestionStatus = (questionId, answers) => {
  const answer = answers.find(a => a.questionId === questionId);
  if (!answer) return 'not-answered';
  if (answer.markedForReview) return 'marked-for-review';
  if (answer.selectedAnswer) return 'answered';
  return 'not-answered';
};

/**
 * Shuffle array using Fisher-Yates algorithm
 */
export const shuffleArray = (array) => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

/**
 * Format date to readable string
 */
export const formatDate = (dateString) => {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
};

/**
 * Format date to short format
 */
export const formatDateShort = (dateString) => {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

/**
 * Get relative time (e.g., "5 minutes ago")
 */
export const getTimeAgo = (dateString) => {
  const now = new Date();
  const date = new Date(dateString);
  const diffInSeconds = Math.floor((now - date) / 1000);

  if (diffInSeconds < 60) return 'Just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`;
  return formatDateShort(dateString);
};

/**
 * Capitalize first letter of string
 */
export const capitalize = (str) => {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
};

/**
 * Truncate text to specified length
 */
export const truncateText = (text, maxLength = 100) => {
  if (!text || text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
};

/**
 * Convert section code to display name
 */
export const getSectionName = (section) => {
  const sections = {
    'general_studies': 'General Studies',
    'csat': 'CSAT',
    'all': 'All Sections'
  };
  return sections[section] || section;
};

/**
 * Get color class based on score percentage
 */
export const getScoreColorClass = (percentage) => {
  if (percentage >= 70) return 'text-green-600';
  if (percentage >= 40) return 'text-yellow-600';
  return 'text-red-600';
};

/**
 * Get background color class based on score percentage
 */
export const getScoreBgClass = (percentage) => {
  if (percentage >= 70) return 'bg-green-100';
  if (percentage >= 40) return 'bg-yellow-100';
  return 'bg-red-100';
};

/**
 * Debounce function
 */
export const debounce = (func, wait) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

/**
 * Storage helpers
 */
export const storage = {
  get: (key) => {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : null;
    } catch {
      return null;
    }
  },
  set: (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.error('Storage error:', e);
    }
  },
  remove: (key) => {
    localStorage.removeItem(key);
  },
  clear: () => {
    localStorage.clear();
  }
};