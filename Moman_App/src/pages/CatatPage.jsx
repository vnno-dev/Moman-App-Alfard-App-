import { useState } from 'react';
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

  const allTransactions = txData?.items || [];
  const todayTransactions = allTransactions.filter(
    (item) => String(item.transactionDate).slice(0, 10) === today
  );

  const todayExpense = todayTransactions
    .filter((t) => t.type === 'expense')
    .reduce((acc, t) => acc + Number(t.amount), 0);

  const monthTransactions = allTransactions.filter(
    (t) => String(t.transactionDate).slice(0, 7) === currentMonth
  );
  const monthExpense = monthTransactions
    .filter((t) => t.type === 'expense')
    .reduce((acc, t) => acc + Number(t.amount), 0);
  const monthIncome = monthTransactions
    .filter((t) => t.type === 'income')
    .reduce((acc, t) => acc + Number(t.amount), 0);
  const monthBalance = monthIncome - monthExpense;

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

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-xl font-semibold text-[#17202A]">Catat Transaksi</h1>
        <p className="text-xs text-[#64748B]">
          Catat pemasukan dan pengeluaran harian.
        </p>
      </div>

      {/* Strip Ringkasan Kompak Mobile (< lg) */}
      <div className="grid grid-cols-2 gap-3 lg:hidden">
        <div className="rounded-lg border border-[#D5DCE4] bg-white px-3.5 py-2.5">
          <p className="text-xs font-medium text-[#475569]">Keluar Hari Ini</p>
          <p className="mt-0.5 text-base font-semibold tabular-nums text-[#B91C1C]">
            {formatRupiah(todayExpense)}
          </p>
        </div>
        <div className="rounded-lg border border-[#D5DCE4] bg-white px-3.5 py-2.5">
          <p className="text-xs font-medium text-[#475569]">Sisa Bulan Ini</p>
          <p
            className={`mt-0.5 text-base font-semibold tabular-nums ${
              monthBalance < 0 ? 'text-[#B91C1C]' : 'text-[#17202A]'
            }`}
          >
            {formatRupiah(monthBalance)}
          </p>
        </div>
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
          <Card className="space-y-4">
            <div className="flex items-center justify-between border-b border-[#E6EBF0] pb-2.5">
              <h2 className="text-sm font-semibold text-[#17202A]">
                Ringkasan Hari Ini & Bulan Ini
              </h2>
              <Link
                to="/riwayat"
                className="text-xs font-medium text-[#1D4ED8] hover:underline"
              >
                Lihat semua
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-md border border-[#F2C6C6] bg-[#FDF2F2] p-3">
                <p className="text-xs font-medium text-[#475569]">Keluar Hari Ini</p>
                <p className="mt-1 text-lg font-semibold tabular-nums text-[#B91C1C]">
                  {formatRupiah(todayExpense)}
                </p>
              </div>

              <div className="rounded-md border border-[#D5DCE4] bg-[#F4F6F8] p-3">
                <p className="text-xs font-medium text-[#475569]">Sisa Bulan Ini</p>
                <p
                  className={`mt-1 text-lg font-semibold tabular-nums ${
                    monthBalance < 0 ? 'text-[#B91C1C]' : 'text-[#17202A]'
                  }`}
                >
                  {formatRupiah(monthBalance)}
                </p>
              </div>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-medium text-[#475569]">
                Transaksi Terakhir Hari Ini
              </p>
              {todayTransactions.length === 0 ? (
                <p className="rounded-md border border-dashed border-[#D5DCE4] px-3 py-5 text-center text-xs text-[#64748B]">
                  Belum ada transaksi tercatat hari ini.
                </p>
              ) : (
                <div className="border-t border-[#E6EBF0]">
                  {todayTransactions.slice(0, 5).map((tx) => (
                    <TransactionItem
                      key={tx.clientId || tx.id}
                      transaction={tx}
                      onClick={setSelectedTx}
                      compact
                    />
                  ))}
                </div>
              )}
            </div>
          </Card>

          <BudgetProgressCard
            budgets={budgets}
            todayExpense={todayExpense}
            monthExpense={monthExpense}
            currentMonth={currentMonth}
          />

          {!isAuthenticated && !guestBannerDismissed && allTransactions.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#9CB4CE] bg-[#EAF0F6] p-3 text-xs text-[#17202A]">
              <p className="flex-1 leading-relaxed">
                Catatan masih tersimpan di browser ini. Buat akun agar aman kalau ganti HP.
              </p>
              <div className="flex shrink-0 items-center gap-3 font-medium">
                <Link to="/register" className="text-[#1D4ED8] hover:underline">
                  Daftar
                </Link>
                <button
                  type="button"
                  onClick={dismissGuestBanner}
                  className="text-[#475569] hover:text-[#17202A]"
                >
                  Nanti saja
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
