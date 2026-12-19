import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

/**
 * Abstraksi pengiriman email agar siap beralih dari console/SMTP lokal ke Amazon SES.
 */
export const emailService = {
  async sendResetPasswordEmail({ to, name, resetUrl, token }) {
    const subject = 'Reset Kata Sandi — Moman App';
    const text = [
      `Halo ${name || 'Pengguna Moman'},`,
      '',
      'Kami menerima permintaan untuk mengatur ulang kata sandi akun Moman App Anda.',
      `Silakan buka tautan berikut: ${resetUrl}`,
      `Atau gunakan token reset: ${token}`,
      '',
      'Abaikan email ini jika Anda tidak merasa meminta reset kata sandi.',
    ].join('\n');

    if (env.EMAIL_PROVIDER === 'smtp' && env.SMTP_HOST) {
      const transporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_PORT === 465,
        auth: env.SMTP_USER
          ? {
              user: env.SMTP_USER,
              pass: env.SMTP_PASS,
            }
          : undefined,
      });

      await transporter.sendMail({
        from: env.EMAIL_FROM,
        to,
        subject,
        text,
      });
      return { delivered: true, provider: 'smtp' };
    }

    if (env.EMAIL_PROVIDER === 'ses') {
      // Titik integrasi AWS SES SDK saat deploy ke cloud
      console.info('[AWS SES STUB] Mengirim email reset password ke:', to);
      return { delivered: true, provider: 'ses-stub' };
    }

    // Mode localhost default: cetak tautan & token ke log backend agar dapat diuji tanpa biaya
    console.info('\n================ MOMAN RESET PASSWORD (DEV) ================');
    console.info(`Kepada : ${to}`);
    console.info(`Nama   : ${name || '-'}`);
    console.info(`Tautan : ${resetUrl}`);
    console.info(`Token  : ${token}`);
    console.info('============================================================\n');

    return { delivered: true, provider: 'console' };
  },
};
