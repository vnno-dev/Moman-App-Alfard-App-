import { useEffect, useRef, useState } from "react";
import {
  NavLink,
  Link,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  PlusCircle,
  List,
  BarChart3,
  Settings,
  UserCog,
  Wallet,
  LogOut,
} from "lucide-react";
import { authClient } from "../../lib/authClient";
import { clearUserSyncedCache } from "../../lib/db";
import { useAppStore } from "../../stores/useAppStore";
import { useAuthStore } from "../../stores/useAuthStore";
import { SyncBadge } from "./SyncBadge";

const NAV_ITEMS = [
  { to: "/catat", label: "Catat", icon: PlusCircle },
  { to: "/riwayat", label: "Riwayat", icon: List },
  { to: "/analisis", label: "Analisis", icon: BarChart3 },
  { to: "/pengaturan", label: "Pengaturan", icon: Settings },
];

function AccountGearMenu({ user, placement = "bottom", onLogout }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return undefined;
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const positionClass =
    placement === "top"
      ? "bottom-full left-0 mb-2 w-full min-w-[208px]"
      : "right-0 top-full mt-2 w-56";

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Menu akun dan keluar"
        aria-expanded={open}
        aria-haspopup="menu"
        className={`flex items-center justify-center rounded-lg border transition-colors duration-150 ${
          placement === "top"
            ? "h-9 w-9 border-line bg-canvas text-ink-secondary hover:bg-subtle hover:text-ink"
            : "h-8 w-8 border-line bg-surface text-ink-secondary hover:bg-subtle hover:text-ink"
        }`}
      >
        <Settings className="h-4 w-4" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          className={`absolute z-50 overflow-hidden rounded-xl border border-line bg-surface shadow-lg ${positionClass}`}
        >
          <div className="border-b border-line-muted bg-canvas px-3.5 py-2.5">
            <p className="truncate text-xs font-semibold text-ink">
              {user.name}
            </p>
            <p className="truncate text-[11px] text-ink-muted">{user.email}</p>
          </div>

          <div className="p-1.5">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                navigate("/pengaturan");
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-ink transition-colors hover:bg-subtle"
            >
              <UserCog
                className="h-4 w-4 text-ink-secondary"
                aria-hidden="true"
              />
              <span>Pengaturan Akun</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onLogout();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-expense transition-colors hover:bg-expense-soft"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function AppShell() {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const showToast = useAppStore((s) => s.showToast);
  const queryClient = useQueryClient();
  const location = useLocation();

  const visibleNavItems = isAuthenticated
    ? NAV_ITEMS.filter((item) => item.to !== "/pengaturan")
    : NAV_ITEMS;
  const currentNav = visibleNavItems.find((item) =>
    location.pathname.startsWith(item.to),
  );

  const handleLogout = async () => {
    try {
      await authClient.signOut();
    } finally {
      clearAuth();
      await clearUserSyncedCache();
      queryClient.clear();
      showToast("Anda telah keluar dari akun.");
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-ink md:flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70] focus:rounded-md focus:bg-brand focus:px-3 focus:py-2 focus:text-xs focus:font-medium focus:text-white"
      >
        Lewati ke konten utama
      </a>

      {/* Sidebar Desktop (>= 768px) */}
      <aside className="hidden md:sticky md:top-0 md:flex md:h-screen md:w-60 md:shrink-0 md:flex-col md:border-r md:border-line md:bg-surface">
        <div className="border-b border-line-muted px-4 py-4">
          <Link to="/catat" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-white shadow-sm">
              <Wallet className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </div>
            <div>
              <p className="font-display text-base font-bold leading-tight tracking-tight text-ink">
                Moman
              </p>
              <p className="text-[11px] font-medium text-ink-muted">
                Catatan Keuangan
              </p>
            </div>
          </Link>
        </div>

        <nav aria-label="Navigasi utama" className="flex-1 space-y-1 p-3">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex h-10 items-center gap-2.5 rounded-lg px-3 text-sm font-medium transition-colors duration-150 ${
                    isActive
                      ? "bg-brand text-white shadow-sm"
                      : "text-ink-secondary hover:bg-subtle hover:text-ink"
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-line-muted p-4">
          <SyncBadge />

          {isAuthenticated && user ? (
            <div className="flex items-center gap-2 rounded-xl border border-line-muted bg-canvas p-2">
              <div className="min-w-0 flex-1 px-1">
                <p className="truncate text-xs font-semibold text-ink">
                  {user.name}
                </p>
                <p className="truncate text-[11px] text-ink-muted">
                  {user.email}
                </p>
              </div>
              <AccountGearMenu
                user={user}
                placement="top"
                onLogout={handleLogout}
              />
            </div>
          ) : (
            <Link
              to="/login"
              className="flex h-9 items-center justify-center rounded-lg bg-brand px-3 text-xs font-semibold text-white transition-colors duration-150 hover:bg-brand-hover"
            >
              Masuk / Daftar
            </Link>
          )}
        </div>
      </aside>

      {/* Area Konten Utama */}
      <div className="flex min-w-0 flex-1 flex-col pb-20 md:pb-6">
        {/* Top Bar Mobile (< 768px) */}
        <header className="sticky top-0 z-30 flex h-13 items-center justify-between border-b border-line bg-surface/95 px-4 py-2 backdrop-blur-sm md:hidden">
          <Link to="/catat" className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand text-white">
              <Wallet
                className="h-3.5 w-3.5"
                strokeWidth={2}
                aria-hidden="true"
              />
            </div>
            <span className="font-display text-sm font-bold text-ink">
              {currentNav ? `Moman — ${currentNav.label}` : "Moman"}
            </span>
          </Link>

          <div className="flex items-center gap-2.5">
            <SyncBadge compact />
            {isAuthenticated && user ? (
              <AccountGearMenu
                user={user}
                placement="bottom"
                onLogout={handleLogout}
              />
            ) : (
              <Link
                to="/login"
                className="rounded-md bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand transition-colors hover:bg-brand-line/30"
              >
                Masuk
              </Link>
            )}
          </div>
        </header>

        <main
          id="main-content"
          className="mx-auto w-full max-w-5xl flex-1 p-4 md:p-6"
        >
          <Outlet />
        </main>
      </div>

      {/* Bottom Navigation Mobile (< 768px) */}
      <nav
        aria-label="Navigasi bawah"
        className={`fixed inset-x-0 bottom-0 z-40 grid h-14 border-t border-line bg-surface md:hidden ${
          visibleNavItems.length === 3 ? "grid-cols-3" : "grid-cols-4"
        }`}
      >
        {visibleNavItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors duration-150 ${
                  isActive
                    ? "border-t-2 border-brand text-brand"
                    : "border-t-2 border-transparent text-ink-secondary"
                }`
              }
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
