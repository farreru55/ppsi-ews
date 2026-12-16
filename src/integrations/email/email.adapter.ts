import nodemailer from 'nodemailer';
import { env } from '../../config/environment';

export interface EmailSendResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

export class EmailAdapter {
  private static transporter: nodemailer.Transporter | null = null;

  private static getTransporter(): nodemailer.Transporter {
    if (!this.transporter) {
      this.transporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_PORT === 465,
        auth: env.SMTP_USER ? {
          user: env.SMTP_USER,
          pass: env.SMTP_PASS,
        } : undefined,
      });
    }
    return this.transporter;
  }

  static async sendEmail(to: string, subject: string, htmlContent: string): Promise<EmailSendResult> {
    if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS || !env.SMTP_FROM) {
      return { success: false, error: 'Konfigurasi SMTP belum lengkap.' };
    }

    try {
      const transporter = this.getTransporter();
      const info = await transporter.sendMail({
        from: env.SMTP_FROM,
        to,
        subject,
        html: htmlContent,
      });

      return { success: true, messageId: info.messageId };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Pengiriman email via SMTP gagal.',
      };
    }
  }
}
