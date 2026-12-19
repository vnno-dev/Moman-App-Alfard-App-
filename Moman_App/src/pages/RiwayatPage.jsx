import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { CategoryManagerModal } from '../components/categories/CategoryManagerModal';
import { TransactionDetailModal } from '../components/transactions/TransactionDetailModal';
import { TransactionItem } from '../components/transactions/TransactionItem';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { formatRupiah, formatTanggalIndonesia } from '../lib/format';
import { dataRepository } from '../services/dataRepository';
import { useAppStore } from '../stores/useAppStore';

export function RiwayatPage() {
  const queryClient = useQueryClient();
  const showToast = useAppStore((s) => s.showToast);

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [selectedTx, setSelectedTx] = useState(null);
  const [catModalOpen, setCatModalOpen] = useState(false);

  const filters = {
    search,
    type: typeFilter || undefined,
    categoryId: categoryId || undefined,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
  };

  const { data: categories = [] } = useQuery({
    queryKey: ['categories', 'all'],
    queryFn: () => dataRepository.listCategories({ includeArchived: true }),
  });

  const { data: txData, isLoading } = useQuery({
    queryKey: ['transactions', 'history', filters],
    queryFn: () => dataRepository.listTransactions(filters),
  });

  const transactions = useMemo(() => txData?.items || [], [txData]);

  const groupedByDate = useMemo(() => {
    const groups = new Map();
    for (const item of transactions) {
      const dateKey = String(item.transactionDate).slice(0, 10);
      if (!groups.has(dateKey)) {
        groups.set(dateKey, {
          date: dateKey,
          items: [],
          totalExpense: 0,
          totalIncome: 0,
        });
      }
      const group = groups.get(dateKey);
      group.items.push(item);
      if (item.type === 'expense') group.totalExpense += Number(item.amount);
      if (item.type === 'income') group.totalIncome += Number(item.amount);
    }
    return Array.from(groups.values());
  }, [transactions]);

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['transactions'] });
    queryClient.invalidateQueries({ queryKey: ['analytics'] });
    queryClient.invalidateQueries({ queryKey: ['categories'] });
  };

  const updateMutation = useMutation({
    mutationFn: ({ tx, payload }) =>
      dataRepository.updateTransaction(tx.clientId || tx.id, payload),
    onSuccess: () => {
      invalidateAll();
      setSelectedTx(null);
      showToast('Transaksi diperbarui.');
    },
    onError: (err) => showToast(err.message || 'Gagal memperbarui transaksi.', 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: (tx) => dataRepository.deleteTransaction(tx.clientId || tx.id),
    onSuccess: () => {
      invalidateAll();
      setSelectedTx(null);
      showToast('Transaksi dihapus.');
    },
    onError: (err) => showToast(err.message || 'Gagal menghapus transaksi.', 'error'),
  });

  const resetFilters = () => {
    setSearch('');
    setTypeFilter('');
    setCategoryId('');
    setStartDate('');
    setEndDate('');
  };

  const hasActiveFilter = Boolean(
    search || typeFilter || categoryId || startDate || endDate
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold text-[#17202A]">Riwayat Transaksi</h1>
          <p className="text-xs text-[#64748B]">
            Catatan uang masuk dan keluar dikelompokkan per tanggal.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={() => setCatModalOpen(true)}>
          Kelola Kategori
        </Button>
      </div>

      {/* Bar Filter Datar */}
      <Card className="p-3 md:p-4">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari catatan atau kategori..."
              className="h-10 w-full rounded-md border border-[#D5DCE4] bg-white pl-9 pr-3 text-sm text-[#17202A] placeholder:text-[#64748B] focus:border-[#1E3A5F] focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter jenis transaksi"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="h-10 w-full rounded-md border border-[#D5DCE4] bg-white px-3 text-sm text-[#17202A] focus:border-[#1E3A5F] focus:outline-none"
          >
            <option value="">Semua Jenis</option>
            <option value="expense">Pengeluaran</option>
            <option value="income">Pemasukan</option>
          </select>

          <select
            aria-label="Filter kategori"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="h-10 w-full rounded-md border border-[#D5DCE4] bg-white px-3 text-sm text-[#17202A] focus:border-[#1E3A5F] focus:outline-none"
          >
            <option value="">Semua Kategori</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <input
            aria-label="Dari tanggal"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="h-10 w-full rounded-md border border-[#D5DCE4] bg-white px-3 text-sm text-[#17202A] focus:border-[#1E3A5F] focus:outline-none"
          />

          <div className="flex items-center gap-2">
            <input
              aria-label="Sampai tanggal"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="h-10 w-full rounded-md border border-[#D5DCE4] bg-white px-3 text-sm text-[#17202A] focus:border-[#1E3A5F] focus:outline-none"
            />
            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="shrink-0 text-xs font-medium text-[#1D4ED8] hover:underline"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </Card>

      {/* Buku Kas / Daftar Transaksi */}
      {isLoading ? (
        <Card className="py-10 text-center text-sm text-[#64748B]">
          Memuat riwayat transaksi...
        </Card>
      ) : groupedByDate.length === 0 ? (
        <Card className="py-10 text-center">
          <p className="text-sm font-medium text-[#17202A]">
            {hasActiveFilter
              ? 'Tidak ada transaksi yang cocok dengan filter.'
              : 'Belum ada transaksi di bulan ini.'}
          </p>
        </Card>
      ) : (
        <div className="overflow-hidden rounded-lg border border-[#D5DCE4] bg-white">
          {groupedByDate.map((group) => (
            <div key={group.date}>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D5DCE4] bg-[#EEF1F4] px-4 py-2">
                <h2 className="text-xs font-semibold text-[#475569]">
                  {formatTanggalIndonesia(group.date)}
                </h2>
                <div className="flex items-center gap-3 text-xs font-semibold tabular-nums">
                  {group.totalIncome > 0 && (
                    <span className="text-[#166534]">
                      +{formatRupiah(group.totalIncome)}
                    </span>
                  )}
                  {group.totalExpense > 0 && (
                    <span className="text-[#B91C1C]">
                      -{formatRupiah(group.totalExpense)}
                    </span>
                  )}
                </div>
              </div>

              <div>
                {group.items.map((tx) => (
                  <TransactionItem
                    key={tx.clientId || tx.id}
                    transaction={tx}
                    onClick={setSelectedTx}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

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
          invalidateAll();
          showToast('Kategori baru ditambahkan.');
        }}
        onUpdateCategory={async (id, payload) => {
          await dataRepository.updateCategory(id, payload);
          invalidateAll();
          showToast('Kategori diperbarui.');
        }}
      />
    </div>
  );
}
