import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate.js';
import { analyticsService } from '../services/analyticsService.js';

const router = Router();

function currentMonthString() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

const monthlyQuerySchema = z.object({
  month: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Format bulan harus YYYY-MM')
    .default(currentMonthString),
});

router.get('/monthly', validate({ query: monthlyQuerySchema }), async (req, res, next) => {
  try {
    const data = await analyticsService.getMonthlyAnalytics(req.user.id, req.query.month);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

export default router;
