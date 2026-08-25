const express = require('express');
const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/auth');
const validationRules = require('../middleware/validation');

const router = express.Router();

// Authentication routes
router.post('/register', validationRules.register, authController.register);
router.post('/login', validationRules.login, authController.login);
router.post('/verify-otp', validationRules.verifyOTP, authController.verifyOTP);
router.post('/resend-otp', validationRules.resendOTP, authController.resendOTP);
router.get('/verify-token', authMiddleware, authController.verifyToken);

module.exports = router;