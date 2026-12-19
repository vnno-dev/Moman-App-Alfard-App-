import { and, eq, gte, lte, sql } from 'drizzle-orm';
import { db } from '../config/db.js';
import { categories, transactions } from '../db/schema.js';

function getMonthDateRange(monthStr) {
  const [yearStr, mStr] = monthStr.split('-');
  const year = Number(yearStr);
  const month = Number(mStr);
  const lastDay = new Date(year, month, 0).getDate();
  const startDate = `${yearStr}-${mStr}-01`;
  const endDate = `${yearStr}-${mStr}-${String(lastDay).padStart(2, '0')}`;
  return { year, month, lastDay, startDate, endDate };
}

export const analyticsService = {
  /**
   * Hitung rekap bulanan langsung dari tabel transactions agar selalu akurat.
   */
  async getMonthlyAnalytics(userId, monthStr) {
    const { lastDay, startDate, endDate } = getMonthDateRange(monthStr);

    // 1. Total pemasukan & pengeluaran bulan terpilih
    const totalsRows = await db
      .select({
        type: transactions.type,
        total: sql`COALESCE(SUM(${transactions.amount}), 0)::float8`,
      })
      .from(transactions)
      .where(
        and(
          eq(transactions.userId, userId),
          gte(transactions.transactionDate, startDate),
          lte(transactions.transactionDate, endDate)
        )
      )
      .groupBy(transactions.type);

    let totalIncome = 0;
    let totalExpense = 0;
    for (const row of totalsRows) {
      if (row.type === 'income') totalIncome = Number(row.total) || 0;
      if (row.type === 'expense') totalExpense = Number(row.total) || 0;
    }

    const balance = totalIncome - totalExpense;
    const expenseRatio =
      totalIncome > 0
        ? Math.round((totalExpense / totalIncome) * 1000) / 10
        : totalExpense > 0
          ? 100
          : 0;

    let boncosStatus = 'safe';
    if (totalExpense > totalIncome) {
      boncosStatus = 'danger';
    } else if (totalIncome > 0 && totalExpense >= totalIncome * 0.8) {
      boncosStatus = 'warning';
    }

    // 2. Breakdown pengeluaran per kategori
    const categoryRows = await db
      .select({
        categoryId: categories.id,
        name: categories.name,
        icon: categories.icon,
        color: categories.color,
        total: sql`COALESCE(SUM(${transactions.amount}), 0)::float8`,
      })
      .from(transactions)
      .innerJoin(categories, eq(transactions.categoryId, categories.id))
      .where(
        and(
          eq(transactions.userId, userId),
          eq(transactions.type, 'expense'),
          gte(transactions.transactionDate, startDate),
          lte(transactions.transactionDate, endDate)
        )
      )
      .groupBy(categories.id, categories.name, categories.icon, categories.color)
      .orderBy(sql`SUM(${transactions.amount}) DESC`);

    const categoryBreakdown = categoryRows.map((row) => ({
      categoryId: row.categoryId,
      name: row.name,
      icon: row.icon,
      color: row.color,
      total: Number(row.total) || 0,
      percentage:
        totalExpense > 0
          ? Math.round(((Number(row.total) || 0) / totalExpense) * 1000) / 10
          : 0,
    }));

    // 3. Tren harian untuk semua tanggal di bulan terpilih
    const dailyRows = await db
      .select({
        date: transactions.transactionDate,
        type: transactions.type,
        total: sql`COALESCE(SUM(${transactions.amount}), 0)::float8`,
      })
      .from(transactions)
      .where(
        and(
          eq(transactions.userId, userId),
          gte(transactions.transactionDate, startDate),
          lte(transactions.transactionDate, endDate)
        )
      )
      .groupBy(transactions.transactionDate, transactions.type);

    const dailyMap = new Map();
    for (let day = 1; day <= lastDay; day += 1) {
      const dateStr = `${monthStr}-${String(day).padStart(2, '0')}`;
      dailyMap.set(dateStr, { date: dateStr, day, expense: 0, income: 0 });
    }

    for (const row of dailyRows) {
      const dateKey = String(row.date).slice(0, 10);
      const entry = dailyMap.get(dateKey);
      if (entry) {
        if (row.type === 'expense') entry.expense = Number(row.total) || 0;
        if (row.type === 'income') entry.income = Number(row.total) || 0;
      }
    }

    return {
      month: monthStr,
      totalIncome,
      totalExpense,
      balance,
      expenseRatio,
      boncosStatus,
      categoryBreakdown,
      dailyTrend: Array.from(dailyMap.values()),
      comparison: {
        income: totalIncome,
        expense: totalExpense,
      },
    };
  },
};
