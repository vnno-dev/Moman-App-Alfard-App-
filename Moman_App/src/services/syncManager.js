import { apiRequest } from '../lib/apiClient';
import { ensureLocalDefaultCategories, getDb } from '../lib/db';
import { useAppStore } from '../stores/useAppStore';
import { useAuthStore } from '../stores/useAuthStore';
import { dataRepository } from './dataRepository';

let syncInProgress = false;

export const syncManager = {
  /**
   * Dipanggil setelah login atau daftar:
   * mengunggah seluruh data tamu + antrian lokal ke server secara idempotent,
   * lalu menyinkronkan data terbaru dari server ke IndexedDB.
   */
  async syncAfterAuth() {
    const { isAuthenticated } = useAuthStore.getState();
    const { isOnline } = useAppStore.getState();
    if (!isAuthenticated || !isOnline || syncInProgress) return;

    syncInProgress = true;
    useAppStore.getState().setSyncState({ syncStatus: 'syncing' });

    try {
      await ensureLocalDefaultCategories();
      const db = await getDb();
      const [localCategories, localTransactions, localBudgets, queueItems] =
        await Promise.all([
          db.getAll('categories'),
          db.getAll('transactions'),
          db.getAll('budgets'),
          db.getAll('syncQueue'),
        ]);

      const customCategories = localCategories.filter((c) => !c.isDefault);
      const deletedClientIds = queueItems
        .filter((q) => q.action === 'DELETE_TRANSACTION')
        .map((q) => q.payload.clientId);

      const txPayload = localTransactions.map((tx) => ({
        categoryId: tx.categoryId,
        type: tx.type,
        amount: Number(tx.amount),
        note: tx.note || '',
        transactionDate: String(tx.transactionDate).slice(0, 10),
        clientId: tx.clientId,
      }));

      if (
        customCategories.length > 0 ||
        txPayload.length > 0 ||
        deletedClientIds.length > 0 ||
        localBudgets.length > 0
      ) {
        await apiRequest('/api/v1/sync/push', {
          method: 'POST',
          body: {
            categories: customCategories,
            transactions: txPayload,
            deletedClientIds,
            budgets: localBudgets,
          },
        });
      }

      await db.clear('syncQueue');
      await this.pullFromServer();
      await dataRepository.refreshPendingCount();

      useAppStore.getState().setSyncState({
        syncStatus: 'synced',
        lastSyncedAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Sync setelah login gagal:', error);
      useAppStore.getState().setSyncState({ syncStatus: 'error' });
    } finally {
      syncInProgress = false;
    }
  },

  /**
   * Mengirim antrian lokal (syncQueue) saat koneksi internet kembali online.
   */
  async flushSyncQueue() {
    const { isAuthenticated } = useAuthStore.getState();
    const { isOnline } = useAppStore.getState();

    if (!isAuthenticated) {
      await dataRepository.refreshPendingCount();
      return;
    }

    if (!isOnline) {
      useAppStore.getState().setSyncState({ syncStatus: 'offline' });
      return;
    }

    if (syncInProgress) return;

    const db = await getDb();
    const queueItems = await db.getAll('syncQueue');
    if (queueItems.length === 0) {
      useAppStore.getState().setSyncState({ syncStatus: 'synced', pendingCount: 0 });
      return;
    }

    syncInProgress = true;
    useAppStore.getState().setSyncState({ syncStatus: 'syncing' });

    try {
      const categories = [];
      const transactions = [];
      const deletedClientIds = [];
      const budgets = [];

      for (const item of queueItems) {
        if (item.action === 'UPSERT_CATEGORY') categories.push(item.payload);
        if (item.action === 'UPSERT_TRANSACTION') transactions.push(item.payload);
        if (item.action === 'DELETE_TRANSACTION') deletedClientIds.push(item.payload.clientId);
        if (item.action === 'UPSERT_BUDGET') budgets.push(item.payload);
      }

      await apiRequest('/api/v1/sync/push', {
        method: 'POST',
        body: { categories, transactions, deletedClientIds, budgets },
      });

      await db.clear('syncQueue');
      await this.pullFromServer();
      await dataRepository.refreshPendingCount();

      useAppStore.getState().setSyncState({
        syncStatus: 'synced',
        lastSyncedAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Flush sync queue gagal:', error);
      useAppStore.getState().setSyncState({
        syncStatus: navigator.onLine ? 'error' : 'offline',
      });
    } finally {
      syncInProgress = false;
    }
  },

  async pullFromServer() {
    const res = await apiRequest('/api/v1/sync/pull');
    const { categories = [], transactions = [], budgets = [] } = res.data;

    const db = await getDb();
    const catTx = db.transaction('categories', 'readwrite');
    await catTx.store.clear();
    for (const cat of categories) {
      await catTx.store.put(cat);
    }
    await catTx.done;

    const txStore = db.transaction('transactions', 'readwrite');
    await txStore.store.clear();
    for (const item of transactions) {
      await txStore.store.put({ ...item, syncPending: false });
    }
    await txStore.done;

    const budgetStore = db.transaction('budgets', 'readwrite');
    await budgetStore.store.clear();
    for (const budget of budgets) {
      await budgetStore.store.put(budget);
    }
    await budgetStore.done;
  },
};
