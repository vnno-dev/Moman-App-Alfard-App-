import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate.js';
import { syncService } from '../services/syncService.js';

const router = Router();

const syncPushSchema = z.object({
  categories: z
    .array(
      z.object({
        id: z.string().uuid(),
        name: z.string().trim().min(1).max(50),
        type: z.enum(['expense', 'income', 'both']),
        icon: z.string().min(1).max(40),
        color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
        isDefault: z.boolean().optional(),
        isArchived: z.boolean().optional(),
      })
    )
    .default([]),
  transactions: z
    .array(
      z.object({
        categoryId: z.string().uuid(),
        type: z.enum(['expense', 'income']),
        amount: z.coerce.number().positive(),
        note: z.string().max(300).optional().nullable(),
        transactionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        clientId: z.string().min(8).max(100),
      })
    )
    .default([]),
  deletedClientIds: z.array(z.string().min(8).max(100)).default([]),
  budgets: z
    .array(
      z.object({
        id: z.string().uuid().optional(),
        period: z.enum(['daily', 'monthly']),
        amount: z.coerce.number().positive(),
        month: z
          .string()
          .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
          .nullable()
          .optional(),
        isActive: z.boolean().optional(),
      })
    )
    .default([]),
});

const syncPullQuerySchema = z.object({
  since: z.string().datetime({ offset: true }).optional(),
});

router.post('/push', validate({ body: syncPushSchema }), async (req, res, next) => {
  try {
    const data = await syncService.pushSync(req.user.id, req.body);
    res.json({
      success: true,
      data,
      message: 'Sinkronisasi data ke server berhasil.',
    });
  } catch (err) {
    next(err);
  }
});

router.get('/pull', validate({ query: syncPullQuerySchema }), async (req, res, next) => {
  try {
    const data = await syncService.pullSync(req.user.id, req.query.since);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

export default router;
