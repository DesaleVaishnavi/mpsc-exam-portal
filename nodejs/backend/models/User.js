const { db } = require('../config/database');

class User {
  static async create(userData, callback) {
    try {
      const query = 'INSERT INTO users (email, password, role, name, phone, otp, otp_expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)';
      const [result] = await db().query(query, [userData.email, userData.password, userData.role, userData.name, userData.phone, userData.otp, userData.otp_expires_at]);
      callback(null, result);
    } catch (error) {
      callback(error);
    }
  }

  static async findByEmail(email, callback) {
    try {
      const query = 'SELECT * FROM users WHERE email = ?';
      const [rows] = await db().query(query, [email]);
      callback(null, rows);
    } catch (error) {
      callback(error);
    }
  }

  static async findById(id, callback) {
    try {
      const query = 'SELECT id, email, role, name, phone, is_verified FROM users WHERE id = ?';
      const [rows] = await db().query(query, [id]);
      callback(null, rows);
    } catch (error) {
      callback(error);
    }
  }

  static async updateVerification(id, callback) {
    try {
      const query = 'UPDATE users SET is_verified = true, otp = NULL, otp_expires_at = NULL WHERE id = ?';
      const [result] = await db().query(query, [id]);
      callback(null, result);
    } catch (error) {
      callback(error);
    }
  }

  static async updateOTP(email, otp, expiresAt, callback) {
    try {
      const query = 'UPDATE users SET otp = ?, otp_expires_at = ? WHERE email = ?';
      const [result] = await db().query(query, [otp, expiresAt, email]);
      callback(null, result);
    } catch (error) {
      callback(error);
    }
  }

  static async verifyOTP(email, otp, callback) {
    try {
      const query = 'SELECT * FROM users WHERE email = ? AND otp = ? AND otp_expires_at > NOW()';
      const [rows] = await db().query(query, [email, otp]);
      callback(null, rows);
    } catch (error) {
      callback(error);
    }
  }
}

module.exports = User;