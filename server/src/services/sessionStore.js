import { env } from '../config/env.js';

/**
 * Interface penyimpanan key-value / cache sesi sementara.
 * Pada localhost memakai memori proses; pada AWS siap ditukar ke Amazon DynamoDB.
 */
const memoryCache = new Map();

export const sessionStore = {
  driver: env.STORE_DRIVER,

  async get(key) {
    const entry = memoryCache.get(key);
    if (!entry) return null;
    if (entry.expiresAt && Date.now() > entry.expiresAt) {
      memoryCache.delete(key);
      return null;
    }
    return entry.value;
  },

  async set(key, value, ttlSeconds = 300) {
    memoryCache.set(key, {
      value,
      expiresAt: ttlSeconds > 0 ? Date.now() + ttlSeconds * 1000 : null,
    });
  },

  async del(key) {
    memoryCache.delete(key);
  },
};
