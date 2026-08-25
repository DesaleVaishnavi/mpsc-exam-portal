// Mock Questions Bank
export const questionsBank = {
  "General Studies": [
    {
      id: 1,
      section: "General Studies",
      question: "Who was the first President of India?",
      options: ["Dr. Rajendra Prasad", "Dr. A.P.J. Abdul Kalam", "Dr. Sarvepalli Radhakrishnan", "Zakir Husain"],
      correctAnswer: "Dr. Rajendra Prasad",
      difficulty: "easy",
      topic: "History"
    },
    {
      id: 2,
      section: "General Studies",
      question: "Which is the longest river in India?",
      options: ["Yamuna", "Ganga", "Godavari", "Krishna"],
      correctAnswer: "Ganga",
      difficulty: "easy",
      topic: "Geography"
    },
    {
      id: 3,
      section: "General Studies",
      question: "The Indian Constitution was adopted on which date?",
      options: ["26 January 1950", "15 August 1947", "26 November 1949", "2 October 1948"],
      correctAnswer: "26 November 1949",
      difficulty: "medium",
      topic: "Polity"
    },
    {
      id: 4,
      section: "General Studies",
      question: "Which Article of the Indian Constitution deals with Right to Education?",
      options: ["Article 19", "Article 21A", "Article 32", "Article 14"],
      correctAnswer: "Article 21A",
      difficulty: "medium",
      topic: "Polity"
    },
    {
      id: 5,
      section: "General Studies",
      question: "GDP stands for?",
      options: ["Gross Domestic Product", "General Domestic Product", "Gross Development Product", "General Development Product"],
      correctAnswer: "Gross Domestic Product",
      difficulty: "easy",
      topic: "Economics"
    }
  ],
  "CSAT": [
    {
      id: 6,
      section: "CSAT",
      question: "If 5x + 3 = 23, what is the value of x?",
      options: ["4", "5", "3", "6"],
      correctAnswer: "4",
      difficulty: "easy",
      topic: "Mathematics"
    },
    {
      id: 7,
      section: "CSAT",
      question: "In a certain code, COMPUTER is written as RFUVQNPC. How is MEDICINE written in that code?",
      options: ["EOJDJMF", "NFEJDJOF", "MFEJDJOF", "EOJDJMF"],
      correctAnswer: "NFEJDJOF",
      difficulty: "medium",
      topic: "Reasoning"
    },
    {
      id: 8,
      section: "CSAT",
      question: "What is 15% of 200?",
      options: ["25", "30", "35", "40"],
      correctAnswer: "30",
      difficulty: "easy",
      topic: "Mathematics"
    },
    {
      id: 9,
      section: "CSAT",
      question: "Find the next number in the series: 2, 6, 12, 20, ?",
      options: ["30", "32", "28", "24"],
      correctAnswer: "30",
      difficulty: "medium",
      topic: "Reasoning"
    },
    {
      id: 10,
      section: "CSAT",
      question: "If A = 1, B = 2, C = 3, then what is the value of CAB?",
      options: ["312", "321", "123", "132"],
      correctAnswer: "312",
      difficulty: "easy",
      topic: "Reasoning"
    }
  ]
};

// Mock Students Data
export const studentsData = [
  {
    id: 1,
    name: "Rahul Sharma",
    email: "rahul.sharma@email.com",
    registrationDate: "2025-01-10",
    testsAttempted: [1, 2],
    totalScore: 85,
    averageScore: 82.5
  },
  {
    id: 2,
    name: "Priya Patel",
    email: "priya.patel@email.com",
    registrationDate: "2025-01-12",
    testsAttempted: [1],
    totalScore: 92,
    averageScore: 92
  },
  {
    id: 3,
    name: "Amit Kumar",
    email: "amit.kumar@email.com",
    registrationDate: "2025-01-08",
    testsAttempted: [1, 2, 3],
    totalScore: 78,
    averageScore: 76.3
  }
];

// Mock Test Results
export const testResults = [
  {
    testId: 1,
    studentId: 1,
    section: "General Studies",
    questionsAttempted: [
      { questionId: 1, selectedAnswer: "Dr. Rajendra Prasad", timeTaken: 45, isCorrect: true },
      { questionId: 2, selectedAnswer: "Yamuna", timeTaken: 30, isCorrect: false },
      { questionId: 3, selectedAnswer: "26 November 1949", timeTaken: 60, isCorrect: true }
    ],
    proctoringLogs: [
      { timestamp: "2025-01-15T10:30:00", type: "tab_switch", severity: "warning" },
      { timestamp: "2025-01-15T10:45:00", type: "copy_attempt", severity: "moderate" }
    ],
    totalScore: 85,
    negativeMarking: true,
    testDate: "2025-01-15"
  }
];

// Admin credentials
export const adminCredentials = {
  email: "admin@mpsc.gov.in",
  password: "admin123"
};

// Mock uploaded question papers
export const uploadedPapers = [
  {
    id: 1,
    fileName: "MPSC_GS_Paper_2024.pdf",
    uploadDate: "2025-01-10",
    status: "processed",
    questionsExtracted: 100
  },
  {
    id: 2,
    fileName: "CSAT_Practice_Set_1.pdf",
    uploadDate: "2025-01-12",
    status: "pending",
    questionsExtracted: 0
  }
];