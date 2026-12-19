import { Router } from 'express';
import { authMiddleware } from '../middleware/authMiddleware.js';
import categoryRoutes from './categoryRoutes.js';
import transactionRoutes from './transactionRoutes.js';
import analyticsRoutes from './analyticsRoutes.js';
import budgetRoutes from './budgetRoutes.js';
import syncRoutes from './syncRoutes.js';
import userRoutes from './userRoutes.js';
import exportRoutes from './exportRoutes.js';

const router = Router();

// Seluruh endpoint /api/v1 wajib melewati authMiddleware & terisolasi per user_id
router.use(authMiddleware);

router.use('/categories', categoryRoutes);
router.use('/transactions', transactionRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/budgets', budgetRoutes);
router.use('/sync', syncRoutes);
router.use('/user', userRoutes);
router.use('/export', exportRoutes);

export default router;
