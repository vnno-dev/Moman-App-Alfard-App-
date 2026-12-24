import { apiRequest, API_BASE_URL } from '../lib/apiClient';
import { ensureLocalDefaultCategories, getDb } from '../lib/db';
import { generateClientId } from '../lib/format';
import { useAppStore } from '../stores/useAppStore';
import { useAuthStore } from '../stores/useAuthStore';

function isNetworkFailure(error) {
  return (
    !navigator.onLine ||
    error instanceof TypeError ||
    error?.name === 'TypeError' ||
    error?.message?.includes('Failed to fetch')
  );
}

async function refreshPendingCount() {
  const db = await getDb();
  const count = await db.count('syncQueue');
  const { isOnline } = useAppStore.getState();
  useAppStore.getState().setSyncState({
    pendingCount: count,
    syncStatus: !isOnline ? 'offline' : count > 0 ? 'syncing' : 'synced',
  });
  return count;
}

async function enqueueSyncItem(action, payload) {
  const db = await getDb();
  const queueId = `${action}:${payload.clientId || payload.id || generateClientId()}`;
  await db.put('syncQueue', {
    queueId,
    action,
    payload,
    createdAt: new Date().toISOString(),
  });
  await refreshPendingCount();
}

function getMonthDateRange(monthStr) {
  const [yearStr, mStr] = monthStr.split('-');
  const year = Number(yearStr);
  const month = Number(mStr);
  const lastDay = new Date(year, month, 0).getDate();
  return {
    lastDay,
    startDate: `${yearStr}-${mStr}-01`,
    endDate: `${yearStr}-${mStr}-${String(lastDay).padStart(2, '0')}`,
  };
}

