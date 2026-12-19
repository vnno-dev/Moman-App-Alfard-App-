import crypto from 'node:crypto';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { db } from '../config/db.js';
import { env } from '../config/env.js';
import * as schema from '../db/schema.js';
import { emailService } from '../services/emailService.js';

export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  trustedOrigins: [env.CLIENT_ORIGIN],
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema: {
      user: schema.users,
      session: schema.sessions,
      account: schema.accounts,
      verification: schema.verifications,
    },
  }),
  advanced: {
    database: {
      generateId: () => crypto.randomUUID(),
    },
  },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    minPasswordLength: 8,
    async sendResetPassword({ user, url, token }) {
      const resetLink = `${env.CLIENT_ORIGIN}/reset-password?token=${encodeURIComponent(token)}`;
      await emailService.sendResetPasswordEmail({
        to: user.email,
        name: user.name,
        resetUrl: resetLink || url,
        token,
      });
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30, // 30 hari
    updateAge: 60 * 60 * 24, // perbarui setiap 1 hari
  },
});
