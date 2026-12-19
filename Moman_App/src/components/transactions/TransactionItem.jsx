import { CategoryIcon } from '../../lib/categoryIcons';
import { formatRupiah } from '../../lib/format';

export function TransactionItem({ transaction, onClick, compact = false }) {
  const category = transaction.category || {
    name: 'Lainnya',
    icon: 'ellipsis',
    color: '#475569',
  };
  const isIncome = transaction.type === 'income';

  return (
    <button
      type="button"
      onClick={() => onClick?.(transaction)}
      className={`flex w-full items-center justify-between gap-3 border-b border-[#E6EBF0] text-left transition-colors duration-150 last:border-b-0 hover:bg-[#F8FAFC] ${
        compact ? 'px-0 py-2' : 'px-4 py-2.5'
      }`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-[#E6EBF0] bg-[#F8FAFC]">
          <CategoryIcon name={category.icon} color={category.color} className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-medium text-[#17202A]">
              {category.name}
            </p>
            {transaction.syncPending && (
              <span className="rounded border border-[#EDD08B] bg-[#FEF7E6] px-1.5 py-0.5 text-[10px] font-medium text-[#92400E]">
                Menunggu
              </span>
            )}
          </div>
          {transaction.note && (
            <p className="truncate text-xs text-[#64748B]">{transaction.note}</p>
          )}
        </div>
      </div>

      <span
        className={`shrink-0 text-right text-sm font-medium tabular-nums ${
          isIncome ? 'text-[#166534]' : 'text-[#B91C1C]'
        }`}
      >
        {isIncome ? '+' : '-'}
        {formatRupiah(transaction.amount)}
      </span>
    </button>
  );
}
