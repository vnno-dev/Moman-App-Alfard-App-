import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BudgetProgressCard } from '../components/budgets/BudgetProgressCard';
import { CategoryManagerModal } from '../components/categories/CategoryManagerModal';
import { QuickAddForm } from '../components/transactions/QuickAddForm';
import { TransactionDetailModal } from '../components/transactions/TransactionDetailModal';
import { TransactionItem } from '../components/transactions/TransactionItem';
import { Card } from '../components/ui/Card';
import {
  formatRupiah,
  getCurrentMonthString,
  getTodayDateString,
} from '../lib/format';
import { dataRepository } from '../services/dataRepository';
import { useAppStore } from '../stores/useAppStore';
import { useAuthStore } from '../stores/useAuthStore';

export function CatatPage() {
  const queryClient = useQueryClient();
  const showToast = useAppStore((s) => s.showToast);
  const guestBannerDismissed = useAppStore((s) => s.guestBannerDismissed);
  const dismissGuestBanner = useAppStore((s) => s.dismissGuestBanner);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const [selectedTx, setSelectedTx] = useState(null);
  const [catModalOpen, setCatModalOpen] = useState(false);

  const today = getTodayDateString();
  const currentMonth = getCurrentMonthString();

  const { data: categories = [] } = useQuery({
    queryKey: ['categories', 'all'],
    queryFn: () => dataRepository.listCategories({ includeArchived: true }),
  });

  const { data: txData } = useQuery({
    queryKey: ['transactions', 'all'],
    queryFn: () => dataRepository.listTransactions(),
  });

  const { data: budgets = [] } = useQuery({
    queryKey: ['budgets'],
    queryFn: () => dataRepository.listBudgets(),
  });

  const {
    allTransactions,
    todayTransactions,
    todayExpense,
    monthIncome,
    monthExpense,
    monthNetCashFlow,
    recordedBalance,
    sevenDayExpense,
    topExpenseCategories,
  } = useMemo(() => {
    const all = txData?.items || [];
    const todayItems = all.filter(
      (item) => String(item.transactionDate).slice(0, 10) === today
    );
    const tExpense = todayItems
      .filter((t) => t.type === 'expense')
      .reduce((acc, t) => acc + Number(t.amount), 0);

    const monthItems = all.filter(
      (t) => String(t.transactionDate).slice(0, 7) === currentMonth
    );
    const mExpense = monthItems
      .filter((t) => t.type === 'expense')
      .reduce((acc, t) => acc + Number(t.amount), 0);
    const mIncome = monthItems
      .filter((t) => t.type === 'income')
      .reduce((acc, t) => acc + Number(t.amount), 0);

    const sevenDaysDate = new Date();
    sevenDaysDate.setDate(sevenDaysDate.getDate() - 6);
    const sevenDaysStart = `${sevenDaysDate.getFullYear()}-${String(sevenDaysDate.getMonth() + 1).padStart(2, '0')}-${String(sevenDaysDate.getDate()).padStart(2, '0')}`;

    let total7d = 0;
    let totalAllIncome = 0;
    let totalAllExpense = 0;
    for (const tx of all) {
      const amt = Number(tx.amount) || 0;
      const d = String(tx.transactionDate).slice(0, 10);
      if (tx.type === 'income') {
        totalAllIncome += amt;
      } else {
        totalAllExpense += amt;
        if (d >= sevenDaysStart && d <= today) {
          total7d += amt;
        }
      }
    }

    const catMap = new Map(categories.map((c) => [c.id, c]));
    const catTotals = new Map();
    for (const tx of monthItems) {
      if (tx.type !== 'expense') continue;
      catTotals.set(tx.categoryId, (catTotals.get(tx.categoryId) || 0) + Number(tx.amount));
    }
    const topCats = Array.from(catTotals.entries())
      .map(([id, total]) => {
        const cat = catMap.get(id);
        return {
          id,
          name: cat?.name || 'Lainnya',
          color: cat?.color || '#64748B',
          total,
          pct: mExpense > 0 ? Math.round((total / mExpense) * 100) : 0,
        };
      })
      .sort((a, b) => b.total - a.total)
      .slice(0, 3);

    return {
      allTransactions: all,
      todayTransactions: todayItems,
      todayExpense: tExpense,
      monthIncome: mIncome,
      monthExpense: mExpense,
      monthNetCashFlow: mIncome - mExpense,
      recordedBalance: totalAllIncome - totalAllExpense,
      sevenDayExpense: total7d,
      topExpenseCategories: topCats,
    };
  }, [txData, categories, today, currentMonth]);

  const invalidateFinanceQueries = () => {
    queryClient.invalidateQueries({ queryKey: ['transactions'] });
    queryClient.invalidateQueries({ queryKey: ['analytics'] });
    queryClient.invalidateQueries({ queryKey: ['categories'] });
  };

  const createMutation = useMutation({
    mutationFn: (payload) => dataRepository.createTransaction(payload),
    onSuccess: (created) => {
      invalidateFinanceQueries();
      showToast(
        `${created.type === 'expense' ? 'Pengeluaran' : 'Pemasukan'} ${formatRupiah(created.amount)} disimpan.`
      );
    },
    onError: (err) => {
      showToast(err.message || 'Gagal mencatat transaksi.', 'error');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ tx, payload }) =>
      dataRepository.updateTransaction(tx.clientId || tx.id, payload),
    onSuccess: () => {
      invalidateFinanceQueries();
      setSelectedTx(null);
      showToast('Transaksi diperbarui.');
    },
    onError: (err) => {
      showToast(err.message || 'Gagal memperbarui transaksi.', 'error');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (tx) => dataRepository.deleteTransaction(tx.clientId || tx.id),
    onSuccess: () => {
      invalidateFinanceQueries();
      setSelectedTx(null);
      showToast('Transaksi dihapus.');
    },
    onError: (err) => {
      showToast(err.message || 'Gagal menghapus transaksi.', 'error');
    },
  });

  const remainingTodayCount = Math.max(0, todayTransactions.length - 5);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-xl font-semibold text-ink">Catat Transaksi</h1>
        <p className="text-xs text-ink-muted">
          Input cepat pemasukan dan pengeluaran harian.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Kolom Kiri: Form Catat */}
        <div className="lg:col-span-7">
          <QuickAddForm
            categories={categories}
            isSubmitting={createMutation.isPending}
            onSubmit={(payload) => createMutation.mutateAsync(payload)}
            onManageCategories={() => setCatModalOpen(true)}
          />
        </div>

        {/* Kolom Kanan: Ringkasan & Daftar Hari Ini */}
        <div className="space-y-4 lg:col-span-5">
          <Card className="overflow-hidden p-0 md:p-0">
            <div className="bg-brand px-4 py-4 text-white md:px-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-white/75">
                  Arus Kas Bulan Ini
                </p>
                <Link
                  to="/riwayat"
                  className="text-xs font-medium text-white/90 underline-offset-2 hover:text-white hover:underline"
                >
                  Lihat semua
                </Link>
              </div>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums tracking-tight text-white">
                {monthNetCashFlow > 0 ? '+' : ''}
                {formatRupiah(monthNetCashFlow)}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-3 border-t border-white/15 pt-3 text-xs">
                <div>
                  <p className="text-[11px] text-white/70">Masuk Bulan Ini</p>
                  <p className="font-semibold tabular-nums text-[#A7F3D0]">
                    +{formatRupiah(monthIncome)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-white/70">Keluar Bulan Ini</p>
                  <p className="font-semibold tabular-nums text-[#FECACA]">
                    -{formatRupiah(monthExpense)}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-4 p-4 md:p-5">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-expense-line bg-expense-soft p-3">
                  <p className="text-[11px] font-medium text-ink-secondary">Keluar Hari Ini</p>
                  <p className="mt-0.5 font-display text-base font-bold tabular-nums text-expense">
                    {formatRupiah(todayExpense)}
                  </p>
                </div>

                <div className="rounded-lg border border-line bg-canvas p-3">
                  <p className="text-[11px] font-medium text-ink-secondary">Saldo Tercatat</p>
                  <p
                    className={`mt-0.5 font-display text-base font-bold tabular-nums ${
                      recordedBalance < 0 ? 'text-expense' : 'text-ink'
                    }`}
                  >
                    {formatRupiah(recordedBalance)}
                  </p>
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-semibold text-ink-secondary">
                  Transaksi Terakhir Hari Ini
                </p>
                {todayTransactions.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-line px-3 py-5 text-center text-xs text-ink-muted">
                    Belum ada transaksi hari ini. Pilih nominal di form untuk mulai mencatat.
                  </p>
                ) : (
                  <>
                    <div className="border-t border-line-muted">
                      {todayTransactions.slice(0, 5).map((tx) => (
                        <TransactionItem
                          key={tx.clientId || tx.id}
                          transaction={tx}
                          onClick={setSelectedTx}
                          compact
                        />
                      ))}
                    </div>
                    {remainingTodayCount > 0 && (
                      <Link
                        to="/riwayat"
                        className="block pt-1 text-center text-xs font-medium text-brand-link hover:underline"
                      >
                        Lihat {remainingTodayCount} transaksi hari ini lainnya
                      </Link>
                    )}
                  </>
                )}
              </div>
            </div>
          </Card>

          <BudgetProgressCard
            budgets={budgets}
            todayExpense={todayExpense}
            monthExpense={monthExpense}
            currentMonth={currentMonth}
          />

          {topExpenseCategories.length > 0 && (
            <Card className="space-y-3">
              <div className="flex items-center justify-between border-b border-line-muted pb-2">
                <h2 className="text-sm font-semibold text-ink">
                  Pos Pengeluaran Terbesar
                </h2>
                <Link
                  to="/analisis"
                  className="text-xs font-medium text-brand-link hover:underline"
                >
                  Analisis lengkap
                </Link>
              </div>

              <div className="space-y-2.5">
                {topExpenseCategories.map((cat) => (
                  <div key={cat.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-ink">{cat.name}</span>
                      <span className="tabular-nums text-ink-secondary">
                        {formatRupiah(cat.total)} ({cat.pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-sm bg-subtle">
                      <div
                        className="h-full"
                        style={{
                          width: `${Math.min(cat.pct, 100)}%`,
                          backgroundColor: cat.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <p className="border-t border-line-muted pt-2 text-[11px] tabular-nums text-ink-muted">
                Total keluar 7 hari terakhir: {formatRupiah(sevenDayExpense)}
              </p>
            </Card>
          )}

          {!isAuthenticated && !guestBannerDismissed && allTransactions.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-brand-line bg-brand-soft px-3 py-2.5 text-xs text-ink">
              <p className="flex-1 leading-relaxed">
                Data masih tersimpan di browser ini dan bisa hilang jika cache dihapus. Buat akun untuk sinkronisasi ke server.
              </p>
              <div className="flex shrink-0 items-center gap-3 font-medium">
                <Link to="/register" className="text-brand-link hover:underline">
                  Daftar
                </Link>
                <button
                  type="button"
                  onClick={dismissGuestBanner}
                  className="text-ink-secondary hover:text-ink"
                >
                  Tutup
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <TransactionDetailModal
        transaction={selectedTx}
        categories={categories}
        isOpen={Boolean(selectedTx)}
        onClose={() => setSelectedTx(null)}
        isSaving={updateMutation.isPending}
        isDeleting={deleteMutation.isPending}
        onSave={(tx, payload) => updateMutation.mutateAsync({ tx, payload })}
        onDelete={(tx) => deleteMutation.mutateAsync(tx)}
      />

      <CategoryManagerModal
        isOpen={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        categories={categories}
        onCreateCategory={async (payload) => {
          await dataRepository.createCategory(payload);
          invalidateFinanceQueries();
          showToast('Kategori baru ditambahkan.');
        }}
        onUpdateCategory={async (id, payload) => {
          await dataRepository.updateCategory(id, payload);
          invalidateFinanceQueries();
          showToast('Kategori diperbarui.');
        }}
      />
    </div>
  );
}
