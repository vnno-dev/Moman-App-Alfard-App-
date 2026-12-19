import { useAppStore } from '../../stores/useAppStore';
import { useAuthStore } from '../../stores/useAuthStore';
import { syncManager } from '../../services/syncManager';

export function SyncBadge({ compact = false }) {
  const isOnline = useAppStore((s) => s.isOnline);
  const syncStatus = useAppStore((s) => s.syncStatus);
  const pendingCount = useAppStore((s) => s.pendingCount);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  if (!isAuthenticated) {
    return (
      <span
        className="inline-flex items-center gap-2 text-xs text-[#475569]"
        title="Data disimpan lokal di perangkat ini"
      >
        <span className="h-2 w-2 shrink-0 rounded-full bg-[#64748B]" />
        <span>{compact ? 'Browser' : 'Tersimpan di browser'}</span>
      </span>
    );
  }

  if (!isOnline || syncStatus === 'offline') {
    return (
      <span className="inline-flex items-center gap-2 text-xs font-medium text-[#92400E]">
        <span className="h-2 w-2 shrink-0 rounded-full bg-[#B45309]" />
        <span>
          {compact
            ? `Offline (${pendingCount})`
            : `Offline — ${pendingCount} menunggu`}
        </span>
      </span>
    );
  }

  if (syncStatus === 'syncing') {
    return (
      <span className="inline-flex items-center gap-2 text-xs font-medium text-[#1D4ED8]">
        <span className="h-2 w-2 shrink-0 rounded-full bg-[#1D4ED8]" />
        <span>Menyimpan...</span>
      </span>
    );
  }

  if (syncStatus === 'error') {
    return (
      <button
        type="button"
        onClick={() => syncManager.flushSyncQueue()}
        className="inline-flex items-center gap-2 text-xs font-medium text-[#B91C1C] hover:underline"
      >
        <span className="h-2 w-2 shrink-0 rounded-full bg-[#B91C1C]" />
        <span>Gagal — coba lagi</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => syncManager.flushSyncQueue()}
      title="Klik untuk sinkronisasi ulang"
      className="inline-flex items-center gap-2 text-xs text-[#475569] hover:text-[#17202A]"
    >
      <span className="h-2 w-2 shrink-0 rounded-full bg-[#166534]" />
      <span>{compact ? 'Tersimpan' : 'Tersimpan di server'}</span>
    </button>
  );
}
