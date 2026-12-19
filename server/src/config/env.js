import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  CLIENT_ORIGIN: z.string().url({ message: 'CLIENT_ORIGIN harus berupa URL yang valid' }),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL wajib diisi di .env'),
  BETTER_AUTH_SECRET: z
    .string()
    .min(32, 'BETTER_AUTH_SECRET minimal 32 karakter demi keamanan sesi'),
  BETTER_AUTH_URL: z.string().url({ message: 'BETTER_AUTH_URL harus berupa URL yang valid' }),
  EMAIL_PROVIDER: z.enum(['console', 'smtp', 'ses']).default('console'),
  EMAIL_FROM: z.string().email().default('no-reply@moman.local'),
  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
  STORE_DRIVER: z.enum(['memory', 'postgres', 'dynamodb']).default('memory'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Konfigurasi environment server tidak valid:');
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
