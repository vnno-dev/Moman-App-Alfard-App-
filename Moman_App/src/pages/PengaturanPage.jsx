import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CategoryManagerModal } from '../components/categories/CategoryManagerModal';
import { SyncBadge } from '../components/layout/SyncBadge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { CurrencyInput } from '../components/ui/CurrencyInput';
import { Input } from '../components/ui/Input';
import { authClient } from '../lib/authClient';
import { CategoryIcon } from '../lib/categoryIcons';
import { clearUserSyncedCache } from '../lib/db';
import {
  formatRupiah,
  getCurrentMonthString,
  getTodayDateString,
} from '../lib/format';
import { dataRepository } from '../services/dataRepository';
import { syncManager } from '../services/syncManager';
import { useAppStore } from '../stores/useAppStore';
import { useAuthStore } from '../stores/useAuthStore';

export function PengaturanPage() {
  const queryClient = useQueryClient();
  const showToast = useAppStore((s) => s.showToast);
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const clearAuth = useAuthStore((s) => s.clearAuth);

  // Profil
  const [nameDraft, setNameDraft] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const displayName = nameDraft ?? (user?.name || '');

  // Kategori Modal
  const [catModalOpen, setCatModalOpen] = useState(false);

  // Batas Pengeluaran
  const [budgetPeriod, setBudgetPeriod] = useState('monthly');
  const [budgetAmount, setBudgetAmount] = useState(0);
  const [budgetScope, setBudgetScope] = useState('recurring');
  const [budgetMonth, setBudgetMonth] = useState(getCurrentMonthString);

  // Ekspor CSV
  const currentMonth = getCurrentMonthString();
  const [exportStartDate, setExportStartDate] = useState(`${currentMonth}-01`);
  const [exportEndDate, setExportEndDate] = useState(getTodayDateString);
  const [exporting, setExporting] = useState(false);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories', 'all'],
    queryFn: () => dataRepository.listCategories({ includeArchived: true }),
  });

  const { data: budgets = [] } = useQuery({
    queryKey: ['budgets'],
    queryFn: () => dataRepository.listBudgets(),
  });

  const { data: txData } = useQuery({
    queryKey: ['transactions', 'all'],
    queryFn: () => dataRepository.listTransactions(),
  });

  const allTransactions = txData?.items || [];
  const todayStr = getTodayDateString();
  const todayExpense = allTransactions
    .filter((t) => t.type === 'expense' && String(t.transactionDate).slice(0, 10) === todayStr)
    .reduce((sum, t) => sum + Number(t.amount), 0);
  const monthExpense = allTransactions
    .filter((t) => t.type === 'expense' && String(t.transactionDate).slice(0, 7) === currentMonth)
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const saveBudgetMutation = useMutation({
    mutationFn: (payload) => dataRepository.saveBudget(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      setBudgetAmount(0);
      showToast('Batas pengeluaran disimpan.');
    },
    onError: (err) => showToast(err.message || 'Gagal menyimpan batas.', 'error'),
  });

  const toggleBudgetMutation = useMutation({
    mutationFn: ({ id, isActive }) => dataRepository.toggleBudget(id, isActive),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      showToast('Status batas pengeluaran diperbarui.');
    },
  });

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!displayName.trim() || displayName.trim().length < 2) {
      showToast('Nama tampilan minimal 2 karakter.', 'error');
      return;
    }
    setSavingProfile(true);
    try {
      await dataRepository.updateProfile(displayName.trim());
      setNameDraft(null);
      showToast('Profil diperbarui.');
    } catch (err) {
      showToast(err.message || 'Gagal memperbarui profil.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleLogout = async () => {
    try {
      await authClient.signOut();
    } finally {
      clearAuth();
      await clearUserSyncedCache();
      queryClient.clear();
      showToast('Anda telah keluar dari akun.');
    }
  };

  const handleSaveBudget = async (e) => {
    e.preventDefault();
    if (!budgetAmount || budgetAmount <= 0) {
      showToast('Masukkan nominal batas pengeluaran lebih dari Rp0.', 'error');
      return;
    }
    await saveBudgetMutation.mutateAsync({
      period: budgetPeriod,
      amount: budgetAmount,
      month: budgetScope === 'specific' ? budgetMonth : null,
      isActive: true,
    });
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      await dataRepository.exportTransactionsCsv({
        startDate: exportStartDate,
        endDate: exportEndDate,
      });
      showToast('File CSV berhasil diunduh.');
    } catch (err) {
      showToast(err.message || 'Gagal mengekspor CSV.', 'error');
    } finally {
      setExporting(false);
    }
  };

  const customCategories = categories.filter((c) => !c.isDefault);

  return (
    <div className="max-w-2xl space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-[#17202A]">Pengaturan</h1>
        <p className="text-xs text-[#64748B]">
          Kelola akun, kategori transaksi, batas pengeluaran, dan ekspor CSV.
        </p>
      </div>

      {/* 1. Akun & Profil */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6EBF0] pb-2.5">
          <h2 className="text-sm font-semibold text-[#17202A]">Akun & Profil</h2>
          <SyncBadge />
        </div>

        {isAuthenticated && user ? (
          <form onSubmit={handleSaveProfile} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                id="profile-name"
                label="Nama Tampilan"
                value={displayName}
                onChange={(e) => setNameDraft(e.target.value)}
              />
              <Input
                id="profile-email"
                label="Email Akun"
                value={user.email}
                disabled
                className="bg-[#F4F6F8] text-[#64748B]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button type="submit" size="sm" loading={savingProfile}>
                Simpan Perubahan
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => syncManager.flushSyncQueue()}
              >
                Sinkronkan Sekarang
              </Button>
              <Button
                type="button"
                variant="danger-outline"
                size="sm"
                onClick={handleLogout}
              >
                Keluar
              </Button>
            </div>
          </form>
        ) : (
          <div className="flex flex-col justify-between gap-3 rounded-md border border-[#D5DCE4] bg-[#F4F6F8] p-3.5 sm:flex-row sm:items-center">
            <div className="space-y-0.5">
              <p className="text-sm font-medium text-[#17202A]">
                Mode Tamu (Tersimpan di browser)
              </p>
              <p className="text-xs text-[#475569]">
                Masuk atau buat akun untuk menyimpan data di server dan sinkronisasi antar
                perangkat.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Link to="/login">
                <Button variant="outline" size="sm">
                  Masuk
                </Button>
              </Link>
              <Link to="/register">
                <Button size="sm">Daftar</Button>
              </Link>
            </div>
          </div>
        )}
      </Card>

      {/* 2. Kategori Transaksi */}
      <Card className="space-y-3">
        <div className="flex items-center justify-between border-b border-[#E6EBF0] pb-2.5">
          <div>
            <h2 className="text-sm font-semibold text-[#17202A]">Kategori Transaksi</h2>
            <p className="text-xs text-[#64748B]">
              Tambah kategori buatan sendiri atau arsipkan yang tidak dipakai.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => setCatModalOpen(true)}>
            Tambah Kategori
          </Button>
        </div>

        <div className="overflow-hidden rounded-md border border-[#E6EBF0]">
          {customCategories.length === 0 ? (
            <p className="px-3 py-3 text-xs text-[#64748B]">
              Saat ini menggunakan {categories.length} kategori bawaan sistem.
            </p>
          ) : (
            customCategories.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between border-b border-[#E6EBF0] px-3 py-2 text-xs last:border-b-0"
              >
                <div className="flex items-center gap-2">
                  <CategoryIcon name={cat.icon} color={cat.color} className="h-4 w-4" />
                  <span className="font-medium text-[#17202A]">
                    {cat.name}
                    {cat.isArchived ? ' (Diarsipkan)' : ''}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setCatModalOpen(true)}
                    className="font-medium text-[#1D4ED8] hover:underline"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await dataRepository.updateCategory(cat.id, {
                        isArchived: !cat.isArchived,
                      });
                      queryClient.invalidateQueries({ queryKey: ['categories'] });
                      showToast('Status kategori diperbarui.');
                    }}
                    className="font-medium text-[#475569] hover:text-[#17202A] hover:underline"
                  >
                    {cat.isArchived ? 'Aktifkan' : 'Arsipkan'}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>

      {/* 3. Batas Pengeluaran */}
      <Card className="space-y-4">
        <div className="border-b border-[#E6EBF0] pb-2.5">
          <h2 className="text-sm font-semibold text-[#17202A]">Batas Pengeluaran</h2>
          <p className="text-xs text-[#64748B]">
            Atur batas harian atau bulanan untuk memantau pengeluaran.
          </p>
        </div>

        <form onSubmit={handleSaveBudget} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <label htmlFor="budget-period" className="block text-xs font-medium text-[#475569]">
                Periode
              </label>
              <select
                id="budget-period"
                value={budgetPeriod}
                onChange={(e) => setBudgetPeriod(e.target.value)}
                className="h-10 w-full rounded-md border border-[#D5DCE4] bg-white px-3 text-sm text-[#17202A] focus:border-[#1E3A5F] focus:outline-none"
              >
                <option value="daily">Harian</option>
                <option value="monthly">Bulanan</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="budget-scope" className="block text-xs font-medium text-[#475569]">
                Berlaku
              </label>
              <select
                id="budget-scope"
                value={budgetScope}
                onChange={(e) => setBudgetScope(e.target.value)}
                className="h-10 w-full rounded-md border border-[#D5DCE4] bg-white px-3 text-sm text-[#17202A] focus:border-[#1E3A5F] focus:outline-none"
              >
                <option value="recurring">Setiap Bulan</option>
                <option value="specific">Bulan Tertentu</option>
              </select>
            </div>

            {budgetScope === 'specific' && (
              <Input
                id="budget-month"
                label="Bulan (YYYY-MM)"
                type="month"
                value={budgetMonth}
                onChange={(e) => setBudgetMonth(e.target.value)}
              />
            )}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <CurrencyInput
                id="budget-amount"
                label="Nominal Batas Belanja"
                value={budgetAmount}
                onChange={setBudgetAmount}
                size="md"
              />
            </div>
            <Button type="submit" loading={saveBudgetMutation.isPending}>
              Simpan Batas
            </Button>
          </div>
        </form>

        {budgets.length > 0 && (
          <div className="overflow-hidden rounded-md border border-[#E6EBF0]">
            {budgets.map((b) => {
              const spent = b.period === 'daily' ? todayExpense : monthExpense;
              const pct = b.amount > 0 ? Math.round((spent / Number(b.amount)) * 100) : 0;
              return (
                <div
                  key={b.id}
                  className="flex items-center justify-between gap-3 border-b border-[#E6EBF0] px-3 py-2.5 last:border-b-0"
                >
                  <div>
                    <p className="text-sm font-medium tabular-nums text-[#17202A]">
                      {b.period === 'daily' ? 'Harian' : 'Bulanan'} · {formatRupiah(b.amount)}
                    </p>
                    <p className="text-xs tabular-nums text-[#64748B]">
                      {b.month ? `Bulan ${b.month}` : 'Berulang tiap bulan'} · Terpakai {pct}%
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      toggleBudgetMutation.mutate({ id: b.id, isActive: !b.isActive })
                    }
                    className={`rounded border px-2.5 py-1 text-xs font-medium transition-colors duration-150 ${
                      b.isActive
                        ? 'border-[#B8DFC0] bg-[#ECF7EE] text-[#166534]'
                        : 'border-[#D5DCE4] bg-[#EEF1F4] text-[#475569]'
                    }`}
                  >
                    {b.isActive ? 'Aktif' : 'Nonaktif'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* 4. Ekspor Data (CSV) */}
      <Card className="space-y-4">
        <div className="border-b border-[#E6EBF0] pb-2.5">
          <h2 className="text-sm font-semibold text-[#17202A]">Ekspor Data (CSV)</h2>
          <p className="text-xs text-[#64748B]">
            Unduh catatan transaksi dalam format CSV (UTF-8 BOM) untuk dibuka di Excel.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-end">
          <Input
            id="export-start"
            label="Dari Tanggal"
            type="date"
            value={exportStartDate}
            onChange={(e) => setExportStartDate(e.target.value)}
          />
          <Input
            id="export-end"
            label="Sampai Tanggal"
            type="date"
            value={exportEndDate}
            onChange={(e) => setExportEndDate(e.target.value)}
          />
          <Button variant="outline" onClick={handleExportCsv} loading={exporting}>
            Unduh CSV
          </Button>
        </div>
      </Card>

      <CategoryManagerModal
        isOpen={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        categories={categories}
        onCreateCategory={async (payload) => {
          await dataRepository.createCategory(payload);
          queryClient.invalidateQueries({ queryKey: ['categories'] });
          showToast('Kategori baru ditambahkan.');
        }}
        onUpdateCategory={async (id, payload) => {
          await dataRepository.updateCategory(id, payload);
          queryClient.invalidateQueries({ queryKey: ['categories'] });
          showToast('Kategori diperbarui.');
        }}
      />
    </div>
  );
}
