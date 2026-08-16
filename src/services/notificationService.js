const nodemailer = require('nodemailer');
const twilio = require('twilio');

class NotificationService {
  constructor() {
    // Initialize email transporter
    if (process.env.EMAIL_SERVICE === 'sendgrid') {
      this.emailTransporter = nodemailer.createTransport({
        service: 'SendGrid',
        auth: {
          user: 'apikey',
          pass: process.env.SENDGRID_API_KEY || ''
        }
      });
    } else {
      this.emailTransporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'localhost',
        port: parseInt(process.env.SMTP_PORT) || 25,
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER || '',
          pass: process.env.SMTP_PASS || ''
        }
      });
    }

    // Initialize Twilio client if credentials exist and look valid
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    if (accountSid && authToken && accountSid.startsWith('AC')) {
      try {
        this.twilioClient = twilio(accountSid, authToken);
      } catch (error) {
        console.warn('Failed to initialize Twilio client:', error.message);
        this.twilioClient = null;
      }
    } else {
      this.twilioClient = null;
    }
  }

  // Basic methods - we'll implement them properly later
  async sendVerificationResult(verificationRecord, driverInfo, insuranceInfo) {
    console.log('sendVerificationResult called for record:', verificationRecord.id);
    // For now, just log that we would send notifications
    console.log('Would send email/SMS notifications');
  }

  getNotificationRecipients(driverInfo, insuranceInfo, overallStatus) {
    return {
      email: [],
      sms: []
    };
  }

  getEmailSubject(overallStatus, verificationRecord) {
    return 'Verification Update';
  }

  getEmailBody(overallStatus, verificationDetails, driverInfo, insuranceInfo) {
    return '<h1>Vehicle Verification Result</h1>';
  }

  getServiceStatusText(serviceResult) {
    if (!serviceResult) return 'Not performed';
    return serviceResult.success ? 'Verified' : 'Failed: ' + (serviceResult.error || 'Unknown error');
  }

  getSMSBody(overallStatus, verificationRecord) {
    return 'Base44 Verification: Status updated';
  }

  async sendEmail(to, subject, htmlBody) {
    // In development, just log instead of actually sending
    if (process.env.NODE_ENV === 'development') {
      console.log(`[EMAIL] To: ${to}, Subject: ${subject}`);
      return;
    }
    await this.emailTransporter.sendMail({
      from: process.env.EMAIL_FROM || 'verifications@yourcompany.com',
      to,
      subject,
      html: htmlBody
    });
  }

  async sendSMS(to, body) {
    // In development, just log instead of actually sending
    if (process.env.NODE_ENV === 'development') {
      console.log(`[SMS] To: ${to}, Body: ${body}`);
      return;
    }
    if (!this.twilioClient) {
      throw new Error('Twilio not configured');
    }
    await this.twilioClient.messages.create({
      body,
      from: process.env.TWILIO_FROM_NUMBER,
      to
    });
  }

  async logNotifications(verificationRecordId, recipients, status) {
    console.log(`Logged notifications for verification ${verificationRecordId}:`, {
      recipients,
      status,
      timestamp: new Date().toISOString()
    });
  }
}

module.exports = new NotificationService();
