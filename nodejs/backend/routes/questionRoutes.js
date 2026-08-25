const express = require('express');
const router = express.Router();
const questionController = require('../controllers/questionController');
const authMiddleware = require('../middleware/auth');

// Public routes (for getting questions - used by tests)
router.get('/', questionController.getAll);
router.get('/test', authMiddleware, questionController.getForTest);
router.get('/stats', questionController.getStats);
router.get('/:id', questionController.getById);

// Protected routes (admin only)
router.post('/', authMiddleware, questionController.create);
router.post('/bulk', authMiddleware, questionController.createBulk);
router.post('/execute-queries', questionController.executeQueries);
router.put('/:id', authMiddleware, questionController.update);
router.delete('/:id', authMiddleware, questionController.delete);

module.exports = router;