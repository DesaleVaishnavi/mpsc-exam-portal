const { db } = require('../config/database');

class PendingUser {
  static async create(userData, callback) {
    try {
      const query = 'INSERT INTO pending_users (email, password, role, name, phone, otp, otp_expires_at) VALUES (?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE password=VALUES(password), role=VALUES(role), name=VALUES(name), phone=VALUES(phone), otp=VALUES(otp), otp_expires_at=VALUES(otp_expires_at)';
      const [result] = await db().query(query, [userData.email, userData.password, userData.role, userData.name, userData.phone, userData.otp, userData.otp_expires_at]);
      callback(null, result);
    } catch (error) {
      callback(error);
    }
  }

  static async findByEmail(email, callback) {
    try {
      const query = 'SELECT * FROM pending_users WHERE email = ?';
      const [rows] = await db().query(query, [email]);
      callback(null, rows);
    } catch (error) {
      callback(error);
    }
  }

  static async verifyOTP(email, otp, callback) {
    try {
      const query = 'SELECT * FROM pending_users WHERE email = ? AND otp = ? AND otp_expires_at > NOW()';
      const [rows] = await db().query(query, [email, otp]);
      callback(null, rows);
    } catch (error) {
      callback(error);
    }
  }

  static async delete(email, callback) {
    try {
      const query = 'DELETE FROM pending_users WHERE email = ?';
      const [result] = await db().query(query, [email]);
      callback(null, result);
    } catch (error) {
      callback(error);
    }
  }

  static async updateOTP(email, otp, expiresAt, callback) {
    try {
      const query = 'UPDATE pending_users SET otp = ?, otp_expires_at = ? WHERE email = ?';
      const [result] = await db().query(query, [otp, expiresAt, email]);
      callback(null, result);
    } catch (error) {
      callback(error);
    }
  }
}

module.exports = PendingUser;