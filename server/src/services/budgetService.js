import { and, desc, eq, isNull } from 'drizzle-orm';
import { db } from '../config/db.js';
import { budgets } from '../db/schema.js';
import { AppError } from '../middleware/errorHandler.js';

function serializeBudget(row) {
  return {
    id: row.id,
    userId: row.userId,
    period: row.period,
    amount: Number(row.amount),
    month: row.month,
    isActive: row.isActive,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export const budgetService = {
  async listBudgets(userId) {
    const rows = await db
      .select()
      .from(budgets)
      .where(eq(budgets.userId, userId))
      .orderBy(desc(budgets.updatedAt));

    return rows.map(serializeBudget);
  },

  /**
   * Buat atau perbarui aturan batas belanja berdasarkan period + month.
   */
  async upsertBudget(userId, payload) {
    const monthVal = payload.month || null;

    const existingRows = await db
      .select()
      .from(budgets)
      .where(
        and(
          eq(budgets.userId, userId),
          eq(budgets.period, payload.period),
          monthVal ? eq(budgets.month, monthVal) : isNull(budgets.month)
        )
      )
      .limit(1);

    if (existingRows.length > 0) {
      const [updated] = await db
        .update(budgets)
        .set({
          amount: String(payload.amount),
          isActive: payload.isActive ?? true,
          updatedAt: new Date(),
        })
        .where(and(eq(budgets.id, existingRows[0].id), eq(budgets.userId, userId)))
        .returning();
      return serializeBudget(updated);
    }

    const insertValues = {
      userId,
      period: payload.period,
      amount: String(payload.amount),
      month: monthVal,
      isActive: payload.isActive ?? true,
    };

    if (payload.id) {
      insertValues.id = payload.id;
    }

    const [created] = await db.insert(budgets).values(insertValues).returning();
    return serializeBudget(created);
  },

  async updateBudget(userId, budgetId, payload) {
    const [existing] = await db
      .select()
      .from(budgets)
      .where(and(eq(budgets.id, budgetId), eq(budgets.userId, userId)))
      .limit(1);

    if (!existing) {
      throw new AppError(404, 'BUDGET_NOT_FOUND', 'Aturan batas pengeluaran tidak ditemukan.');
    }

    const updates = { updatedAt: new Date() };
    if (payload.amount !== undefined) updates.amount = String(payload.amount);
    if (payload.month !== undefined) updates.month = payload.month || null;
    if (payload.isActive !== undefined) updates.isActive = payload.isActive;

    const [updated] = await db
      .update(budgets)
      .set(updates)
      .where(and(eq(budgets.id, budgetId), eq(budgets.userId, userId)))
      .returning();

    return serializeBudget(updated);
  },
};
