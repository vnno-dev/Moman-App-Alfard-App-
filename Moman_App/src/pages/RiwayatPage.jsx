import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { CategoryManagerModal } from '../components/categories/CategoryManagerModal';
import { TransactionDetailModal } from '../components/transactions/TransactionDetailModal';
import { TransactionItem } from '../components/transactions/TransactionItem';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import {
  formatRupiah,
  formatTanggalIndonesia,
  getCurrentMonthString,
  getTodayDateString,
} from '../lib/format';
import { dataRepository } from '../services/dataRepository';
import { useAppStore } from '../stores/useAppStore';

function getDaysAgoDateString(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function RiwayatPage() {
  const queryClient = useQueryClient();
  const showToast = useAppStore((s) => s.showToast);

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortBy, setSortBy] = useState('date-desc');
  const [visibleLimit, setVisibleLimit] = useState(30);
  const [exporting, setExporting] = useState(false);

  const [selectedTx, setSelectedTx] = useState(null);
  const [catModalOpen, setCatModalOpen] = useState(false);

  const today = getTodayDateString();
  const sevenDaysAgo = getDaysAgoDateString(6);
  const monthStart = `${getCurrentMonthString()}-01`;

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

  const rawTransactions = useMemo(() => txData?.items || [], [txData]);

  const sortedTransactions = useMemo(() => {
    const list = [...rawTransactions];
    if (sortBy === 'date-asc') {
      list.sort((a, b) =>
        String(a.transactionDate).localeCompare(String(b.transactionDate))
      );
    } else if (sortBy === 'amount-desc') {
      list.sort((a, b) => Number(b.amount) - Number(a.amount));
    } else if (sortBy === 'amount-asc') {
      list.sort((a, b) => Number(a.amount) - Number(b.amount));
    }
    return list;
  }, [rawTransactions, sortBy]);

  const visibleTransactions = useMemo(
    () => sortedTransactions.slice(0, visibleLimit),
    [sortedTransactions, visibleLimit]
  );

  const { groupedByDate, summary } = useMemo(() => {
    const groups = new Map();
    let totalIncome = 0;
    let totalExpense = 0;

    for (const item of sortedTransactions) {
      const amt = Number(item.amount) || 0;
      if (item.type === 'expense') totalExpense += amt;
      if (item.type === 'income') totalIncome += amt;
    }

    for (const item of visibleTransactions) {
      const amt = Number(item.amount) || 0;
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
      if (item.type === 'expense') group.totalExpense += amt;
      if (item.type === 'income') group.totalIncome += amt;
    }

    return {
      groupedByDate: Array.from(groups.values()),
      summary: {
        totalIncome,
        totalExpense,
        balance: totalIncome - totalExpense,
        count: sortedTransactions.length,
      },
    };
  }, [sortedTransactions, visibleTransactions]);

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

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      await dataRepository.exportTransactionsCsv({
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      showToast('File CSV berhasil diunduh.');
    } catch (err) {
      showToast(err.message || 'Gagal mengekspor CSV.', 'error');
    } finally {
      setExporting(false);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setTypeFilter('');
    setCategoryId('');
    setStartDate('');
    setEndDate('');
    setSortBy('date-desc');
    setVisibleLimit(30);
  };

  const applyDatePreset = (preset) => {
    if (preset === 'all') {
      setStartDate('');
      setEndDate('');
    } else if (preset === 'today') {
      setStartDate(today);
      setEndDate(today);
    } else if (preset === '7d') {
      setStartDate(sevenDaysAgo);
      setEndDate(today);
    } else if (preset === 'month') {
      setStartDate(monthStart);
      setEndDate(today);
    }
  };

  const activePreset = !startDate && !endDate
    ? 'all'
    : startDate === today && endDate === today
      ? 'today'
      : startDate === sevenDaysAgo && endDate === today
        ? '7d'
        : startDate === monthStart && endDate === today
          ? 'month'
          : 'custom';

  const hasActiveFilter = Boolean(
    search || typeFilter || categoryId || startDate || endDate
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold text-ink">Riwayat Transaksi</h1>
          <p className="text-xs text-ink-muted">
            Buku kas masuk dan keluar dikelompokkan per tanggal.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            loading={exporting}
            disabled={summary.count === 0}
          >
            Unduh CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => setCatModalOpen(true)}>
            Kelola Kategori
          </Button>
        </div>
      </div>

      {/* Bar Filter Datar + Preset Periode */}
      <Card className="space-y-3 p-3 md:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: 'Semua' },
              { id: 'today', label: 'Hari ini' },
              { id: '7d', label: '7 hari terakhir' },
              { id: 'month', label: 'Bulan ini' },
            ].map((preset) => (
              <button
                key={preset.id}
                type="button"
                aria-pressed={activePreset === preset.id}
                onClick={() => applyDatePreset(preset.id)}
                className={`rounded border px-2.5 py-1 text-xs font-medium transition-colors duration-150 ${
                  activePreset === preset.id
                    ? 'border-brand bg-brand-soft text-brand'
                    : 'border-line bg-surface text-ink-secondary hover:bg-subtle hover:text-ink'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Urutkan transaksi"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="h-9 rounded-md border border-line bg-surface px-2.5 text-xs text-ink focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/25"
            >
              <option value="date-desc">Terbaru</option>
              <option value="date-asc">Terlama</option>
              <option value="amount-desc">Nominal terbesar</option>
              <option value="amount-asc">Nominal terkecil</option>
            </select>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-medium text-brand-link hover:underline"
              >
                Reset filter
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
            <input
              type="text"
              aria-label="Cari catatan atau kategori"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari catatan atau kategori..."
              className="h-10 w-full rounded-md border border-line bg-surface pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/25"
            />
          </div>

          <select
            aria-label="Filter jenis transaksi"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="h-10 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/25"
          >
            <option value="">Semua Jenis</option>
            <option value="expense">Pengeluaran</option>
            <option value="income">Pemasukan</option>
          </select>

          <select
            aria-label="Filter kategori"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="h-10 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/25"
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
            className="h-10 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/25"
          />

          <input
            aria-label="Sampai tanggal"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="h-10 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/25"
          />
        </div>
      </Card>

      {/* Strip Ringkasan Hasil Filter */}
      {!isLoading && summary.count > 0 && (
        <div className="grid grid-cols-2 divide-x divide-y divide-line-muted overflow-hidden rounded-lg border border-line bg-surface sm:grid-cols-4 sm:divide-y-0">
          <div className="px-4 py-2.5">
            <p className="text-[11px] font-medium text-ink-muted">Transaksi</p>
            <p className="text-sm font-semibold tabular-nums text-ink">
              {summary.count} catatan
            </p>
          </div>
          <div className="px-4 py-2.5">
            <p className="text-[11px] font-medium text-ink-muted">Total Masuk</p>
            <p className="text-sm font-semibold tabular-nums text-income">
              {formatRupiah(summary.totalIncome)}
            </p>
          </div>
          <div className="px-4 py-2.5">
            <p className="text-[11px] font-medium text-ink-muted">Total Keluar</p>
            <p className="text-sm font-semibold tabular-nums text-expense">
              {formatRupiah(summary.totalExpense)}
            </p>
          </div>
          <div className="px-4 py-2.5">
            <p className="text-[11px] font-medium text-ink-muted">Arus Kas Bersih</p>
            <p
              className={`text-sm font-semibold tabular-nums ${
                summary.balance < 0 ? 'text-expense' : summary.balance > 0 ? 'text-income' : 'text-ink'
              }`}
            >
              {summary.balance > 0 ? '+' : ''}
              {formatRupiah(summary.balance)}
            </p>
          </div>
        </div>
      )}

      {/* Buku Kas / Daftar Transaksi */}
      {isLoading ? (
        <Card className="py-10 text-center text-sm text-ink-muted">
          Memuat riwayat transaksi...
        </Card>
      ) : groupedByDate.length === 0 ? (
        <Card className="space-y-3 py-10 text-center">
          <p className="text-sm font-medium text-ink">
            {hasActiveFilter
              ? 'Tidak ada transaksi yang cocok dengan filter.'
              : 'Belum ada transaksi tercatat.'}
          </p>
          {hasActiveFilter ? (
            <Button variant="outline" size="sm" onClick={resetFilters}>
              Reset Filter
            </Button>
          ) : (
            <Link to="/catat" className="inline-block">
              <Button size="sm">Catat Transaksi Pertama</Button>
            </Link>
          )}
        </Card>
      ) : (
        <div className="space-y-3">
          <div className="overflow-hidden rounded-lg border border-line bg-surface">
            {sortBy.startsWith('amount') ? (
              <div>
                {visibleTransactions.map((tx) => (
                  <TransactionItem
                    key={tx.clientId || tx.id}
                    transaction={tx}
                    onClick={setSelectedTx}
                  />
                ))}
              </div>
            ) : (
              groupedByDate.map((group) => (
                <div key={group.date}>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-subtle px-4 py-2">
                    <h2 className="text-xs font-semibold text-ink-secondary">
                      {formatTanggalIndonesia(group.date)}
                    </h2>
                    <div className="flex items-center gap-3 text-xs font-semibold tabular-nums">
                      {group.totalIncome > 0 && (
                        <span className="text-income">
                          +{formatRupiah(group.totalIncome)}
                        </span>
                      )}
                      {group.totalExpense > 0 && (
                        <span className="text-expense">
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
              ))
            )}
          </div>

          {sortedTransactions.length > visibleLimit && (
            <div className="flex justify-center">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setVisibleLimit((prev) => prev + 30)}
              >
                Tampilkan lebih banyak ({sortedTransactions.length - visibleLimit} tersisa)
              </Button>
            </div>
          )}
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
