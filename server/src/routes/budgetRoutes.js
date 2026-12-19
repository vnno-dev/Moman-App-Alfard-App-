import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate.js';
import { budgetService } from '../services/budgetService.js';

const router = Router();

const monthPattern = /^\d{4}-(0[1-9]|1[0-2])$/;

const upsertBodySchema = z.object({
  id: z.string().uuid().optional(),
  period: z.enum(['daily', 'monthly'], {
    errorMap: () => ({ message: 'Periode batas harus daily atau monthly' }),
  }),
  amount: z.coerce
    .number()
    .positive('Nominal batas pengeluaran harus lebih besar dari 0')
    .max(999999999999),
  month: z
    .string()
    .regex(monthPattern, 'Format bulan harus YYYY-MM')
    .nullable()
    .optional(),
  isActive: z.boolean().optional(),
});

const idParamSchema = z.object({
  id: z.string().uuid('ID batas pengeluaran tidak valid'),
});

const updateBodySchema = z.object({
  amount: z.coerce.number().positive('Nominal harus lebih besar dari 0').optional(),
  month: z.string().regex(monthPattern).nullable().optional(),
  isActive: z.boolean().optional(),
});

router.get('/', async (req, res, next) => {
  try {
    const data = await budgetService.listBudgets(req.user.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

router.post('/', validate({ body: upsertBodySchema }), async (req, res, next) => {
  try {
    const data = await budgetService.upsertBudget(req.user.id, req.body);
    res.status(201).json({
      success: true,
      data,
      message: 'Batas pengeluaran berhasil disimpan.',
    });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/:id',
  validate({ params: idParamSchema, body: updateBodySchema }),
  async (req, res, next) => {
    try {
      const data = await budgetService.updateBudget(
        req.user.id,
        req.params.id,
        req.body
      );
      res.json({
        success: true,
        data,
        message: 'Batas pengeluaran berhasil diperbarui.',
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
