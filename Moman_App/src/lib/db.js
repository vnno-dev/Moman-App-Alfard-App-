import { openDB } from 'idb';
import { DEFAULT_CATEGORIES } from './defaultCategories';

const DB_NAME = 'moman-app-db';
const DB_VERSION = 1;

let dbPromise = null;

export function getDb() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('categories')) {
          const catStore = db.createObjectStore('categories', { keyPath: 'id' });
          catStore.createIndex('type', 'type');
        }
        if (!db.objectStoreNames.contains('transactions')) {
          const txStore = db.createObjectStore('transactions', { keyPath: 'clientId' });
          txStore.createIndex('transactionDate', 'transactionDate');
          txStore.createIndex('categoryId', 'categoryId');
          txStore.createIndex('id', 'id');
        }
        if (!db.objectStoreNames.contains('budgets')) {
          db.createObjectStore('budgets', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('syncQueue')) {
          db.createObjectStore('syncQueue', { keyPath: 'queueId' });
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta', { keyPath: 'key' });
        }
      },
    });
  }
  return dbPromise;
}

/**
 * Pastikan kategori bawaan selalu tersedia di IndexedDB (mode tamu maupun offline).
 */
export async function ensureLocalDefaultCategories() {
  const db = await getDb();
  const tx = db.transaction('categories', 'readwrite');
  for (const cat of DEFAULT_CATEGORIES) {
    const existing = await tx.store.get(cat.id);
    if (!existing) {
      await tx.store.put({
        ...cat,
        createdAt: new Date().toISOString(),
      });
    }
  }
  await tx.done;
}

export async function clearUserSyncedCache() {
  const db = await getDb();
  await Promise.all([
    db.clear('transactions'),
    db.clear('budgets'),
    db.clear('syncQueue'),
    db.clear('categories'),
  ]);
  await ensureLocalDefaultCategories();
}
