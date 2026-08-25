const { db } = require('../config/database');

const testController = {
    // Create a new test session
    createSession: async (req, res) => {
        try {
            const connection = db();
            const { section, duration_minutes, negative_marking, question_count } = req.body;
            const student_id = req.user.userId;

            // Create test session
            const [sessionResult] = await connection.query(
                `INSERT INTO test_sessions (student_id, section, duration_minutes, negative_marking, status) 
         VALUES (?, ?, ?, ?, 'ongoing')`,
                [student_id, section, duration_minutes, negative_marking ? 1 : 0]
            );

            const sessionId = sessionResult.insertId;

            // Get random questions for this session
            let questionQuery = 'SELECT id, question_text, option_a, option_b, option_c, option_d, section, difficulty FROM questions';
            const params = [];

            if (section && section !== 'all') {
                questionQuery += ' WHERE section = ?';
                params.push(section);
            }

            questionQuery += ' ORDER BY RAND() LIMIT ?';
            params.push(parseInt(question_count) || 10);

            const [questions] = await connection.query(questionQuery, params);

            // Transform questions to frontend format
            const formattedQuestions = questions.map(q => ({
                id: q.id,
                question: q.question_text,
                options: [q.option_a, q.option_b, q.option_c, q.option_d],
                section: q.section === 'general_studies' ? 'General Studies' : 'CSAT',
                difficulty: q.difficulty
            }));

            res.status(201).json({
                success: true,
                data: {
                    sessionId: sessionId,
                    questions: formattedQuestions,
                    duration: duration_minutes,
                    negativeMarking: negative_marking
                }
            });
        } catch (error) {
            console.error('Error creating test session:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to create test session'
            });
        }
    },

    // Submit test and calculate score
    submitTest: async (req, res) => {
        try {
            const connection = db();
            const { sessionId, answers, violations } = req.body;
            const student_id = req.user.userId;

            // Verify session belongs to user and is ongoing
            const [session] = await connection.query(
                'SELECT * FROM test_sessions WHERE id = ? AND student_id = ? AND status = "ongoing"',
                [sessionId, student_id]
            );

            if (session.length === 0) {
                return res.status(404).json({
                    success: false,
                    error: 'Test session not found or already completed'
                });
            }

            const testSession = session[0];
            let totalScore = 0;
            let correctCount = 0;
            let incorrectCount = 0;
            let unansweredCount = 0;

            // Process each answer
            for (const answer of answers) {
                if (!answer.questionId) continue;

                // Get correct answer from database
                const [question] = await connection.query(
                    'SELECT correct_answer FROM questions WHERE id = ?',
                    [answer.questionId]
                );

                if (question.length === 0) continue;

                const correctAnswer = question[0].correct_answer;
                let selectedAnswer = null;
                let isCorrect = null;

                if (answer.selectedAnswer) {
                    // Convert option text to letter (A, B, C, D)
                    const optionIndex = answer.optionIndex; // 0, 1, 2, 3
                    selectedAnswer = ['A', 'B', 'C', 'D'][optionIndex];
                    isCorrect = selectedAnswer === correctAnswer;

                    if (isCorrect) {
                        correctCount++;
                        totalScore += 1;
                    } else {
                        incorrectCount++;
                        if (testSession.negative_marking) {
                            totalScore -= 0.25; // Standard negative marking
                        }
                    }
                } else {
                    unansweredCount++;
                }

                // Save answer to database
                await connection.query(
                    `INSERT INTO test_answers (session_id, question_id, selected_answer, is_correct, time_spent, marked_for_review) 
           VALUES (?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE selected_answer = VALUES(selected_answer), is_correct = VALUES(is_correct)`,
                    [sessionId, answer.questionId, selectedAnswer, isCorrect ? 1 : 0, answer.timeSpent || 0, answer.markedForReview ? 1 : 0]
                );
            }

            // Save violations
            if (violations && violations.length > 0) {
                for (const violation of violations) {
                    await connection.query(
                        `INSERT INTO proctoring_violations (session_id, violation_type, severity, details) 
             VALUES (?, ?, ?, ?)`,
                        [sessionId, violation.type, violation.severity || 'medium', violation.message || null]
                    );
                }
            }

            // Update session status and score
            totalScore = Math.max(0, totalScore);
            await connection.query(
                `UPDATE test_sessions SET status = 'completed', end_time = NOW(), total_score = ? WHERE id = ?`,
                [totalScore, sessionId]
            );

            res.json({
                success: true,
                data: {
                    sessionId: sessionId,
                    totalScore: totalScore,
                    correctCount: correctCount,
                    incorrectCount: incorrectCount,
                    unansweredCount: unansweredCount,
                    totalQuestions: answers.length,
                    percentage: ((correctCount / answers.length) * 100).toFixed(2),
                    negativeMarking: testSession.negative_marking
                }
            });
        } catch (error) {
            console.error('Error submitting test:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to submit test'
            });
        }
    },

    // Terminate test due to violations
    terminateTest: async (req, res) => {
        try {
            const connection = db();
            const { sessionId, reason } = req.body;
            const student_id = req.user.userId;

            const [result] = await connection.query(
                `UPDATE test_sessions SET status = 'terminated', end_time = NOW() 
         WHERE id = ? AND student_id = ? AND status = 'ongoing'`,
                [sessionId, student_id]
            );

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    success: false,
                    error: 'Test session not found'
                });
            }

            // Log termination as violation
            await connection.query(
                `INSERT INTO proctoring_violations (session_id, violation_type, severity, details) 
         VALUES (?, 'suspicious_activity', 'high', ?)`,
                [sessionId, reason || 'Test terminated due to violations']
            );

            res.json({
                success: true,
                message: 'Test terminated'
            });
        } catch (error) {
            console.error('Error terminating test:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to terminate test'
            });
        }
    },

    // Get test history for student
    getHistory: async (req, res) => {
        try {
            const connection = db();
            const student_id = req.user.userId;

            const [sessions] = await connection.query(
                `SELECT ts.*, 
         (SELECT COUNT(*) FROM test_answers WHERE session_id = ts.id AND is_correct = 1) as correct_answers,
         (SELECT COUNT(*) FROM test_answers WHERE session_id = ts.id) as total_answers,
         (SELECT COUNT(*) FROM proctoring_violations WHERE session_id = ts.id) as violation_count
         FROM test_sessions ts 
         WHERE ts.student_id = ? 
         ORDER BY ts.start_time DESC`,
                [student_id]
            );

            res.json({
                success: true,
                data: sessions
            });
        } catch (error) {
            console.error('Error fetching test history:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to fetch test history'
            });
        }
    },

    // Get detailed results for a specific test
    getResults: async (req, res) => {
        try {
            const connection = db();
            const { sessionId } = req.params;
            const student_id = req.user.userId;

            // Get session details
            const [session] = await connection.query(
                `SELECT * FROM test_sessions WHERE id = ? AND student_id = ?`,
                [sessionId, student_id]
            );

            if (session.length === 0) {
                return res.status(404).json({
                    success: false,
                    error: 'Test session not found'
                });
            }

            // Get answers with questions
            const [answers] = await connection.query(
                `SELECT ta.*, q.question_text, q.option_a, q.option_b, q.option_c, q.option_d, 
         q.correct_answer, q.section, q.difficulty
         FROM test_answers ta
         JOIN questions q ON ta.question_id = q.id
         WHERE ta.session_id = ?`,
                [sessionId]
            );

            // Get violations
            const [violations] = await connection.query(
                `SELECT * FROM proctoring_violations WHERE session_id = ?`,
                [sessionId]
            );

            // Transform data
            const formattedAnswers = answers.map(a => ({
                questionId: a.question_id,
                question: a.question_text,
                options: [a.option_a, a.option_b, a.option_c, a.option_d],
                correctAnswer: a.correct_answer,
                selectedAnswer: a.selected_answer,
                isCorrect: a.is_correct === 1,
                timeSpent: a.time_spent,
                markedForReview: a.marked_for_review === 1,
                section: a.section,
                difficulty: a.difficulty
            }));

            res.json({
                success: true,
                data: {
                    session: session[0],
                    answers: formattedAnswers,
                    violations: violations,
                    summary: {
                        total: answers.length,
                        correct: answers.filter(a => a.is_correct === 1).length,
                        incorrect: answers.filter(a => a.is_correct === 0 && a.selected_answer).length,
                        unanswered: answers.filter(a => !a.selected_answer).length,
                        score: session[0].total_score,
                        violationCount: violations.length
                    }
                }
            });
        } catch (error) {
            console.error('Error fetching test results:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to fetch test results'
            });
        }
    },

    // Get student dashboard stats
    getStudentStats: async (req, res) => {
        try {
            const connection = db();
            const student_id = req.user.userId;

            // Total tests taken
            const [totalTests] = await connection.query(
                'SELECT COUNT(*) as count FROM test_sessions WHERE student_id = ? AND status = "completed"',
                [student_id]
            );

            // Average score
            const [avgScore] = await connection.query(
                'SELECT AVG(total_score) as avg_score FROM test_sessions WHERE student_id = ? AND status = "completed"',
                [student_id]
            );

            // Total time spent (in minutes)
            const [totalTime] = await connection.query(
                'SELECT SUM(duration_minutes) as total_time FROM test_sessions WHERE student_id = ? AND status = "completed"',
                [student_id]
            );

            // Best score
            const [bestScore] = await connection.query(
                'SELECT MAX(total_score) as best_score FROM test_sessions WHERE student_id = ? AND status = "completed"',
                [student_id]
            );

            // Recent tests (last 5)
            const [recentTests] = await connection.query(
                `SELECT ts.*, 
         (SELECT COUNT(*) FROM test_answers WHERE session_id = ts.id) as total_questions
         FROM test_sessions ts 
         WHERE ts.student_id = ? AND ts.status = 'completed'
         ORDER BY ts.start_time DESC LIMIT 5`,
                [student_id]
            );

            // Performance by section
            const [sectionPerformance] = await connection.query(
                `SELECT section, 
         COUNT(*) as tests_taken, 
         AVG(total_score) as avg_score,
         MAX(total_score) as best_score
         FROM test_sessions 
         WHERE student_id = ? AND status = 'completed'
         GROUP BY section`,
                [student_id]
            );

            // Score trend (last 10 tests)
            const [scoreTrend] = await connection.query(
                `SELECT total_score, section, start_time 
         FROM test_sessions 
         WHERE student_id = ? AND status = 'completed'
         ORDER BY start_time DESC LIMIT 10`,
                [student_id]
            );

            res.json({
                success: true,
                data: {
                    totalTests: totalTests[0].count,
                    averageScore: parseFloat(avgScore[0].avg_score || 0).toFixed(2),
                    totalTimeSpent: totalTime[0].total_time || 0,
                    bestScore: bestScore[0].best_score || 0,
                    recentTests: recentTests,
                    sectionPerformance: sectionPerformance,
                    scoreTrend: scoreTrend.reverse() // Oldest to newest for chart
                }
            });
        } catch (error) {
            console.error('Error fetching student stats:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to fetch student statistics'
            });
        }
    }
};

module.exports = testController;
