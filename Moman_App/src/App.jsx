import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppShell } from './components/layout/AppShell';
import { ToastContainer } from './components/ui/ToastContainer';
import { authClient } from './lib/authClient';
import { ensureLocalDefaultCategories } from './lib/db';
import { AnalisisPage } from './pages/AnalisisPage';
import { CatatPage } from './pages/CatatPage';
import { LoginPage } from './pages/LoginPage';
import { PengaturanPage } from './pages/PengaturanPage';
import { RegisterPage } from './pages/RegisterPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { RiwayatPage } from './pages/RiwayatPage';
import { dataRepository } from './services/dataRepository';
import { syncManager } from './services/syncManager';
import { useAppStore } from './stores/useAppStore';
import { useAuthStore } from './stores/useAuthStore';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function AppBootstrap() {
  const setOnline = useAppStore((s) => s.setOnline);
  const setUser = useAuthStore((s) => s.setUser);
  const clearAuth = useAuthStore((s) => s.clearAuth);

  useEffect(() => {
    let active = true;

    async function init() {
      await ensureLocalDefaultCategories();
      await dataRepository.refreshPendingCount();

      try {
        const sessionRes = await authClient.getSession();
        if (!active) return;

        if (sessionRes?.data?.user) {
          setUser(sessionRes.data.user);
          if (navigator.onLine) {
            await syncManager.flushSyncQueue();
            queryClient.invalidateQueries();
          }
        } else {
          clearAuth();
        }
      } catch {
        if (active) clearAuth();
      }
    }

    init();

    const handleOnline = async () => {
      setOnline(true);
      await syncManager.flushSyncQueue();
      queryClient.invalidateQueries();
    };

    const handleOffline = () => {
      setOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      active = false;
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [setOnline, setUser, clearAuth]);

  return null;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppBootstrap />
        <ToastContainer />
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          <Route element={<AppShell />}>
            <Route path="/" element={<Navigate to="/catat" replace />} />
            <Route path="/catat" element={<CatatPage />} />
            <Route path="/riwayat" element={<RiwayatPage />} />
            <Route path="/analisis" element={<AnalisisPage />} />
            <Route path="/pengaturan" element={<PengaturanPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/catat" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
