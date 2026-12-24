import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { BoncosAlertCard } from '../components/budgets/BoncosAlertCard';
import { CategoryDonutChart } from '../components/charts/CategoryDonutChart';
import { DailyTrendChart } from '../components/charts/DailyTrendChart';
import { IncomeExpenseBarChart } from '../components/charts/IncomeExpenseBarChart';
import { Card } from '../components/ui/Card';
import {
  formatBulanTahun,
  formatRupiah,
  getCurrentMonthString,
  shiftMonthString,
} from '../lib/format';
import { dataRepository } from '../services/dataRepository';

export function AnalisisPage() {
  const currentMonth = getCurrentMonthString();
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const prevMonth = shiftMonthString(selectedMonth, -1);

  const { data, isLoading } = useQuery({
    queryKey: ['analytics', 'monthly', selectedMonth],
    queryFn: () => dataRepository.getMonthlyAnalytics(selectedMonth),
  });

  const { data: prevData } = useQuery({
    queryKey: ['analytics', 'monthly', prevMonth],
    queryFn: () => dataRepository.getMonthlyAnalytics(prevMonth),
  });

  const totalIncome = data?.totalIncome || 0;
  const totalExpense = data?.totalExpense || 0;
  const balance = data?.balance || 0;
  const expenseRatio = data?.expenseRatio || 0;
  const boncosStatus = data?.boncosStatus || 'safe';

  const prevExpense = prevData?.totalExpense || 0;
  const expenseDeltaPct =
    prevExpense > 0 ? Math.round(((totalExpense - prevExpense) / prevExpense) * 100) : null;
  const topCategory = data?.categoryBreakdown?.[0] || null;

  return (
    <div className="space-y-4">
      {/* Header + Pemilih Bulan */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold text-ink">
            Analisis & Rekap Bulanan
          </h1>
          <p className="text-xs text-ink-muted">
            Rekap uang masuk dan keluar per bulan.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {selectedMonth !== currentMonth && (
            <button
              type="button"
              onClick={() => setSelectedMonth(currentMonth)}
              className="rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-brand-link transition-colors hover:bg-subtle"
            >
              Bulan ini
            </button>
          )}
          <div className="inline-flex items-center justify-between gap-1 rounded-md border border-line bg-surface p-1">
            <button
              type="button"
              onClick={() => setSelectedMonth((m) => shiftMonthString(m, -1))}
              aria-label="Bulan Sebelumnya"
              className="flex h-8 w-8 items-center justify-center rounded border border-transparent text-ink-secondary transition-colors duration-150 hover:border-line hover:bg-subtle hover:text-ink"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="min-w-[136px] text-center text-sm font-semibold capitalize text-ink">
              {formatBulanTahun(selectedMonth)}
            </span>
            <button
              type="button"
              onClick={() => setSelectedMonth((m) => shiftMonthString(m, 1))}
              aria-label="Bulan Berikutnya"
              className="flex h-8 w-8 items-center justify-center rounded border border-transparent text-ink-secondary transition-colors duration-150 hover:border-line hover:bg-subtle hover:text-ink"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Strip Ringkasan Bulanan Menyatu */}
      <div className="grid grid-cols-1 divide-y divide-line-muted overflow-hidden rounded-lg border border-line bg-surface sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="space-y-1 p-4">
          <p className="text-xs font-medium text-ink-secondary">Total Pemasukan</p>
          <p className="text-xl font-semibold tabular-nums text-income md:text-2xl">
            {formatRupiah(totalIncome)}
          </p>
          <p className="text-xs text-ink-muted">Uang masuk bulan terpilih</p>
        </div>

        <div className="space-y-1 p-4">
          <p className="text-xs font-medium text-ink-secondary">Total Pengeluaran</p>
          <p className="text-xl font-semibold tabular-nums text-expense md:text-2xl">
            {formatRupiah(totalExpense)}
          </p>
          <p className="text-xs tabular-nums text-ink-muted">
            {totalIncome > 0
              ? `${expenseRatio}% dari pemasukan terpakai`
              : totalExpense > 0
                ? 'Belum ada pemasukan tercatat'
                : 'Belum ada pengeluaran'}
            {expenseDeltaPct !== null && (
              <span>
                {' '}
                ({expenseDeltaPct > 0
                  ? `naik ${expenseDeltaPct}%`
                  : expenseDeltaPct < 0
                    ? `turun ${Math.abs(expenseDeltaPct)}%`
                    : 'sama'}{' '}
                vs bulan lalu)
              </span>
            )}
          </p>
        </div>

        <div className="space-y-1 p-4">
          <p className="text-xs font-medium text-ink-secondary">Arus Kas Bersih</p>
          <p
            className={`text-xl font-semibold tabular-nums md:text-2xl ${
              balance < 0 ? 'text-expense' : balance > 0 ? 'text-income' : 'text-ink'
            }`}
          >
            {balance > 0 ? '+' : ''}
            {formatRupiah(balance)}
          </p>
          <p className="text-xs text-ink-muted">
            {balance < 0 ? 'Defisit bulan ini (keluar > masuk)' : 'Selisih masuk dikurangi keluar'}
          </p>
        </div>
      </div>

      {/* Kartu Peringatan Boncos (hanya muncul bila >= 80% atau > 100%) */}
      {!isLoading && (
        <BoncosAlertCard
          boncosStatus={boncosStatus}
          expenseRatio={expenseRatio}
          totalIncome={totalIncome}
          totalExpense={totalExpense}
        />
      )}

      {!isLoading && topCategory && (
        <div className="rounded-md border border-line bg-surface px-4 py-2.5 text-xs text-ink-secondary">
          Pos pengeluaran terbesar bulan ini:{' '}
          <span className="font-semibold text-ink">{topCategory.name}</span> sebesar{' '}
          <span className="font-semibold tabular-nums text-ink">
            {formatRupiah(topCategory.total)}
          </span>{' '}
          ({topCategory.percentage}% dari total pengeluaran).
        </div>
      )}

      {/* Grafik Recharts */}
      {isLoading ? (
        <Card className="py-10 text-center text-sm text-ink-muted">
          Memuat data analisis...
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <IncomeExpenseBarChart
                income={data?.comparison?.income || 0}
                expense={data?.comparison?.expense || 0}
              />
            </div>
            <div className="lg:col-span-7">
              <CategoryDonutChart data={data?.categoryBreakdown || []} />
            </div>
          </div>
          <DailyTrendChart data={data?.dailyTrend || []} />
        </div>
      )}
    </div>
  );
}
