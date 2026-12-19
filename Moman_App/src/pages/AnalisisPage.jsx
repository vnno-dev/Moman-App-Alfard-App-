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
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthString);

  const { data, isLoading } = useQuery({
    queryKey: ['analytics', 'monthly', selectedMonth],
    queryFn: () => dataRepository.getMonthlyAnalytics(selectedMonth),
  });

  const totalIncome = data?.totalIncome || 0;
  const totalExpense = data?.totalExpense || 0;
  const balance = data?.balance || 0;
  const expenseRatio = data?.expenseRatio || 0;
  const boncosStatus = data?.boncosStatus || 'safe';

  return (
    <div className="space-y-4">
      {/* Header + Pemilih Bulan */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold text-[#17202A]">
            Analisis & Rekap Bulanan
          </h1>
          <p className="text-xs text-[#64748B]">
            Rekap uang masuk dan keluar per bulan.
          </p>
        </div>

        <div className="inline-flex items-center justify-between gap-1 rounded-md border border-[#D5DCE4] bg-white p-1">
          <button
            type="button"
            onClick={() => setSelectedMonth((m) => shiftMonthString(m, -1))}
            aria-label="Bulan Sebelumnya"
            className="flex h-8 w-8 items-center justify-center rounded border border-transparent text-[#475569] transition-colors duration-150 hover:border-[#D5DCE4] hover:bg-[#EEF1F4] hover:text-[#17202A]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[136px] text-center text-sm font-semibold capitalize text-[#17202A]">
            {formatBulanTahun(selectedMonth)}
          </span>
          <button
            type="button"
            onClick={() => setSelectedMonth((m) => shiftMonthString(m, 1))}
            aria-label="Bulan Berikutnya"
            className="flex h-8 w-8 items-center justify-center rounded border border-transparent text-[#475569] transition-colors duration-150 hover:border-[#D5DCE4] hover:bg-[#EEF1F4] hover:text-[#17202A]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* 3 Kartu KPI Sejajar */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="space-y-1">
          <p className="text-xs font-medium text-[#475569]">Total Pemasukan</p>
          <p className="text-xl font-semibold tabular-nums text-[#166534] md:text-2xl">
            {formatRupiah(totalIncome)}
          </p>
          <p className="text-xs text-[#64748B]">Uang masuk bulan terpilih</p>
        </Card>

        <Card className="space-y-1">
          <p className="text-xs font-medium text-[#475569]">Total Pengeluaran</p>
          <p className="text-xl font-semibold tabular-nums text-[#B91C1C] md:text-2xl">
            {formatRupiah(totalExpense)}
          </p>
          <p className="text-xs tabular-nums text-[#64748B]">
            {totalIncome > 0
              ? `${expenseRatio}% dari pemasukan terpakai`
              : totalExpense > 0
                ? 'Belum ada pemasukan tercatat'
                : 'Belum ada pengeluaran'}
          </p>
        </Card>

        <Card className="space-y-1">
          <p className="text-xs font-medium text-[#475569]">Sisa Uang</p>
          <p
            className={`text-xl font-semibold tabular-nums md:text-2xl ${
              balance < 0 ? 'text-[#B91C1C]' : 'text-[#17202A]'
            }`}
          >
            {formatRupiah(balance)}
          </p>
          <p className="text-xs text-[#64748B]">
            {balance < 0 ? 'Defisit bulan ini' : 'Selisih masuk dan keluar'}
          </p>
        </Card>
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

      {/* Grafik Recharts */}
      {isLoading ? (
        <Card className="py-10 text-center text-sm text-[#64748B]">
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
