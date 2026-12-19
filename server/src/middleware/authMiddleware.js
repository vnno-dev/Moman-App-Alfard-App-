import { fromNodeHeaders } from 'better-auth/node';
import { auth } from '../lib/auth.js';

/**
 * Middleware autentikasi terpusat.
 * Mengisi req.user = { id, email, name } sehingga mudah ditukar ke Amazon Cognito JWT nantinya.
 */
export async function authMiddleware(req, res, next) {
  try {
    const sessionData = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!sessionData || !sessionData.user) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Silakan masuk ke akun Anda terlebih dahulu.',
          details: [],
        },
      });
    }

    req.user = {
      id: sessionData.user.id,
      email: sessionData.user.email,
      name: sessionData.user.name,
    };
    req.session = sessionData.session;

    return next();
  } catch (error) {
    return next(error);
  }
}
