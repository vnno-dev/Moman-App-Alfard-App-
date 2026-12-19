import { create } from 'zustand';

const GUEST_BANNER_KEY = 'moman_guest_banner_dismissed';

export const useAppStore = create((set) => ({
  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  syncStatus: typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'synced',
  pendingCount: 0,
  lastSyncedAt: null,
  guestBannerDismissed:
    typeof localStorage !== 'undefined'
      ? localStorage.getItem(GUEST_BANNER_KEY) === '1'
      : false,
  toasts: [],

  setOnline: (isOnline) =>
    set((state) => ({
      isOnline,
      syncStatus: !isOnline
        ? 'offline'
        : state.pendingCount > 0
          ? 'syncing'
          : 'synced',
    })),

  setSyncState: (patch) => set((state) => ({ ...state, ...patch })),

  dismissGuestBanner: () => {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(GUEST_BANNER_KEY, '1');
    }
    set({ guestBannerDismissed: true });
  },

  showToast: (message, variant = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((state) => ({
      toasts: [...state.toasts, { id, message, variant }],
    }));
    setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((item) => item.id !== id),
      }));
    }, 3500);
  },

  dismissToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((item) => item.id !== id),
    })),
}));
