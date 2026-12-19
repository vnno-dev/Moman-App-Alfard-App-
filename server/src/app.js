import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import { toNodeHandler } from 'better-auth/node';
import { env } from './config/env.js';
import { checkDatabaseConnection } from './config/db.js';
import { auth } from './lib/auth.js';
import v1Routes from './routes/index.js';
import { swaggerDocument } from './docs/swagger.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
    })
  );

  app.use(
    cors({
      origin: env.CLIENT_ORIGIN,
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      error: {
        code: 'TOO_MANY_REQUESTS',
        message: 'Terlalu banyak permintaan. Mohon tunggu sebentar lalu coba lagi.',
        details: [],
      },
    },
  });

  app.use('/api', apiLimiter);

  // Healthcheck
  app.get('/api/health', async (req, res) => {
    try {
      await checkDatabaseConnection();
      res.json({
        success: true,
        data: {
          status: 'ok',
          database: 'connected',
          timestamp: new Date().toISOString(),
        },
        message: 'Server Moman App berjalan normal.',
      });
    } catch (error) {
      res.status(503).json({
        success: false,
        error: {
          code: 'DATABASE_UNAVAILABLE',
          message: 'Koneksi ke database PostgreSQL gagal.',
          details: env.NODE_ENV === 'development' ? [error.message] : [],
        },
      });
    }
  });

  // Better Auth wajib dipasang sebelum express.json()
  app.all('/api/auth/*', toNodeHandler(auth));

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Dokumentasi Swagger UI
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

  // Seluruh endpoint aplikasi v1
  app.use('/api/v1', v1Routes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export const app = createApp();
