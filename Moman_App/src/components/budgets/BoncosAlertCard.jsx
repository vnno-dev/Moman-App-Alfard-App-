import { formatRupiah } from '../../lib/format';

export function BoncosAlertCard({ boncosStatus, expenseRatio, totalIncome, totalExpense }) {
  if (boncosStatus === 'safe' || (totalExpense === 0 && totalIncome === 0)) {
    return null;
  }

  const isDanger = boncosStatus === 'danger';
  const excess = Math.max(0, totalExpense - totalIncome);
  const progressPct = Math.min(Math.round(expenseRatio || 0), 100);

  if (isDanger) {
    return (
      <div className="space-y-2 rounded-md border border-[#E5A4A4] border-l-4 border-l-[#991B1B] bg-[#FDECEC] p-4 text-[#991B1B]">
        <p className="text-sm font-semibold">
          Boncos. Pengeluaran melebihi pemasukan sebesar {formatRupiah(excess)}.
        </p>
        <div className="h-2 w-full overflow-hidden rounded-sm bg-black/10">
          <div className="h-full bg-[#991B1B]" style={{ width: '100%' }} />
        </div>
        <p className="text-xs tabular-nums text-[#7F1D1D]">
          Pengeluaran {formatRupiah(totalExpense)} dibanding pemasukan {formatRupiah(totalIncome)}.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2 rounded-md border border-[#EDD08B] border-l-4 border-l-[#92400E] bg-[#FEF7E6] p-4 text-[#92400E]">
      <p className="text-sm font-semibold">
        Hati-hati, pengeluaran sudah {expenseRatio}% dari pemasukan bulan ini.
      </p>
      <div className="h-2 w-full overflow-hidden rounded-sm bg-black/10">
        <div className="h-full bg-[#92400E]" style={{ width: `${progressPct}%` }} />
      </div>
      <p className="text-xs tabular-nums text-[#78350F]">
        Terpakai {formatRupiah(totalExpense)} dari pemasukan {formatRupiah(totalIncome)}.
      </p>
    </div>
  );
}