function computeLocalMonthlyAnalytics(transactions, categories, monthStr) {
  const { lastDay, startDate, endDate } = getMonthDateRange(monthStr);
  const catMap = new Map(categories.map((c) => [c.id, c]));

  const monthlyTx = transactions.filter((tx) => {
    const d = String(tx.transactionDate).slice(0, 10);
    return d >= startDate && d <= endDate;
  });

  let totalIncome = 0;
  let totalExpense = 0;
  const catTotals = new Map();
  const dailyMap = new Map();

  for (let day = 1; day <= lastDay; day += 1) {
    const dateStr = `${monthStr}-${String(day).padStart(2, '0')}`;
    dailyMap.set(dateStr, { date: dateStr, day, expense: 0, income: 0 });
  }

  for (const tx of monthlyTx) {
    const amount = Number(tx.amount) || 0;
    const dateStr = String(tx.transactionDate).slice(0, 10);
    const dayEntry = dailyMap.get(dateStr);

    if (tx.type === 'income') {
      totalIncome += amount;
      if (dayEntry) dayEntry.income += amount;
    } else {
      totalExpense += amount;
      if (dayEntry) dayEntry.expense += amount;
      catTotals.set(tx.categoryId, (catTotals.get(tx.categoryId) || 0) + amount);
    }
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

  const categoryBreakdown = Array.from(catTotals.entries())
    .map(([categoryId, total]) => {
      const cat = catMap.get(categoryId);
      return {
        categoryId,
        name: cat?.name || 'Lainnya',
        icon: cat?.icon || 'ellipsis',
        color: cat?.color || '#64748B',
        total,
        percentage:
          totalExpense > 0 ? Math.round((total / totalExpense) * 1000) / 10 : 0,
      };
    })
    .sort((a, b) => b.total - a.total);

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
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (str.includes('"') || str.includes(',') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export const dataRepository = {
  // ======================== KATEGORI ========================
  async listCategories({ includeArchived = false, type } = {}) {
    await ensureLocalDefaultCategories();
    const { isAuthenticated } = useAuthStore.getState();
    const { isOnline } = useAppStore.getState();

    if (isAuthenticated && isOnline) {
      try {
        const res = await apiRequest('/api/v1/categories?includeArchived=true');
        const db = await getDb();
        const tx = db.transaction('categories', 'readwrite');
        for (const cat of res.data) {
          await tx.store.put(cat);
        }
        await tx.done;
      } catch (err) {
        if (!isNetworkFailure(err)) throw err;
      }
    }

    const db = await getDb();
    let list = await db.getAll('categories');

    if (!includeArchived) {
      list = list.filter((c) => !c.isArchived);
    }
    if (type && ['expense', 'income'].includes(type)) {
      list = list.filter((c) => c.type === type || c.type === 'both');
    }

    return list.sort((a, b) => {
      if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1;
      return a.name.localeCompare(b.name, 'id');
    });
  },

  async createCategory(payload) {
    await ensureLocalDefaultCategories();
    const { isAuthenticated } = useAuthStore.getState();
    const { isOnline } = useAppStore.getState();

    const newCat = {
      id: generateClientId(),
      userId: useAuthStore.getState().user?.id || null,
      name: payload.name.trim(),
      type: payload.type,
      icon: payload.icon,
      color: payload.color,
      isDefault: false,
      isArchived: false,
      createdAt: new Date().toISOString(),
    };

    const db = await getDb();
    await db.put('categories', newCat);

    if (isAuthenticated) {
      if (isOnline) {
        try {
          useAppStore.getState().setSyncState({ syncStatus: 'syncing' });
          const res = await apiRequest('/api/v1/categories', {
            method: 'POST',
            body: newCat,
          });
          await db.put('categories', res.data);
          await refreshPendingCount();
          return res.data;
        } catch (err) {
          if (!isNetworkFailure(err)) throw err;
        }
      }
      await enqueueSyncItem('UPSERT_CATEGORY', newCat);
    }

    return newCat;
  },

  async updateCategory(categoryId, payload) {
    const db = await getDb();
    const existing = await db.get('categories', categoryId);
    if (!existing) throw new Error('Kategori tidak ditemukan.');

    const updatedLocal = {
      ...existing,
      ...payload,
      name: payload.name !== undefined ? payload.name.trim() : existing.name,
    };
    await db.put('categories', updatedLocal);

    const { isAuthenticated } = useAuthStore.getState();
    const { isOnline } = useAppStore.getState();

    if (isAuthenticated) {
      if (isOnline) {
        try {
          useAppStore.getState().setSyncState({ syncStatus: 'syncing' });
          const res = await apiRequest(`/api/v1/categories/${categoryId}`, {
            method: 'PATCH',
            body: payload,
          });
          await db.put('categories', res.data);
          await refreshPendingCount();
          return res.data;
        } catch (err) {
          if (!isNetworkFailure(err)) throw err;
        }
      }
      await enqueueSyncItem('UPSERT_CATEGORY', updatedLocal);
    }

    return updatedLocal;
  },

  // ======================== TRANSAKSI ========================
  async listTransactions(filters = {}) {
    await ensureLocalDefaultCategories();
    const { isAuthenticated } = useAuthStore.getState();
    const { isOnline } = useAppStore.getState();

    if (isAuthenticated && isOnline) {
      try {
        const res = await apiRequest('/api/v1/transactions?limit=500');
        const db = await getDb();
        const queued = await db.getAll('syncQueue');
        const queuedClientIds = new Set(
          queued.map((q) => q.payload?.clientId).filter(Boolean)
        );
        const tx = db.transaction('transactions', 'readwrite');
        for (const item of res.data.items) {
          if (!queuedClientIds.has(item.clientId)) {
            await tx.store.put({
              ...item,
              syncPending: false,
            });
          }
        }
        await tx.done;
      } catch (err) {
        if (!isNetworkFailure(err)) throw err;
      }
    }

    const db = await getDb();
    const [allTx, allCats] = await Promise.all([
      db.getAll('transactions'),
      db.getAll('categories'),
    ]);

    const catMap = new Map(allCats.map((c) => [c.id, c]));

    let items = allTx.map((item) => ({
      ...item,
      amount: Number(item.amount),
      category: catMap.get(item.categoryId) || item.category,
    }));

    if (filters.type) {
      items = items.filter((item) => item.type === filters.type);
    }
    if (filters.categoryId) {
      items = items.filter((item) => item.categoryId === filters.categoryId);
    }
    if (filters.startDate) {
      items = items.filter(
        (item) => String(item.transactionDate).slice(0, 10) >= filters.startDate
      );
    }
    if (filters.endDate) {
      items = items.filter(
        (item) => String(item.transactionDate).slice(0, 10) <= filters.endDate
      );
    }
    if (filters.search && filters.search.trim()) {
      const q = filters.search.trim().toLowerCase();
      items = items.filter((item) => {
        const noteMatch = (item.note || '').toLowerCase().includes(q);
        const catMatch = (item.category?.name || '').toLowerCase().includes(q);
        return noteMatch || catMatch;
      });
    }

    items.sort((a, b) => {
      const dateCmp = String(b.transactionDate).localeCompare(String(a.transactionDate));
      if (dateCmp !== 0) return dateCmp;
      return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    });

    return {
      items,
      total: items.length,
    };
  },

  async createTransaction(payload) {
    await ensureLocalDefaultCategories();
    const db = await getDb();
    const clientId = payload.clientId || generateClientId();
    const nowIso = new Date().toISOString();
    const cat = await db.get('categories', payload.categoryId);

    const localRecord = {
      id: clientId,
      clientId,
      categoryId: payload.categoryId,
      type: payload.type,
      amount: Number(payload.amount),
      note: payload.note ? payload.note.trim() : '',
      transactionDate: payload.transactionDate,
      createdAt: nowIso,
      updatedAt: nowIso,
      syncPending: useAuthStore.getState().isAuthenticated,
      category: cat || undefined,
    };

    await db.put('transactions', localRecord);

    const { isAuthenticated } = useAuthStore.getState();
    const { isOnline } = useAppStore.getState();

    if (isAuthenticated) {
      if (isOnline) {
        try {
          useAppStore.getState().setSyncState({ syncStatus: 'syncing' });
          const res = await apiRequest('/api/v1/transactions', {
            method: 'POST',
            body: {
              categoryId: localRecord.categoryId,
              type: localRecord.type,
              amount: localRecord.amount,
              note: localRecord.note,
              transactionDate: localRecord.transactionDate,
              clientId: localRecord.clientId,
            },
          });
          const synced = { ...res.data, syncPending: false };
          await db.put('transactions', synced);
          await refreshPendingCount();
          return synced;
        } catch (err) {
          if (!isNetworkFailure(err)) {
            await db.delete('transactions', clientId);
            throw err;
          }
        }
      }

      await enqueueSyncItem('UPSERT_TRANSACTION', {
        categoryId: localRecord.categoryId,
        type: localRecord.type,
        amount: localRecord.amount,
        note: localRecord.note,
        transactionDate: localRecord.transactionDate,
        clientId: localRecord.clientId,
      });
    }

    return localRecord;
  },

  async updateTransaction(txKey, payload) {
    const db = await getDb();
    let existing = await db.get('transactions', txKey);
    if (!existing) {
      const all = await db.getAll('transactions');
      existing = all.find((item) => item.id === txKey || item.clientId === txKey);
    }
    if (!existing) throw new Error('Transaksi tidak ditemukan.');

    const cat = payload.categoryId
      ? await db.get('categories', payload.categoryId)
      : existing.category;

    const updatedLocal = {
      ...existing,
      ...payload,
      amount: payload.amount !== undefined ? Number(payload.amount) : existing.amount,
      note: payload.note !== undefined ? (payload.note || '').trim() : existing.note,
      updatedAt: new Date().toISOString(),
      category: cat,
      syncPending: useAuthStore.getState().isAuthenticated,
    };

    await db.put('transactions', updatedLocal);

    const { isAuthenticated } = useAuthStore.getState();
    const { isOnline } = useAppStore.getState();

    if (isAuthenticated) {
      if (isOnline && existing.id && existing.id !== existing.clientId) {
        try {
          useAppStore.getState().setSyncState({ syncStatus: 'syncing' });
          const res = await apiRequest(`/api/v1/transactions/${existing.id}`, {
            method: 'PATCH',
            body: {
              categoryId: updatedLocal.categoryId,
              type: updatedLocal.type,
              amount: updatedLocal.amount,
              note: updatedLocal.note,
              transactionDate: updatedLocal.transactionDate,
            },
          });
          const synced = { ...res.data, syncPending: false };
          await db.put('transactions', synced);
          await refreshPendingCount();
          return synced;
        } catch (err) {
          if (!isNetworkFailure(err)) throw err;
        }
      }

      await enqueueSyncItem('UPSERT_TRANSACTION', {
        categoryId: updatedLocal.categoryId,
        type: updatedLocal.type,
        amount: updatedLocal.amount,
        note: updatedLocal.note,
        transactionDate: updatedLocal.transactionDate,
        clientId: updatedLocal.clientId,
      });
    }

    return updatedLocal;
  },

  async deleteTransaction(txKey) {
    const db = await getDb();
    let existing = await db.get('transactions', txKey);
    if (!existing) {
      const all = await db.getAll('transactions');
      existing = all.find((item) => item.id === txKey || item.clientId === txKey);
    }
    if (!existing) return;

    await db.delete('transactions', existing.clientId);

    const { isAuthenticated } = useAuthStore.getState();
    const { isOnline } = useAppStore.getState();

    if (isAuthenticated) {
      // Hapus item pending upsert jika belum sempat terkirim
      await db.delete('syncQueue', `UPSERT_TRANSACTION:${existing.clientId}`);

      if (isOnline && existing.id && existing.id !== existing.clientId) {
        try {
          useAppStore.getState().setSyncState({ syncStatus: 'syncing' });
          await apiRequest(`/api/v1/transactions/${existing.id}`, {
            method: 'DELETE',
          });
          await refreshPendingCount();
          return;
        } catch (err) {
          if (!isNetworkFailure(err)) throw err;
        }
      }

      await enqueueSyncItem('DELETE_TRANSACTION', {
        clientId: existing.clientId,
      });
    }
  },

  // ======================== ANALISIS ========================
  async getMonthlyAnalytics(monthStr) {
    const { isAuthenticated } = useAuthStore.getState();
    const { isOnline } = useAppStore.getState();

    if (isAuthenticated && isOnline) {
      try {
        const res = await apiRequest(`/api/v1/analytics/monthly?month=${monthStr}`);
        return res.data;
      } catch (err) {
        if (!isNetworkFailure(err)) throw err;
      }
    }

    await ensureLocalDefaultCategories();
    const db = await getDb();
    const [allTx, allCats] = await Promise.all([
      db.getAll('transactions'),
      db.getAll('categories'),
    ]);

    return computeLocalMonthlyAnalytics(allTx, allCats, monthStr);
  },

  // ======================== BATAS PENGELUARAN ========================
  async listBudgets() {
    const { isAuthenticated } = useAuthStore.getState();
    const { isOnline } = useAppStore.getState();

    if (isAuthenticated && isOnline) {
      try {
        const res = await apiRequest('/api/v1/budgets');
        const db = await getDb();
        const tx = db.transaction('budgets', 'readwrite');
        await tx.store.clear();
        for (const item of res.data) {
          await tx.store.put(item);
        }
        await tx.done;
        return res.data;
      } catch (err) {
        if (!isNetworkFailure(err)) throw err;
      }
    }

    const db = await getDb();
    return db.getAll('budgets');
  },

  async saveBudget(payload) {
    const db = await getDb();
    const all = await db.getAll('budgets');
    const monthVal = payload.month || null;
    const existing = all.find(
      (b) => b.period === payload.period && (b.month || null) === monthVal
    );

    const localBudget = {
      id: existing?.id || generateClientId(),
      period: payload.period,
      amount: Number(payload.amount),
      month: monthVal,
      isActive: payload.isActive ?? true,
      updatedAt: new Date().toISOString(),
    };

    await db.put('budgets', localBudget);

    const { isAuthenticated } = useAuthStore.getState();
    const { isOnline } = useAppStore.getState();

    if (isAuthenticated) {
      if (isOnline) {
        try {
          useAppStore.getState().setSyncState({ syncStatus: 'syncing' });
          const res = await apiRequest('/api/v1/budgets', {
            method: 'POST',
            body: localBudget,
          });
          await db.put('budgets', res.data);
          await refreshPendingCount();
          return res.data;
        } catch (err) {
          if (!isNetworkFailure(err)) throw err;
        }
      }

      await enqueueSyncItem('UPSERT_BUDGET', localBudget);
    }

    return localBudget;
  },

  async toggleBudget(budgetId, isActive) {
    const db = await getDb();
    const existing = await db.get('budgets', budgetId);
    if (!existing) throw new Error('Batas pengeluaran tidak ditemukan.');

    const updated = { ...existing, isActive, updatedAt: new Date().toISOString() };
    await db.put('budgets', updated);

    const { isAuthenticated } = useAuthStore.getState();
    const { isOnline } = useAppStore.getState();

    if (isAuthenticated) {
      if (isOnline) {
        try {
          const res = await apiRequest(`/api/v1/budgets/${budgetId}`, {
            method: 'PATCH',
            body: { isActive },
          });
          await db.put('budgets', res.data);
          return res.data;
        } catch (err) {
          if (!isNetworkFailure(err)) throw err;
        }
      }
      await enqueueSyncItem('UPSERT_BUDGET', updated);
    }

    return updated;
  },

  // ======================== PROFIL & EKSPOR ========================
  async updateProfile(name) {
    const res = await apiRequest('/api/v1/user/profile', {
      method: 'PATCH',
      body: { name },
    });
    useAuthStore.getState().setUser(res.data);
    return res.data;
  },

  async exportTransactionsCsv({ startDate, endDate } = {}) {
    const { isAuthenticated } = useAuthStore.getState();
    const { isOnline } = useAppStore.getState();
    const startLabel = startDate ? startDate.replace(/-/g, '') : 'awal';
    const endLabel = endDate ? endDate.replace(/-/g, '') : 'sekarang';
    const filename = `moman-transaksi-${startLabel}-${endLabel}.csv`;

    if (isAuthenticated && isOnline && API_BASE_URL) {
      try {
        const params = new URLSearchParams();
        if (startDate) params.set('startDate', startDate);
        if (endDate) params.set('endDate', endDate);
        const res = await apiRequest(`/api/v1/export/csv?${params.toString()}`, {
          rawResponse: true,
        });
        const blob = await res.blob();
        triggerDownload(blob, filename);
        return;
      } catch (err) {
        if (!isNetworkFailure(err)) throw err;
      }
    }

    // Fallback lokal / mode tamu
    const { items } = await this.listTransactions({ startDate, endDate });
    const header = ['Tanggal', 'Jenis', 'Kategori', 'Nominal (IDR)', 'Catatan', 'ID Perangkat'];
    const lines = [header.map(escapeCsvCell).join(',')];
    for (const item of items) {
      lines.push(
        [
          item.transactionDate,
          item.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
          item.category?.name || 'Lainnya',
          Number(item.amount),
          item.note || '',
          item.clientId,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }
    const csvBlob = new Blob([`\uFEFF${lines.join('\r\n')}`], {
      type: 'text/csv;charset=utf-8;',
    });
    triggerDownload(csvBlob, filename);
  },

  async exportBackupJson() {
    await ensureLocalDefaultCategories();
    const [categories, txRes, budgets] = await Promise.all([
      this.listCategories({ includeArchived: true }),
      this.listTransactions(),
      this.listBudgets(),
    ]);

    const payload = {
      version: 1,
      app: 'Moman',
      exportedAt: new Date().toISOString(),
      categories: categories.filter((c) => !c.isDefault),
      transactions: (txRes?.items || []).map((tx) => ({
        clientId: tx.clientId || tx.id,
        categoryId: tx.categoryId,
        type: tx.type,
        amount: Number(tx.amount),
        note: tx.note || '',
        transactionDate: String(tx.transactionDate).slice(0, 10),
        createdAt: tx.createdAt,
        updatedAt: tx.updatedAt,
      })),
      budgets: budgets.map((b) => ({
        id: b.id,
        period: b.period,
        amount: Number(b.amount),
        month: b.month || null,
        isActive: Boolean(b.isActive),
      })),
    };

    const dateTag = new Date().toISOString().slice(0, 10);
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    triggerDownload(blob, `moman-backup-${dateTag}.json`);
  },

  async importBackupJson(rawText) {
    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      throw new Error('File backup bukan JSON yang valid.');
    }

    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.transactions)) {
      throw new Error('Format file backup Moman tidak dikenali.');
    }

    await ensureLocalDefaultCategories();
    const db = await getDb();
    const existingCats = await db.getAll('categories');
    const validCatIds = new Set(existingCats.map((c) => c.id));
    const fallbackExpenseCat =
      existingCats.find((c) => c.type === 'expense' && c.isDefault)?.id ||
      existingCats[0]?.id;
    const fallbackIncomeCat =
      existingCats.find((c) => c.type === 'income' && c.isDefault)?.id ||
      existingCats[0]?.id;

    const { isAuthenticated } = useAuthStore.getState();
    let importedCategories = 0;
    let importedTransactions = 0;
    let importedBudgets = 0;

    if (Array.isArray(parsed.categories)) {
      for (const cat of parsed.categories) {
        if (!cat?.id || !cat?.name || !['expense', 'income', 'both'].includes(cat.type)) {
          continue;
        }
        const record = {
          id: String(cat.id),
          userId: useAuthStore.getState().user?.id || null,
          name: String(cat.name).trim().slice(0, 50),
          type: cat.type,
          icon: String(cat.icon || 'tag'),
          color: String(cat.color || '#1E3A5F'),
          isDefault: false,
          isArchived: Boolean(cat.isArchived),
          createdAt: cat.createdAt || new Date().toISOString(),
        };
        await db.put('categories', record);
        validCatIds.add(record.id);
        if (isAuthenticated) {
          await enqueueSyncItem('UPSERT_CATEGORY', record);
        }
        importedCategories += 1;
      }
    }

    for (const tx of parsed.transactions) {
      const amount = Number(tx?.amount);
      const dateStr = String(tx?.transactionDate || '').slice(0, 10);
      if (
        !tx ||
        !['expense', 'income'].includes(tx.type) ||
        !Number.isFinite(amount) ||
        amount <= 0 ||
        !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)
      ) {
        continue;
      }

      const clientId = String(tx.clientId || tx.id || generateClientId());
      const resolvedCatId = validCatIds.has(tx.categoryId)
        ? tx.categoryId
        : tx.type === 'income'
          ? fallbackIncomeCat
          : fallbackExpenseCat;

      const record = {
        id: clientId,
        clientId,
        categoryId: resolvedCatId,
        type: tx.type,
        amount,
        note: tx.note ? String(tx.note).trim().slice(0, 300) : '',
        transactionDate: dateStr,
        createdAt: tx.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        syncPending: isAuthenticated,
      };
      await db.put('transactions', record);

      if (isAuthenticated) {
        await enqueueSyncItem('UPSERT_TRANSACTION', {
          categoryId: record.categoryId,
          type: record.type,
          amount: record.amount,
          note: record.note,
          transactionDate: record.transactionDate,
          clientId: record.clientId,
        });
      }
      importedTransactions += 1;
    }

    if (Array.isArray(parsed.budgets)) {
      for (const b of parsed.budgets) {
        const amount = Number(b?.amount);
        if (
          !b ||
          !['daily', 'monthly'].includes(b.period) ||
          !Number.isFinite(amount) ||
          amount <= 0
        ) {
          continue;
        }
        const record = {
          id: String(b.id || generateClientId()),
          period: b.period,
          amount,
          month: b.month ? String(b.month) : null,
          isActive: b.isActive ?? true,
          updatedAt: new Date().toISOString(),
        };
        await db.put('budgets', record);
        if (isAuthenticated) {
          await enqueueSyncItem('UPSERT_BUDGET', record);
        }
        importedBudgets += 1;
      }
    }

    await refreshPendingCount();
    return { importedCategories, importedTransactions, importedBudgets };
  },

  refreshPendingCount,
};

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
