import { and, eq, gte, isNull, or, sql } from 'drizzle-orm';
import { db } from '../config/db.js';
import { budgets, categories, transactions } from '../db/schema.js';
import { syncLogService } from './syncLogService.js';

export const syncService = {
  /**
   * Terima batch data lokal (kategori kustom, transaksi, hapus transaksi, batas pengeluaran)
   * dan simpan secara idempotent ke PostgreSQL.
   */
  async pushSync(userId, payload) {
    const {
      categories: incomingCategories = [],
      transactions: incomingTransactions = [],
      deletedClientIds = [],
      budgets: incomingBudgets = [],
    } = payload;

    const results = {
      categoriesSynced: 0,
      transactionsSynced: 0,
      transactionsDeleted: 0,
      budgetsSynced: 0,
    };

    await db.transaction(async (tx) => {
      // 1. Kategori kustom
      for (const cat of incomingCategories) {
        if (cat.isDefault) continue;
        await tx
          .insert(categories)
          .values({
            id: cat.id,
            userId,
            name: cat.name.trim(),
            type: cat.type,
            icon: cat.icon,
            color: cat.color,
            isDefault: false,
            isArchived: Boolean(cat.isArchived),
          })
          .onConflictDoUpdate({
            target: categories.id,
            set: {
              name: sql`excluded.name`,
              type: sql`excluded.type`,
              icon: sql`excluded.icon`,
              color: sql`excluded.color`,
              isArchived: sql`excluded.is_archived`,
            },
            setWhere: eq(categories.userId, userId),
          });
        results.categoriesSynced += 1;
      }

      // 2. Transaksi (idempotent via unique (user_id, client_id))
      for (const item of incomingTransactions) {
        await tx
          .insert(transactions)
          .values({
            userId,
            categoryId: item.categoryId,
            type: item.type,
            amount: String(item.amount),
            note: item.note ? item.note.trim() : null,
            transactionDate: item.transactionDate,
            clientId: item.clientId,
          })
          .onConflictDoUpdate({
            target: [transactions.userId, transactions.clientId],
            set: {
              categoryId: sql`excluded.category_id`,
              type: sql`excluded.type`,
              amount: sql`excluded.amount`,
              note: sql`excluded.note`,
              transactionDate: sql`excluded.transaction_date`,
              updatedAt: new Date(),
            },
          });
        results.transactionsSynced += 1;
      }

      // 3. Hapus transaksi yang dihapus saat offline
      for (const clientId of deletedClientIds) {
        const deleted = await tx
          .delete(transactions)
          .where(and(eq(transactions.userId, userId), eq(transactions.clientId, clientId)))
          .returning({ id: transactions.id });
        if (deleted.length > 0) {
          results.transactionsDeleted += 1;
        }
      }

      // 4. Batas pengeluaran
      for (const budget of incomingBudgets) {
        const monthVal = budget.month || null;
        const existing = await tx
          .select({ id: budgets.id })
          .from(budgets)
          .where(
            and(
              eq(budgets.userId, userId),
              eq(budgets.period, budget.period),
              monthVal ? eq(budgets.month, monthVal) : isNull(budgets.month)
            )
          )
          .limit(1);

        if (existing.length > 0) {
          await tx
            .update(budgets)
            .set({
              amount: String(budget.amount),
              isActive: budget.isActive ?? true,
              updatedAt: new Date(),
            })
            .where(and(eq(budgets.id, existing[0].id), eq(budgets.userId, userId)));
        } else {
          await tx.insert(budgets).values({
            ...(budget.id ? { id: budget.id } : {}),
            userId,
            period: budget.period,
            amount: String(budget.amount),
            month: monthVal,
            isActive: budget.isActive ?? true,
          });
        }
        results.budgetsSynced += 1;
      }
    });

    await syncLogService.recordSyncEvent({
      userId,
      action: 'push',
      itemCount:
        results.categoriesSynced +
        results.transactionsSynced +
        results.transactionsDeleted +
        results.budgetsSynced,
      status: 'success',
      detail: results,
    });

    return results;
  },

  /**
   * Ambil seluruh data terbaru user (opsional difilter `?since=ISO_TIMESTAMP`).
   */
  async pullSync(userId, sinceIso) {
    const sinceDate = sinceIso ? new Date(sinceIso) : null;

    const categoryRows = await db
      .select()
      .from(categories)
      .where(or(isNull(categories.userId), eq(categories.userId, userId)));

    const txConditions = [eq(transactions.userId, userId)];
    if (sinceDate && !Number.isNaN(sinceDate.getTime())) {
      txConditions.push(gte(transactions.updatedAt, sinceDate));
    }

    const txRows = await db
      .select()
      .from(transactions)
      .where(and(...txConditions));

    const budgetRows = await db
      .select()
      .from(budgets)
      .where(eq(budgets.userId, userId));

    return {
      serverTime: new Date().toISOString(),
      categories: categoryRows,
      transactions: txRows.map((row) => ({
        ...row,
        amount: Number(row.amount),
        note: row.note || '',
      })),
      budgets: budgetRows.map((row) => ({
        ...row,
        amount: Number(row.amount),
      })),
    };
  },
};
