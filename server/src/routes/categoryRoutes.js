import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate.js';
import { categoryService } from '../services/categoryService.js';

const router = Router();

const listQuerySchema = z.object({
  includeArchived: z
    .enum(['true', 'false'])
    .optional()
    .transform((val) => val === 'true'),
  type: z.enum(['expense', 'income']).optional(),
});

const createBodySchema = z.object({
  id: z.string().uuid('ID kategori harus berupa UUID valid').optional(),
  name: z
    .string()
    .trim()
    .min(1, 'Nama kategori wajib diisi')
    .max(50, 'Nama kategori maksimal 50 karakter'),
  type: z.enum(['expense', 'income', 'both'], {
    errorMap: () => ({ message: 'Jenis kategori harus expense, income, atau both' }),
  }),
  icon: z.string().trim().min(1, 'Ikon kategori wajib dipilih').max(40),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'Warna kategori harus berupa kode hex (mis. #F97316)'),
});

const updateParamsSchema = z.object({
  id: z.string().uuid('ID kategori tidak valid'),
});

const updateBodySchema = z.object({
  name: z.string().trim().min(1).max(50).optional(),
  type: z.enum(['expense', 'income', 'both']).optional(),
  icon: z.string().trim().min(1).max(40).optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  isArchived: z.boolean().optional(),
});

router.get('/', validate({ query: listQuerySchema }), async (req, res, next) => {
  try {
    const data = await categoryService.listCategories(req.user.id, req.query);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

router.post('/', validate({ body: createBodySchema }), async (req, res, next) => {
  try {
    const data = await categoryService.createCategory(req.user.id, req.body);
    res.status(201).json({
      success: true,
      data,
      message: 'Kategori baru berhasil ditambahkan.',
    });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/:id',
  validate({ params: updateParamsSchema, body: updateBodySchema }),
  async (req, res, next) => {
    try {
      const data = await categoryService.updateCategory(
        req.user.id,
        req.params.id,
        req.body
      );
      res.json({
        success: true,
        data,
        message: 'Kategori berhasil diperbarui.',
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
