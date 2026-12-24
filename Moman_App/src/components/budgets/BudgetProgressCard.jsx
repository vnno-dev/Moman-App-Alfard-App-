import { formatRupiah } from '../../lib/format';
import { Card } from '../ui/Card';

export function BudgetProgressCard({ budgets = [], todayExpense = 0, monthExpense = 0, currentMonth }) {
  const activeDaily = budgets.find(
    (b) => b.isActive && b.period === 'daily' && (!b.month || b.month === currentMonth)
  );
  const activeMonthly = budgets.find(
    (b) => b.isActive && b.period === 'monthly' && (!b.month || b.month === currentMonth)
  );

  const items = [];
  if (activeDaily) {
    items.push({
      id: activeDaily.id,
      label: 'Batas Belanja Harian',
      spent: todayExpense,
      limit: Number(activeDaily.amount),
    });
  }
  if (activeMonthly) {
    items.push({
      id: activeMonthly.id,
      label: 'Batas Belanja Bulanan',
      spent: monthExpense,
      limit: Number(activeMonthly.amount),
    });
  }

  if (items.length === 0) return null;

  return (
    <Card className="space-y-3">
      <h3 className="border-b border-line-muted pb-2 text-sm font-semibold text-ink">
        Pantauan Batas Pengeluaran
      </h3>

      <div className="space-y-3">
        {items.map((item) => {
          const pct = item.limit > 0 ? Math.round((item.spent / item.limit) * 100) : 0;
          const isOver = pct > 100;
          const isWarning = pct >= 80 && pct <= 100;

          const barColor = isOver
            ? 'bg-expense'
            : isWarning
              ? 'bg-[#B45309]'
              : 'bg-brand';

          const statusText = isOver
            ? 'Melewati batas'
            : isWarning
              ? 'Mendekati batas'
              : 'Aman';

          return (
            <div key={item.id} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-ink">{item.label}</span>
                <span
                  className={`font-semibold tabular-nums ${
                    isOver
                      ? 'text-expense'
                      : isWarning
                        ? 'text-warn'
                        : 'text-income'
                  }`}
                >
                  {statusText} ({pct}%)
                </span>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-sm bg-subtle">
                <div
                  className={`h-full ${barColor}`}
                  style={{ width: `${Math.min(pct, 100)}%` }}
                />
              </div>

              <div className="flex flex-wrap justify-between gap-2 text-[11px] tabular-nums text-ink-muted">
                <span>
                  Terpakai {formatRupiah(item.spent)} / {formatRupiah(item.limit)}
                </span>
                <span className={isOver ? 'font-medium text-expense' : 'font-medium text-ink-secondary'}>
                  {isOver
                    ? `Melebihi ${formatRupiah(item.spent - item.limit)}`
                    : `Sisa batas ${formatRupiah(item.limit - item.spent)}`}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
