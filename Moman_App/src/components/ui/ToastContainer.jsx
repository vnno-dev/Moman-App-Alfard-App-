import { X } from 'lucide-react';
import { useAppStore } from '../../stores/useAppStore';

export function ToastContainer() {
  const toasts = useAppStore((s) => s.toasts);
  const dismissToast = useAppStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 top-4 z-[60] flex max-w-sm flex-col gap-2"
    >
      {toasts.map((toast) => {
        const borderAccent =
          toast.variant === 'error'
            ? 'border-l-4 border-l-expense'
            : toast.variant === 'warning'
              ? 'border-l-4 border-l-warn'
              : 'border-l-4 border-l-income';

        return (
          <div
            key={toast.id}
            className={`flex items-center gap-2.5 rounded-md border border-line bg-surface px-3.5 py-2.5 text-sm font-medium text-ink shadow-md ${borderAccent}`}
          >
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Tutup notifikasi"
              className="rounded p-1 text-ink-muted transition-colors duration-150 hover:bg-subtle hover:text-ink"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
