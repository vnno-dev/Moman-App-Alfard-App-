import { X } from 'lucide-react';
import { useAppStore } from '../../stores/useAppStore';

export function ToastContainer() {
  const toasts = useAppStore((s) => s.toasts);
  const dismissToast = useAppStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed right-4 top-4 z-[60] flex max-w-sm flex-col gap-2">
      {toasts.map((toast) => {
        const borderAccent =
          toast.variant === 'error'
            ? 'border-l-4 border-l-[#B91C1C]'
            : toast.variant === 'warning'
              ? 'border-l-4 border-l-[#92400E]'
              : 'border-l-4 border-l-[#166534]';

        return (
          <div
            key={toast.id}
            className={`flex items-center gap-2.5 rounded-md border border-[#D5DCE4] bg-white px-3.5 py-2.5 text-sm font-medium text-[#17202A] shadow-md ${borderAccent}`}
          >
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Tutup notifikasi"
              className="rounded p-0.5 text-[#64748B] transition-colors duration-150 hover:bg-[#EEF1F4] hover:text-[#17202A]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
