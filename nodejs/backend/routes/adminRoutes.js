const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const authMiddleware = require('../middleware/auth');

// Middleware to check if user is admin
const adminCheck = (req, res, next) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Access denied. Admin only.' });
    }
    next();
};

// All admin routes require authentication and admin role
router.use(authMiddleware);
router.use(adminCheck);

// Dashboard
router.get('/dashboard', adminController.getDashboardStats);

// Student management
router.get('/students', adminController.getAllStudents);
router.get('/students/:id', adminController.getStudentDetails);

// Test management
router.get('/tests', adminController.getAllTests);

// PDF files
router.post('/pdf', adminController.savePdfFile);
router.get('/pdf', adminController.getPdfFiles);

module.exports = router;
