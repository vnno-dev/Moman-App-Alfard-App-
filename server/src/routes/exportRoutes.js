import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate.js';
import { exportService } from '../services/exportService.js';

const router = Router();

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

const csvQuerySchema = z.object({
  startDate: z
    .string()
    .regex(dateRegex, 'Format startDate harus YYYY-MM-DD')
    .optional()
    .or(z.literal(''))
    .transform((v) => v || undefined),
  endDate: z
    .string()
    .regex(dateRegex, 'Format endDate harus YYYY-MM-DD')
    .optional()
    .or(z.literal(''))
    .transform((v) => v || undefined),
});

router.get('/csv', validate({ query: csvQuerySchema }), async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const csvContent = await exportService.buildTransactionsCsv(req.user.id, {
      startDate,
      endDate,
    });

    const startLabel = startDate ? startDate.replace(/-/g, '') : 'awal';
    const endLabel = endDate ? endDate.replace(/-/g, '') : 'sekarang';
    const filename = `moman-transaksi-${startLabel}-${endLabel}.csv`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csvContent);
  } catch (err) {
    next(err);
  }
});

export default router;
