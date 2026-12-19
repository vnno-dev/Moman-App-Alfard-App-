import { env } from '../config/env.js';

/**
 * Interface pencatatan idempotency & audit log sinkronisasi.
 * Pada localhost menyimpan ringkasan singkat di memori; pada AWS siap dipindah ke DynamoDB.
 */
const syncAuditBuffer = [];
const MAX_AUDIT_ENTRIES = 500;

export const syncLogService = {
  driver: env.STORE_DRIVER,

  async recordSyncEvent({ userId, action, itemCount, status, detail = null }) {
    const entry = {
      userId,
      action,
      itemCount,
      status,
      detail,
      timestamp: new Date().toISOString(),
    };

    syncAuditBuffer.push(entry);
    if (syncAuditBuffer.length > MAX_AUDIT_ENTRIES) {
      syncAuditBuffer.shift();
    }
    return entry;
  },

  async getRecentEvents(userId, limit = 20) {
    return syncAuditBuffer
      .filter((item) => item.userId === userId)
      .slice(-limit)
      .reverse();
  },
};
