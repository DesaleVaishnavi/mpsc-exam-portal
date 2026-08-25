const express = require('express');
const router = express.Router();
const testController = require('../controllers/testController');
const authMiddleware = require('../middleware/auth');

// All test routes require authentication
router.use(authMiddleware);

// Test session management
router.post('/session', testController.createSession);
router.post('/submit', testController.submitTest);
router.post('/terminate', testController.terminateTest);

// Test history and results
router.get('/history', testController.getHistory);
router.get('/results/:sessionId', testController.getResults);
router.get('/stats', testController.getStudentStats);

module.exports = router;
