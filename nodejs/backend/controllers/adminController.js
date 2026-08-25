const { db } = require('../config/database');

const adminController = {
    // Get admin dashboard statistics
    getDashboardStats: async (req, res) => {
        try {
            const connection = db();

            // Total students
            const [students] = await connection.query(
                'SELECT COUNT(*) as count FROM users WHERE role = "student" AND is_verified = 1'
            );

            // Total questions
            const [questions] = await connection.query(
                'SELECT COUNT(*) as count FROM questions'
            );

            // Total tests taken
            const [tests] = await connection.query(
                'SELECT COUNT(*) as count FROM test_sessions WHERE status = "completed"'
            );

            // Average score across all tests
            const [avgScore] = await connection.query(
                'SELECT AVG(total_score) as avg_score FROM test_sessions WHERE status = "completed"'
            );

            // Questions by section
            const [questionsBySection] = await connection.query(
                'SELECT section, COUNT(*) as count FROM questions GROUP BY section'
            );

            // Tests by section
            const [testsBySection] = await connection.query(
                'SELECT section, COUNT(*) as count FROM test_sessions WHERE status = "completed" GROUP BY section'
            );

            // Recent registrations (last 7 days)
            const [recentRegistrations] = await connection.query(
                `SELECT DATE(created_at) as date, COUNT(*) as count 
         FROM users WHERE role = 'student' AND created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
         GROUP BY DATE(created_at) ORDER BY date`
            );

            // Recent tests (last 10)
            const [recentTests] = await connection.query(
                `SELECT ts.*, u.name as student_name, u.email as student_email
         FROM test_sessions ts
         JOIN users u ON ts.student_id = u.id
         WHERE ts.status IN ('completed', 'terminated')
         ORDER BY ts.start_time DESC LIMIT 10`
            );

            // Top performers
            const [topPerformers] = await connection.query(
                `SELECT u.id, u.name, u.email, 
         COUNT(ts.id) as tests_taken,
         AVG(ts.total_score) as avg_score,
         MAX(ts.total_score) as best_score
         FROM users u
         JOIN test_sessions ts ON u.id = ts.student_id
         WHERE ts.status = 'completed'
         GROUP BY u.id
         ORDER BY avg_score DESC LIMIT 5`
            );

            // Violation stats
            const [violations] = await connection.query(
                `SELECT violation_type, COUNT(*) as count 
         FROM proctoring_violations 
         GROUP BY violation_type`
            );

            res.json({
                success: true,
                data: {
                    totalStudents: students[0].count,
                    totalQuestions: questions[0].count,
                    totalTests: tests[0].count,
                    averageScore: parseFloat(avgScore[0].avg_score || 0).toFixed(2),
                    questionsBySection: questionsBySection,
                    testsBySection: testsBySection,
                    recentRegistrations: recentRegistrations,
                    recentTests: recentTests,
                    topPerformers: topPerformers,
                    violations: violations
                }
            });
        } catch (error) {
            console.error('Error fetching admin stats:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to fetch dashboard statistics'
            });
        }
    },

    // Get all students
    getAllStudents: async (req, res) => {
        try {
            const connection = db();

            const [students] = await connection.query(
                `SELECT u.id, u.name, u.email, u.phone, u.created_at,
         (SELECT COUNT(*) FROM test_sessions WHERE student_id = u.id AND status = 'completed') as tests_taken,
         (SELECT AVG(total_score) FROM test_sessions WHERE student_id = u.id AND status = 'completed') as avg_score,
         (SELECT MAX(start_time) FROM test_sessions WHERE student_id = u.id) as last_test_date
         FROM users u
         WHERE u.role = 'student' AND u.is_verified = 1
         ORDER BY u.created_at DESC`
            );

            res.json({
                success: true,
                data: students
            });
        } catch (error) {
            console.error('Error fetching students:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to fetch students'
            });
        }
    },

    // Get student details with test history
    getStudentDetails: async (req, res) => {
        try {
            const connection = db();
            const { id } = req.params;

            // Get student info
            const [student] = await connection.query(
                'SELECT id, name, email, phone, created_at FROM users WHERE id = ? AND role = "student"',
                [id]
            );

            if (student.length === 0) {
                return res.status(404).json({
                    success: false,
                    error: 'Student not found'
                });
            }

            // Get test history
            const [tests] = await connection.query(
                `SELECT ts.*, 
         (SELECT COUNT(*) FROM test_answers WHERE session_id = ts.id AND is_correct = 1) as correct_answers,
         (SELECT COUNT(*) FROM test_answers WHERE session_id = ts.id) as total_answered,
         (SELECT COUNT(*) FROM proctoring_violations WHERE session_id = ts.id) as violations
         FROM test_sessions ts
         WHERE ts.student_id = ?
         ORDER BY ts.start_time DESC`,
                [id]
            );

            res.json({
                success: true,
                data: {
                    student: student[0],
                    tests: tests
                }
            });
        } catch (error) {
            console.error('Error fetching student details:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to fetch student details'
            });
        }
    },

    // Get all test sessions with filters
    getAllTests: async (req, res) => {
        try {
            const connection = db();
            const { status, section, limit = 50 } = req.query;

            let query = `
        SELECT ts.*, u.name as student_name, u.email as student_email,
        (SELECT COUNT(*) FROM proctoring_violations WHERE session_id = ts.id) as violation_count
        FROM test_sessions ts
        JOIN users u ON ts.student_id = u.id
      `;

            const conditions = [];
            const params = [];

            if (status && status !== 'all') {
                conditions.push('ts.status = ?');
                params.push(status);
            }

            if (section && section !== 'all') {
                conditions.push('ts.section = ?');
                params.push(section);
            }

            if (conditions.length > 0) {
                query += ' WHERE ' + conditions.join(' AND ');
            }

            query += ' ORDER BY ts.start_time DESC LIMIT ?';
            params.push(parseInt(limit));

            const [tests] = await connection.query(query, params);

            res.json({
                success: true,
                data: tests
            });
        } catch (error) {
            console.error('Error fetching tests:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to fetch tests'
            });
        }
    },

    // Save PDF file record
    savePdfFile: async (req, res) => {
        try {
            const connection = db();
            const { filename, size } = req.body;

            const [result] = await connection.query(
                'INSERT INTO pdf_file (filename, size, create_at) VALUES (?, ?, CURDATE())',
                [filename, size]
            );

            res.status(201).json({
                success: true,
                data: {
                    id: result.insertId,
                    filename: filename
                }
            });
        } catch (error) {
            console.error('Error saving PDF file:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to save PDF file record'
            });
        }
    },

    // Get all PDF files
    getPdfFiles: async (req, res) => {
        try {
            const connection = db();

            const [files] = await connection.query(
                `SELECT pf.*, 
         (SELECT COUNT(*) FROM questions WHERE pdf_id = pf.id) as questions_count
         FROM pdf_file pf
         ORDER BY pf.create_at DESC`
            );

            res.json({
                success: true,
                data: files
            });
        } catch (error) {
            console.error('Error fetching PDF files:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to fetch PDF files'
            });
        }
    }
};

module.exports = adminController;
