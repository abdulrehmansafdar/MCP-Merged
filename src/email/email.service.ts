import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { User } from '@prisma/client';
import { readFile } from 'fs/promises';
import { join } from 'path';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter?: nodemailer.Transporter;
  private readonly isDevMode: boolean;

  constructor() {
    this.isDevMode = process.env.EMAIL_DEV_MODE === 'true';

    if (this.isDevMode) {
      this.logger.log(
        '📧 Email service running in DEVELOPMENT MODE - emails will be logged to console instead of sent',
      );
    } else {
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.SMTP_PORT || '465', 10),
        secure: parseInt(process.env.SMTP_PORT || '465', 10) === 465, // true for 465, false for other ports
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });

      // Verify connection configuration
      this.transporter.verify((error) => {
        if (error) {
          this.logger.error('SMTP configuration error:', error);
        } else {
          this.logger.log('SMTP server is ready to take our messages');
        }
      });
    }
  }

  /**
   * Generic method to send emails
   */
  async sendMail(to: string, subject: string, html: string): Promise<void> {
    const mailOptions = {
      from: process.env.EMAIL_FROM || '"TaskMind" <no-reply@taskmind.com>',
      to,
      subject,
      html,
    };

    if (this.isDevMode) {
      // In development mode, just log the email details to console
      this.logger.log('📧 EMAIL WOULD BE SENT (Development Mode):');
      this.logger.log(`   📬 To: ${mailOptions.to}`);
      this.logger.log(`   📝 Subject: ${mailOptions.subject}`);
      this.logger.log(`   👤 From: ${mailOptions.from}`);
      this.logger.log('   📄 HTML Content:');
      this.logger.log('   ' + '─'.repeat(50));
      console.log(mailOptions.html);
      this.logger.log('   ' + '─'.repeat(50));
      return;
    }

    try {
      const result = await this.transporter?.sendMail(mailOptions);
      this.logger.log(`Email sent successfully to ${to}: ${result.messageId}`);
    } catch (error) {
      this.logger.error(`Failed to send email to ${to}:`, error);
      throw new Error('Failed to send email');
    }
  }

  /**
   * Send email verification email
   */
  async sendVerificationEmail(
    user: User,
    token: string,
    expiryMinutes: number,
  ): Promise<void> {
    const clientUrl = process.env.CLIENT_URL || 'http://localhost:3000';
    const encodedEmail = encodeURIComponent(user.email);
    const verificationUrl = `${clientUrl}/verify-email?token=${encodeURIComponent(token)}&email=${encodedEmail}`;

    const html = await this.getEmailVerificationTemplate(
      user.name || 'User',
      verificationUrl,
      expiryMinutes,
    );

    await this.sendMail(
      user.email,
      'Verify your email address - TaskMind',
      html,
    );
  }

  /**
   * Send password reset email
   */
  async sendPasswordResetEmail(
    user: User,
    token: string,
    expiryMinutes: number,
  ): Promise<void> {
    const clientUrl = process.env.CLIENT_URL || 'http://localhost:3000';
    const resetUrl = `${clientUrl}/reset-password?token=${encodeURIComponent(token)}`;

    const html = await this.getPasswordResetTemplate(
      user.name || 'User',
      resetUrl,
      expiryMinutes,
    );

    await this.sendMail(user.email, 'Reset your password - TaskMind', html);
  }

  /**
   * Email verification template
   */
  private async getEmailVerificationTemplate(
    name: string,
    verificationUrl: string,
    expiryMinutes: number,
  ): Promise<string> {
    const templatePath = join(__dirname, 'templates', 'verify-email.html');
    let html: string;
    try {
      html = await readFile(templatePath, 'utf8');
    } catch (error) {
      this.logger.error(
        `Error reading email verification template at ${templatePath}:`,
        error,
      );
      throw error;
    }
    html = html
      .replaceAll('{name}', Bun.escapeHTML(name))
      .replaceAll('{verificationUrl}', Bun.escapeHTML(verificationUrl))
      .replaceAll(
        '{expiry}',
        expiryMinutes > 60
          ? `Your verification link will expire in ${Math.floor(expiryMinutes / 60)} hours.`
          : `Your verification link will expire in ${expiryMinutes} minutes.`,
      );
    return html;
  }

  /**
   * Password reset template
   */
  private async getPasswordResetTemplate(
    name: string,
    resetUrl: string,
    expiryMinutes: number,
  ): Promise<string> {
    const templatePath = join(__dirname, 'templates', 'reset-password.html');
    let html: string;
    try {
      html = await readFile(templatePath, 'utf8');
    } catch (error) {
      this.logger.error(
        `Error reading password reset template at ${templatePath}:`,
        error,
      );
      throw error;
    }
    html = html
      .replaceAll('{name}', Bun.escapeHTML(name))
      .replaceAll('{resetUrl}', Bun.escapeHTML(resetUrl))
      .replaceAll('{expiryMinutes}', expiryMinutes.toString());
    return html;
  }
}
