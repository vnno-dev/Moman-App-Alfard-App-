import { and, desc, eq, gte, ilike, lte, or, sql } from 'drizzle-orm';
import { db } from '../config/db.js';
import { categories, transactions } from '../db/schema.js';
import { AppError } from '../middleware/errorHandler.js';
import { categoryService } from './categoryService.js';

function serializeTransaction(row) {
  return {
    id: row.id,
    userId: row.userId,
    categoryId: row.categoryId,
    type: row.type,
    amount: Number(row.amount),
    note: row.note || '',
    transactionDate: row.transactionDate,
    clientId: row.clientId,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    category: row.categoryName
      ? {
          id: row.categoryId,
          name: row.categoryName,
          icon: row.categoryIcon,
          color: row.categoryColor,
          type: row.categoryType,
        }
      : undefined,
  };
}

export const transactionService = {
  /**
   * Daftar transaksi milik user dengan filter pencarian, kategori, tipe, dan rentang tanggal.
   */
  async listTransactions(
    userId,
    { search, categoryId, type, startDate, endDate, limit = 100, offset = 0 } = {}
  ) {
    const conditions = [eq(transactions.userId, userId)];

    if (categoryId) {
      conditions.push(eq(transactions.categoryId, categoryId));
    }
    if (type && ['expense', 'income'].includes(type)) {
      conditions.push(eq(transactions.type, type));
    }
    if (startDate) {
      conditions.push(gte(transactions.transactionDate, startDate));
    }
    if (endDate) {
      conditions.push(lte(transactions.transactionDate, endDate));
    }
    if (search && search.trim()) {
      const pattern = `%${search.trim()}%`;
      conditions.push(
        or(ilike(transactions.note, pattern), ilike(categories.name, pattern))
      );
    }

    const whereClause = and(...conditions);

    const rows = await db
      .select({
        id: transactions.id,
        userId: transactions.userId,
        categoryId: transactions.categoryId,
        type: transactions.type,
        amount: transactions.amount,
        note: transactions.note,
        transactionDate: transactions.transactionDate,
        clientId: transactions.clientId,
        createdAt: transactions.createdAt,
        updatedAt: transactions.updatedAt,
        categoryName: categories.name,
        categoryIcon: categories.icon,
        categoryColor: categories.color,
        categoryType: categories.type,
      })
      .from(transactions)
      .leftJoin(categories, eq(transactions.categoryId, categories.id))
      .where(whereClause)
      .orderBy(desc(transactions.transactionDate), desc(transactions.createdAt))
      .limit(limit)
      .offset(offset);

    const [{ total }] = await db
      .select({ total: sql`count(*)::int` })
      .from(transactions)
      .leftJoin(categories, eq(transactions.categoryId, categories.id))
      .where(whereClause);

    return {
      items: rows.map(serializeTransaction),
      total,
      limit,
      offset,
    };
  },

  async getTransactionById(userId, transactionId) {
    const [row] = await db
      .select({
        id: transactions.id,
        userId: transactions.userId,
        categoryId: transactions.categoryId,
        type: transactions.type,
        amount: transactions.amount,
        note: transactions.note,
        transactionDate: transactions.transactionDate,
        clientId: transactions.clientId,
        createdAt: transactions.createdAt,
        updatedAt: transactions.updatedAt,
        categoryName: categories.name,
        categoryIcon: categories.icon,
        categoryColor: categories.color,
        categoryType: categories.type,
      })
      .from(transactions)
      .leftJoin(categories, eq(transactions.categoryId, categories.id))
      .where(and(eq(transactions.id, transactionId), eq(transactions.userId, userId)))
      .limit(1);

    if (!row) {
      throw new AppError(404, 'TRANSACTION_NOT_FOUND', 'Transaksi tidak ditemukan.');
    }

    return serializeTransaction(row);
  },

  /**
   * Buat transaksi baru secara idempotent berdasarkan (user_id, client_id).
   */
  async createTransaction(userId, payload) {
    const category = await categoryService.findAccessibleCategory(userId, payload.categoryId);
    if (!category) {
      throw new AppError(400, 'INVALID_CATEGORY', 'Kategori tidak valid atau tidak ditemukan.');
    }

    const inserted = await db
      .insert(transactions)
      .values({
        userId,
        categoryId: payload.categoryId,
        type: payload.type,
        amount: String(payload.amount),
        note: payload.note ? payload.note.trim() : null,
        transactionDate: payload.transactionDate,
        clientId: payload.clientId,
      })
      .onConflictDoNothing({
        target: [transactions.userId, transactions.clientId],
      })
      .returning();

    if (inserted.length > 0) {
      return this.getTransactionById(userId, inserted[0].id);
    }

    // Jika client_id sudah pernah masuk, kembalikan record eksisting (idempotent)
    const [existing] = await db
      .select({ id: transactions.id })
      .from(transactions)
      .where(
        and(eq(transactions.userId, userId), eq(transactions.clientId, payload.clientId))
      )
      .limit(1);

    return this.getTransactionById(userId, existing.id);
  },

  async updateTransaction(userId, transactionId, payload) {
    const [existing] = await db
      .select()
      .from(transactions)
      .where(and(eq(transactions.id, transactionId), eq(transactions.userId, userId)))
      .limit(1);

    if (!existing) {
      throw new AppError(404, 'TRANSACTION_NOT_FOUND', 'Transaksi tidak ditemukan.');
    }

    if (payload.categoryId !== undefined) {
      const category = await categoryService.findAccessibleCategory(userId, payload.categoryId);
      if (!category) {
        throw new AppError(400, 'INVALID_CATEGORY', 'Kategori tidak valid.');
      }
    }

    const updates = { updatedAt: new Date() };
    if (payload.categoryId !== undefined) updates.categoryId = payload.categoryId;
    if (payload.type !== undefined) updates.type = payload.type;
    if (payload.amount !== undefined) updates.amount = String(payload.amount);
    if (payload.note !== undefined) updates.note = payload.note ? payload.note.trim() : null;
    if (payload.transactionDate !== undefined) updates.transactionDate = payload.transactionDate;

    await db
      .update(transactions)
      .set(updates)
      .where(and(eq(transactions.id, transactionId), eq(transactions.userId, userId)));

    return this.getTransactionById(userId, transactionId);
  },

  async deleteTransaction(userId, transactionId) {
    const [deleted] = await db
      .delete(transactions)
      .where(and(eq(transactions.id, transactionId), eq(transactions.userId, userId)))
      .returning({ id: transactions.id });

    if (!deleted) {
      throw new AppError(404, 'TRANSACTION_NOT_FOUND', 'Transaksi tidak ditemukan.');
    }

    return deleted;
  },
};
