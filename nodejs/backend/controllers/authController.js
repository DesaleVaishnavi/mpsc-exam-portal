const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const User = require('../models/User');
const PendingUser = require('../models/PendingUser');
const emailService = require('../services/emailService');

const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

const authController = {
  register: async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { email, password, role, name, phone } = req.body;
      
      // Check if user already exists
      User.findByEmail(email, async (err, results) => {
        if (err) {
          return res.status(500).json({ error: 'Database error' });
        }
        if (results.length > 0) {
          return res.status(400).json({ error: 'Email already registered' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const otp = generateOTP();
        const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
        
        // Store in pending_users table
        PendingUser.create({ 
          email, 
          password: hashedPassword, 
          role, 
          name, 
          phone, 
          otp, 
          otp_expires_at: otpExpiresAt 
        }, async (err) => {
          if (err) {
            return res.status(500).json({ error: 'Registration failed' });
          }
          
          // Send OTP email
          const emailSent = await emailService.sendOTP(email, otp, name);
          if (!emailSent) {
            return res.status(500).json({ error: 'Failed to send verification email' });
          }
          
          res.status(201).json({ 
            message: 'OTP sent to your email. Please verify to complete registration.',
            email: email
          });
        });
      });
    } catch (error) {
      res.status(500).json({ error: 'Server error' });
    }
  },

  verifyOTP: async (req, res) => {
    try {
      const { email, otp } = req.body;
      
      PendingUser.verifyOTP(email, otp, (err, results) => {
        if (err) {
          return res.status(500).json({ error: 'Database error' });
        }
        if (results.length === 0) {
          return res.status(400).json({ error: 'Invalid or expired OTP' });
        }
        
        const pendingUser = results[0];
        
        // Create user in main users table
        User.create({
          email: pendingUser.email,
          password: pendingUser.password,
          role: pendingUser.role,
          name: pendingUser.name,
          phone: pendingUser.phone,
          otp: null,
          otp_expires_at: null
        }, (err, result) => {
          if (err) {
            return res.status(500).json({ error: 'Registration completion failed' });
          }
          
          // Mark as verified and remove from pending
          User.updateVerification(result.insertId, (err) => {
            if (err) {
              return res.status(500).json({ error: 'Verification failed' });
            }
            
            // Delete from pending_users
            PendingUser.delete(email, (err) => {
              if (err) {
                console.error('Failed to delete pending user:', err);
              }
            });
            
            res.json({ 
              message: 'Registration completed successfully. You can now login.',
              userId: result.insertId
            });
          });
        });
      });
    } catch (error) {
      res.status(500).json({ error: 'Server error' });
    }
  },

  resendOTP: async (req, res) => {
    try {
      const { email } = req.body;
      
      PendingUser.findByEmail(email, async (err, results) => {
        if (err || results.length === 0) {
          return res.status(404).json({ error: 'Registration not found. Please register again.' });
        }
        
        const pendingUser = results[0];
        const otp = generateOTP();
        const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
        
        PendingUser.updateOTP(email, otp, otpExpiresAt, async (err) => {
          if (err) {
            return res.status(500).json({ error: 'Failed to generate new OTP' });
          }
          
          const emailSent = await emailService.sendOTP(email, otp, pendingUser.name);
          if (!emailSent) {
            return res.status(500).json({ error: 'Failed to send verification email' });
          }
          
          res.json({ message: 'New OTP sent to your email' });
        });
      });
    } catch (error) {
      res.status(500).json({ error: 'Server error' });
    }
  },

  login: async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { email, password } = req.body;
      
      User.findByEmail(email, async (err, results) => {
        if (err || results.length === 0) {
          return res.status(401).json({ error: 'Invalid credentials' });
        }
        
        const user = results[0];
        
        if (!user.is_verified) {
          return res.status(401).json({ error: 'Please verify your email before logging in' });
        }
        
        const isValidPassword = await bcrypt.compare(password, user.password);
        
        if (!isValidPassword) {
          return res.status(401).json({ error: 'Invalid credentials' });
        }
        
        const token = jwt.sign(
          { userId: user.id, email: user.email, role: user.role },
          process.env.JWT_SECRET,
          { expiresIn: '24h' }
        );
        
        res.json({
          token,
          user: {
            id: user.id,
            email: user.email,
            role: user.role,
            name: user.name,
            phone: user.phone,
            is_verified: user.is_verified
          }
        });
      });
    } catch (error) {
      res.status(500).json({ error: 'Server error' });
    }
  },

  verifyToken: (req, res) => {
    const user = req.user;
    User.findById(user.userId, (err, results) => {
      if (err || results.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }
      res.json({ user: results[0] });
    });
  }
};

module.exports = authController;