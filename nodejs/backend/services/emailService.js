const nodemailer = require('nodemailer');

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: Number(process.env.EMAIL_PORT),
      secure: false, // must be false for port 587
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
      },
      tls: {
        rejectUnauthorized: false // 🔑 fixes self-signed certificate error
      }
    });
  }

  async sendOTP(email, otp, name) {
    const mailOptions = {
      from: process.env.EMAIL_FROM,
      to: email,
      subject: 'MPSC Exam Portal - Email Verification',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2563eb;">MPSC Exam Portal</h2>
          <p>Dear ${name},</p>
          <p>Please use the following OTP to verify your email:</p>
          <div style="background: #f3f4f6; padding: 20px; text-align: center;">
            <h1 style="color: #2563eb;">${otp}</h1>
          </div>
          <p>OTP valid for 10 minutes.</p>
          <p style="font-size: 12px; color: #6b7280;">This is an automated email.</p>
        </div>
      `
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log('OTP email sent successfully');
      return true;
    } catch (error) {
      console.error('Email sending failed:', error);
      return false;
    }
  }
}

module.exports = new EmailService();
