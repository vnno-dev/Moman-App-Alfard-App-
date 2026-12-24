import { useState } from 'react';
import { CategoryIcon } from '../../lib/categoryIcons';
import { getTodayDateString } from '../../lib/format';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { CurrencyInput } from '../ui/CurrencyInput';

const QUICK_AMOUNTS = {
  expense: [
    { value: 10000, label: '10rb' },
    { value: 25000, label: '25rb' },
    { value: 50000, label: '50rb' },
    { value: 100000, label: '100rb' },
    { value: 250000, label: '250rb' },
  ],
  income: [
    { value: 100000, label: '100rb' },
    { value: 500000, label: '500rb' },
    { value: 1000000, label: '1jt' },
    { value: 2500000, label: '2,5jt' },
    { value: 5000000, label: '5jt' },
  ],
};

function getYesterdayDateString() {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function QuickAddForm({
  categories = [],
  onSubmit,
  isSubmitting = false,
  onManageCategories,
}) {
  const [type, setType] = useState('expense');
  const [amount, setAmount] = useState(0);
  const [categoryId, setCategoryId] = useState('');
  const [note, setNote] = useState('');
  const [transactionDate, setTransactionDate] = useState(getTodayDateString);
  const [error, setError] = useState('');

  const todayStr = getTodayDateString();
  const yesterdayStr = getYesterdayDateString();

  const filteredCategories = categories.filter(
    (c) => !c.isArchived && (c.type === type || c.type === 'both')
  );

  const effectiveCategoryId = filteredCategories.some((c) => c.id === categoryId)
    ? categoryId
    : filteredCategories[0]?.id || '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError('');

    if (!amount || amount <= 0) {
      setError('Masukkan nominal transaksi lebih dari Rp0.');
      return;
    }
    if (amount > 999_999_999_999) {
      setError('Nominal terlalu besar (maksimal Rp999.999.999.999).');
      return;
    }
    if (!effectiveCategoryId) {
      setError('Pilih salah satu kategori terlebih dahulu.');
      return;
    }

    await onSubmit({
      type,
      amount,
      categoryId: effectiveCategoryId,
      note,
      transactionDate: transactionDate || todayStr,
    });

    setAmount(0);
    setNote('');
  };

  return (
    <Card>
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Segmented Switch Datar */}
        <div
          role="tablist"
          aria-label="Jenis transaksi"
          className="grid grid-cols-2 gap-1.5 rounded-lg bg-subtle p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={type === 'expense'}
            onClick={() => setType('expense')}
            className={`h-9 rounded-md text-sm font-semibold transition-colors duration-150 ${
              type === 'expense'
                ? 'border border-expense-line bg-surface text-expense shadow-sm'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            Pengeluaran
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={type === 'income'}
            onClick={() => setType('income')}
            className={`h-9 rounded-md text-sm font-semibold transition-colors duration-150 ${
              type === 'income'
                ? 'border border-income-line bg-surface text-income shadow-sm'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            Pemasukan
          </button>
        </div>

        {/* Input Nominal + Pilihan Cepat */}
        <div className="space-y-2">
          <CurrencyInput
            label={type === 'expense' ? 'Nominal Pengeluaran' : 'Nominal Pemasukan'}
            value={amount}
            onChange={(val) => {
              setAmount(val);
              if (error) setError('');
            }}
            placeholder="0"
            error={error}
          />
          <div className="flex flex-wrap gap-1.5">
            {QUICK_AMOUNTS[type].map((item) => (
              <button
                key={item.value}
                type="button"
                aria-pressed={amount === item.value}
                onClick={() => {
                  setAmount(item.value);
                  if (error) setError('');
                }}
                className={`rounded border px-2.5 py-1.5 text-xs font-medium tabular-nums transition-colors duration-150 ${
                  amount === item.value
                    ? 'border-brand bg-brand-soft text-brand'
                    : 'border-line bg-subtle text-ink hover:bg-[#E2E8F0]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Grid Kategori */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-ink-secondary">Kategori</span>
            {onManageCategories && (
              <button
                type="button"
                onClick={onManageCategories}
                className="text-xs font-medium text-brand-link hover:underline"
              >
                Kelola kategori
              </button>
            )}
          </div>

          <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
            {filteredCategories.map((cat) => {
              const selected = cat.id === effectiveCategoryId;
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setCategoryId(cat.id)}
                  className={`flex flex-col items-center justify-center gap-1.5 rounded-md border p-2 text-center transition-colors duration-150 ${
                    selected
                      ? 'border-brand bg-brand-soft text-brand'
                      : 'border-line bg-surface text-ink-secondary hover:bg-[#F8FAFC]'
                  }`}
                >
                  <CategoryIcon
                    name={cat.icon}
                    color={selected ? '#1E3A5F' : cat.color}
                    className="h-[18px] w-[18px]"
                  />
                  <span className="line-clamp-1 text-[11px] font-medium">
                    {cat.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tanggal & Catatan */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label htmlFor="tx-date" className="block text-xs font-medium text-ink-secondary">
                Tanggal Transaksi
              </label>
              <div className="flex items-center gap-2 text-[11px] font-medium">
                <button
                  type="button"
                  onClick={() => setTransactionDate(todayStr)}
                  className={
                    transactionDate === todayStr
                      ? 'text-brand underline'
                      : 'text-ink-muted hover:text-ink'
                  }
                >
                  Hari ini
                </button>
                <button
                  type="button"
                  onClick={() => setTransactionDate(yesterdayStr)}
                  className={
                    transactionDate === yesterdayStr
                      ? 'text-brand underline'
                      : 'text-ink-muted hover:text-ink'
                  }
                >
                  Kemarin
                </button>
              </div>
            </div>
            <input
              id="tx-date"
              type="date"
              value={transactionDate}
              onChange={(e) => setTransactionDate(e.target.value)}
              className="h-10 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink transition-colors duration-150 focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/25"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="tx-note" className="block text-xs font-medium text-ink-secondary">
              Catatan (opsional)
            </label>
            <input
              id="tx-note"
              type="text"
              maxLength={300}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                type === 'expense' ? 'Mis. Makan siang' : 'Mis. Gaji bulanan'
              }
              className="h-10 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink placeholder:text-ink-muted transition-colors duration-150 focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/25"
            />
          </div>
        </div>

        <Button type="submit" size="lg" loading={isSubmitting} className="w-full">
          {type === 'expense' ? 'Simpan Pengeluaran' : 'Simpan Pemasukan'}
        </Button>
      </form>
    </Card>
  );
}
