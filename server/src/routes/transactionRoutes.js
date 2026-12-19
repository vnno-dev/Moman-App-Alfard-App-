import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate.js';
import { transactionService } from '../services/transactionService.js';

const router = Router();

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

const listQuerySchema = z.object({
  search: z.string().optional(),
  categoryId: z.string().uuid().optional().or(z.literal('')).transform((v) => v || undefined),
  type: z.enum(['expense', 'income']).optional().or(z.literal('')).transform((v) => v || undefined),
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
  limit: z.coerce.number().int().min(1).max(500).default(100),
  offset: z.coerce.number().int().min(0).default(0),
});

const idParamSchema = z.object({
  id: z.string().uuid('ID transaksi tidak valid'),
});

const createBodySchema = z.object({
  categoryId: z.string().uuid('Kategori wajib dipilih'),
  type: z.enum(['expense', 'income'], {
    errorMap: () => ({ message: 'Jenis transaksi harus expense atau income' }),
  }),
  amount: z.coerce
    .number()
    .positive('Nominal harus lebih besar dari 0')
    .max(999999999999, 'Nominal melebihi batas maksimal'),
  note: z.string().max(300, 'Catatan maksimal 300 karakter').optional().nullable(),
  transactionDate: z
    .string()
    .regex(dateRegex, 'Tanggal transaksi harus berformat YYYY-MM-DD'),
  clientId: z.string().min(8, 'clientId wajib diisi untuk sinkronisasi').max(100),
});

const updateBodySchema = z.object({
  categoryId: z.string().uuid('Kategori tidak valid').optional(),
  type: z.enum(['expense', 'income']).optional(),
  amount: z.coerce
    .number()
    .positive('Nominal harus lebih besar dari 0')
    .max(999999999999)
    .optional(),
  note: z.string().max(300).optional().nullable(),
  transactionDate: z
    .string()
    .regex(dateRegex, 'Tanggal transaksi harus berformat YYYY-MM-DD')
    .optional(),
});

router.get('/', validate({ query: listQuerySchema }), async (req, res, next) => {
  try {
    const data = await transactionService.listTransactions(req.user.id, req.query);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', validate({ params: idParamSchema }), async (req, res, next) => {
  try {
    const data = await transactionService.getTransactionById(req.user.id, req.params.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

router.post('/', validate({ body: createBodySchema }), async (req, res, next) => {
  try {
    const data = await transactionService.createTransaction(req.user.id, req.body);
    res.status(201).json({
      success: true,
      data,
      message: 'Transaksi berhasil dicatat.',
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
      const data = await transactionService.updateTransaction(
        req.user.id,
        req.params.id,
        req.body
      );
      res.json({
        success: true,
        data,
        message: 'Transaksi berhasil diperbarui.',
      });
    } catch (err) {
      next(err);
    }
  }
);

router.delete('/:id', validate({ params: idParamSchema }), async (req, res, next) => {
  try {
    const data = await transactionService.deleteTransaction(req.user.id, req.params.id);
    res.json({
      success: true,
      data,
      message: 'Transaksi berhasil dihapus.',
    });
  } catch (err) {
    next(err);
  }
});

export default router;
