import { Router } from 'express';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../config/db.js';
import { users } from '../db/schema.js';
import { AppError } from '../middleware/errorHandler.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Nama tampilan minimal 2 karakter')
    .max(80, 'Nama tampilan maksimal 80 karakter'),
});

router.get('/profile', async (req, res, next) => {
  try {
    const [user] = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        emailVerified: users.emailVerified,
        image: users.image,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, req.user.id))
      .limit(1);

    if (!user) {
      throw new AppError(404, 'USER_NOT_FOUND', 'Pengguna tidak ditemukan.');
    }

    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
});

router.patch('/profile', validate({ body: updateProfileSchema }), async (req, res, next) => {
  try {
    const [updated] = await db
      .update(users)
      .set({
        name: req.body.name,
        updatedAt: new Date(),
      })
      .where(eq(users.id, req.user.id))
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        emailVerified: users.emailVerified,
        image: users.image,
        createdAt: users.createdAt,
      });

    res.json({
      success: true,
      data: updated,
      message: 'Profil berhasil diperbarui.',
    });
  } catch (err) {
    next(err);
  }
});

export default router;
