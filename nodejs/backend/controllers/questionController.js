const { db } = require('../config/database');

const questionController = {
  // Get all questions
  getAll: async (req, res) => {
    try {
      const connection = db();
      const { section, difficulty } = req.query;
      
      let query = 'SELECT * FROM questions';
      const params = [];
      const conditions = [];
      
      if (section && section !== 'all') {
        conditions.push('section = ?');
        params.push(section);
      }
      
      if (difficulty && difficulty !== 'all') {
        conditions.push('difficulty = ?');
        params.push(difficulty);
      }
      
      if (conditions.length > 0) {
        query += ' WHERE ' + conditions.join(' AND ');
      }
      
      query += ' ORDER BY id DESC';
      
      const [rows] = await connection.query(query, params);
      
      res.json({
        success: true,
        data: rows,
        count: rows.length
      });
    } catch (error) {
      console.error('Error fetching questions:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch questions'
      });
    }
  },

  // Get questions for test (randomized, limited)
  getForTest: async (req, res) => {
    try {
      const connection = db();
      const { section, count = 10 } = req.query;
      
      let query = 'SELECT id, question_text, option_a, option_b, option_c, option_d, section, difficulty FROM questions';
      const params = [];
      
      if (section && section !== 'all') {
        query += ' WHERE section = ?';
        params.push(section);
      }
      
      query += ' ORDER BY RAND() LIMIT ?';
      params.push(parseInt(count));
      
      const [rows] = await connection.query(query, params);
      
      // Transform to frontend format
      const questions = rows.map(q => ({
        id: q.id,
        question: q.question_text,
        options: [q.option_a, q.option_b, q.option_c, q.option_d],
        section: q.section === 'general_studies' ? 'General Studies' : 'CSAT',
        difficulty: q.difficulty
      }));
      
      res.json({
        success: true,
        data: questions,
        count: questions.length
      });
    } catch (error) {
      console.error('Error fetching test questions:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch questions for test'
      });
    }
  },

  // Get single question by ID
  getById: async (req, res) => {
    try {
      const connection = db();
      const { id } = req.params;
      
      const [rows] = await connection.query('SELECT * FROM questions WHERE id = ?', [id]);
      
      if (rows.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'Question not found'
        });
      }
      
      res.json({
        success: true,
        data: rows[0]
      });
    } catch (error) {
      console.error('Error fetching question:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch question'
      });
    }
  },

  // Create new question
  create: async (req, res) => {
    try {
      const connection = db();
      const { question_text, option_a, option_b, option_c, option_d, correct_answer, section, difficulty, pdf_id } = req.body;
      
      // Validation
      if (!question_text || !option_a || !option_b || !option_c || !option_d || !correct_answer || !section) {
        return res.status(400).json({
          success: false,
          error: 'All fields are required'
        });
      }
      
      const [result] = await connection.query(
        `INSERT INTO questions (pdf_id, question_text, option_a, option_b, option_c, option_d, correct_answer, section, difficulty) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [pdf_id || null, question_text, option_a, option_b, option_c, option_d, correct_answer.toUpperCase(), section, difficulty || 'medium']
      );
      
      res.status(201).json({
        success: true,
        message: 'Question created successfully',
        questionId: result.insertId
      });
    } catch (error) {
      console.error('Error creating question:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to create question'
      });
    }
  },

  // Create multiple questions (bulk insert)
  createBulk: async (req, res) => {
    try {
      const connection = db();
      const { questions, pdf_id } = req.body;
      
      if (!questions || !Array.isArray(questions) || questions.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'Questions array is required'
        });
      }
      
      const values = questions.map(q => [
        pdf_id || null,
        q.question_text,
        q.option_a,
        q.option_b,
        q.option_c,
        q.option_d,
        q.correct_answer.toUpperCase(),
        q.section,
        q.difficulty || 'medium'
      ]);
      
      const [result] = await connection.query(
        `INSERT INTO questions (pdf_id, question_text, option_a, option_b, option_c, option_d, correct_answer, section, difficulty) 
         VALUES ?`,
        [values]
      );
      
      res.status(201).json({
        success: true,
        message: `${result.affectedRows} questions created successfully`,
        insertedCount: result.affectedRows
      });
    } catch (error) {
      console.error('Error creating questions:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to create questions'
      });
    }
  },

  // Update question
  update: async (req, res) => {
    try {
      const connection = db();
      const { id } = req.params;
      const { question_text, option_a, option_b, option_c, option_d, correct_answer, section, difficulty } = req.body;
      
      const [result] = await connection.query(
        `UPDATE questions SET 
         question_text = ?, option_a = ?, option_b = ?, option_c = ?, option_d = ?, 
         correct_answer = ?, section = ?, difficulty = ?
         WHERE id = ?`,
        [question_text, option_a, option_b, option_c, option_d, correct_answer.toUpperCase(), section, difficulty, id]
      );
      
      if (result.affectedRows === 0) {
        return res.status(404).json({
          success: false,
          error: 'Question not found'
        });
      }
      
      res.json({
        success: true,
        message: 'Question updated successfully'
      });
    } catch (error) {
      console.error('Error updating question:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update question'
      });
    }
  },

  // Delete question
  delete: async (req, res) => {
    try {
      const connection = db();
      const { id } = req.params;
      
      // First check if question is used in any test answers
      const [answers] = await connection.query('SELECT COUNT(*) as count FROM test_answers WHERE question_id = ?', [id]);
      
      if (answers[0].count > 0) {
        return res.status(400).json({
          success: false,
          error: 'Cannot delete question that has been used in tests'
        });
      }
      
      const [result] = await connection.query('DELETE FROM questions WHERE id = ?', [id]);
      
      if (result.affectedRows === 0) {
        return res.status(404).json({
          success: false,
          error: 'Question not found'
        });
      }
      
      res.json({
        success: true,
        message: 'Question deleted successfully'
      });
    } catch (error) {
      console.error('Error deleting question:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to delete question'
      });
    }
  },

  // Get question stats
  getStats: async (req, res) => {
    try {
      const connection = db();
      
      const [total] = await connection.query('SELECT COUNT(*) as count FROM questions');
      const [bySection] = await connection.query(
        'SELECT section, COUNT(*) as count FROM questions GROUP BY section'
      );
      const [byDifficulty] = await connection.query(
        'SELECT difficulty, COUNT(*) as count FROM questions GROUP BY difficulty'
      );
      
      res.json({
        success: true,
        data: {
          total: total[0].count,
          bySection: bySection,
          byDifficulty: byDifficulty
        }
      });
    } catch (error) {
      console.error('Error fetching question stats:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch question statistics'
      });
    }
  },

  // Execute SQL queries from PDF processing
  executeQueries: async (req, res) => {
    try {
      const { queries } = req.body;
      
      if (!queries || !Array.isArray(queries)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid queries format'
        });
      }

      const connection = db();
      let insertedCount = 0;
      
      for (const query of queries) {
        try {
          await connection.query(query);
          insertedCount++;
        } catch (queryError) {
          console.error('Query execution error:', queryError.message);
        }
      }
      
      res.json({
        success: true,
        message: `Successfully executed ${insertedCount} queries`,
        insertedCount
      });
    } catch (error) {
      console.error('Execute queries error:', error.message);
      res.status(500).json({
        success: false,
        error: 'Failed to execute queries',
        details: error.message
      });
    }
  }
};

module.exports = questionController;
