import { Suspense, lazy, useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AppShell } from "./components/layout/AppShell";
import { ToastContainer } from "./components/ui/ToastContainer";
import { authClient } from "./lib/authClient";
import { ensureLocalDefaultCategories } from "./lib/db";
import { dataRepository } from "./services/dataRepository";
import { syncManager } from "./services/syncManager";
import { useAppStore } from "./stores/useAppStore";
import { useAuthStore } from "./stores/useAuthStore";

const CatatPage = lazy(() =>
  import("./pages/CatatPage").then((m) => ({ default: m.CatatPage })),
);
const RiwayatPage = lazy(() =>
  import("./pages/RiwayatPage").then((m) => ({ default: m.RiwayatPage })),
);
const AnalisisPage = lazy(() =>
  import("./pages/AnalisisPage").then((m) => ({ default: m.AnalisisPage })),
);
const PengaturanPage = lazy(() =>
  import("./pages/PengaturanPage").then((m) => ({ default: m.PengaturanPage })),
);
const LoginPage = lazy(() =>
  import("./pages/LoginPage").then((m) => ({ default: m.LoginPage })),
);
const RegisterPage = lazy(() =>
  import("./pages/RegisterPage").then((m) => ({ default: m.RegisterPage })),
);
const ResetPasswordPage = lazy(() =>
  import("./pages/ResetPasswordPage").then((m) => ({
    default: m.ResetPasswordPage,
  })),
);
const OtpPage = lazy(() =>
  import("./pages/OtpPage").then((m) => ({ default: m.OtpPage })),
);

function RouteFallback() {
  return (
    <div className="flex min-h-[240px] items-center justify-center text-sm text-ink-muted">
      Memuat halaman...
    </div>
  );
}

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

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      active = false;
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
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
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/otp" element={<OtpPage />} />

            <Route element={<AppShell />}>
              <Route path="/" element={<Navigate to="/catat" replace />} />
              <Route path="/catat" element={<CatatPage />} />
              <Route path="/riwayat" element={<RiwayatPage />} />
              <Route path="/analisis" element={<AnalisisPage />} />
              <Route path="/pengaturan" element={<PengaturanPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/catat" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
