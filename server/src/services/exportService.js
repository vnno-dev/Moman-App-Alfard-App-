import { and, desc, eq, gte, lte } from 'drizzle-orm';
import { db } from '../config/db.js';
import { categories, transactions } from '../db/schema.js';

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (str.includes('"') || str.includes(',') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export const exportService = {
  /**
   * Bangun string CSV ber-encoding UTF-8 BOM di memori untuk di-stream ke response HTTP.
   * Tidak menulis file sementara ke disk agar stateless dan siap untuk AWS Lambda/ECS.
   */
  async buildTransactionsCsv(userId, { startDate, endDate } = {}) {
    const conditions = [eq(transactions.userId, userId)];
    if (startDate) {
      conditions.push(gte(transactions.transactionDate, startDate));
    }
    if (endDate) {
      conditions.push(lte(transactions.transactionDate, endDate));
    }

    const rows = await db
      .select({
        transactionDate: transactions.transactionDate,
        type: transactions.type,
        categoryName: categories.name,
        amount: transactions.amount,
        note: transactions.note,
        clientId: transactions.clientId,
      })
      .from(transactions)
      .leftJoin(categories, eq(transactions.categoryId, categories.id))
      .where(and(...conditions))
      .orderBy(desc(transactions.transactionDate), desc(transactions.createdAt));

    const header = ['Tanggal', 'Jenis', 'Kategori', 'Nominal (IDR)', 'Catatan', 'ID Perangkat'];
    const lines = [header.map(escapeCsvCell).join(',')];

    for (const row of rows) {
      const typeLabel = row.type === 'income' ? 'Pemasukan' : 'Pengeluaran';
      lines.push(
        [
          row.transactionDate,
          typeLabel,
          row.categoryName || 'Lainnya',
          Number(row.amount),
          row.note || '',
          row.clientId,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }

    // UTF-8 BOM agar Excel langsung membaca karakter UTF-8 & pemisah kolom dengan rapi
    return `\uFEFF${lines.join('\r\n')}`;
  },
};
