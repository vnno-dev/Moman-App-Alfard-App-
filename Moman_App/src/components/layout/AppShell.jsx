import { NavLink, Link, Outlet, useLocation } from 'react-router-dom';
import {
  PlusCircle,
  List,
  BarChart3,
  Settings,
  Wallet,
} from 'lucide-react';
import { useAuthStore } from '../../stores/useAuthStore';
import { SyncBadge } from './SyncBadge';

const NAV_ITEMS = [
  { to: '/catat', label: 'Catat', icon: PlusCircle },
  { to: '/riwayat', label: 'Riwayat', icon: List },
  { to: '/analisis', label: 'Analisis', icon: BarChart3 },
  { to: '/pengaturan', label: 'Pengaturan', icon: Settings },
];

export function AppShell() {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const location = useLocation();

  const currentNav = NAV_ITEMS.find((item) => location.pathname.startsWith(item.to));

  return (
    <div className="min-h-screen bg-[#F4F6F8] text-[#17202A] md:flex">
      {/* Sidebar Desktop (>= 768px) */}
      <aside className="hidden md:sticky md:top-0 md:flex md:h-screen md:w-56 md:shrink-0 md:flex-col md:border-r md:border-[#D5DCE4] md:bg-white">
        <div className="border-b border-[#E6EBF0] px-4 py-4">
          <Link to="/catat" className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded bg-[#1E3A5F] text-white">
              <Wallet className="h-4 w-4" strokeWidth={2} />
            </div>
            <div>
              <p className="text-[15px] font-semibold leading-tight text-[#17202A]">
                Moman
              </p>
              <p className="text-[11px] text-[#64748B]">Catatan Keuangan</p>
            </div>
          </Link>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex h-9 items-center gap-2.5 rounded-md px-3 text-sm font-medium transition-colors duration-150 ${
                    isActive
                      ? 'border-l-2 border-[#1E3A5F] bg-[#EAF0F6] text-[#1E3A5F]'
                      : 'text-[#475569] hover:bg-[#EEF1F4] hover:text-[#17202A]'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-[#E6EBF0] p-4">
          <SyncBadge />

          {isAuthenticated && user ? (
            <Link
              to="/pengaturan"
              className="block rounded-md border border-[#E6EBF0] bg-[#F4F6F8] px-3 py-2 transition-colors duration-150 hover:border-[#D5DCE4]"
            >
              <p className="truncate text-xs font-semibold text-[#17202A]">{user.name}</p>
              <p className="truncate text-[11px] text-[#64748B]">{user.email}</p>
            </Link>
          ) : (
            <Link
              to="/login"
              className="flex h-9 items-center justify-center rounded-md bg-[#1E3A5F] px-3 text-xs font-medium text-white transition-colors duration-150 hover:bg-[#162C49]"
            >
              Masuk
            </Link>
          )}
        </div>
      </aside>

      {/* Area Konten Utama */}
      <div className="flex min-w-0 flex-1 flex-col pb-20 md:pb-6">
        {/* Top Bar Mobile (< 768px) */}
        <header className="sticky top-0 z-30 flex h-12 items-center justify-between border-b border-[#D5DCE4] bg-white px-4 md:hidden">
          <Link to="/catat" className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded bg-[#1E3A5F] text-white">
              <Wallet className="h-3.5 w-3.5" strokeWidth={2} />
            </div>
            <span className="text-sm font-semibold text-[#17202A]">
              Moman{currentNav ? ` · ${currentNav.label}` : ''}
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <SyncBadge compact />
            {!isAuthenticated && (
              <Link
                to="/login"
                className="text-xs font-medium text-[#1D4ED8] hover:underline"
              >
                Masuk
              </Link>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </div>

      {/* Bottom Navigation Mobile (< 768px) */}
      <nav className="fixed inset-x-0 bottom-0 z-40 grid h-14 grid-cols-4 border-t border-[#D5DCE4] bg-white md:hidden">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors duration-150 ${
                  isActive
                    ? 'border-t-2 border-[#1E3A5F] text-[#1E3A5F]'
                    : 'border-t-2 border-transparent text-[#475569]'
                }`
              }
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
