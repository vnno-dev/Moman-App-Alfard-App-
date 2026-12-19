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

  const filteredCategories = categories.filter(
    (c) => !c.isArchived && (c.type === type || c.type === 'both')
  );

  const effectiveCategoryId = filteredCategories.some((c) => c.id === categoryId)
    ? categoryId
    : filteredCategories[0]?.id || '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!amount || amount <= 0) {
      setError('Masukkan nominal transaksi lebih dari Rp0.');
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
      transactionDate: transactionDate || getTodayDateString(),
    });

    setAmount(0);
    setNote('');
  };

  return (
    <Card>
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Segmented Switch Datar */}
        <div className="grid grid-cols-2 gap-1 rounded-md bg-[#EEF1F4] p-1">
          <button
            type="button"
            onClick={() => setType('expense')}
            className={`h-9 rounded text-sm font-medium transition-colors duration-150 ${
              type === 'expense'
                ? 'border border-[#D5DCE4] bg-white text-[#B91C1C]'
                : 'text-[#475569] hover:text-[#17202A]'
            }`}
          >
            Pengeluaran
          </button>
          <button
            type="button"
            onClick={() => setType('income')}
            className={`h-9 rounded text-sm font-medium transition-colors duration-150 ${
              type === 'income'
                ? 'border border-[#D5DCE4] bg-white text-[#166534]'
                : 'text-[#475569] hover:text-[#17202A]'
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
                onClick={() => {
                  setAmount(item.value);
                  if (error) setError('');
                }}
                className={`rounded border px-2.5 py-1.5 text-xs font-medium tabular-nums transition-colors duration-150 ${
                  amount === item.value
                    ? 'border-[#1E3A5F] bg-[#EAF0F6] text-[#1E3A5F]'
                    : 'border-[#D5DCE4] bg-[#EEF1F4] text-[#17202A] hover:bg-[#E2E8F0]'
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
            <span className="text-xs font-medium text-[#475569]">Kategori</span>
            {onManageCategories && (
              <button
                type="button"
                onClick={onManageCategories}
                className="text-xs font-medium text-[#1D4ED8] hover:underline"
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
                  onClick={() => setCategoryId(cat.id)}
                  className={`flex flex-col items-center justify-center gap-1.5 rounded-md border p-2 text-center transition-colors duration-150 ${
                    selected
                      ? 'border-[#1E3A5F] bg-[#EAF0F6] text-[#1E3A5F]'
                      : 'border-[#D5DCE4] bg-white text-[#475569] hover:bg-[#F8FAFC]'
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
            <label htmlFor="tx-date" className="block text-xs font-medium text-[#475569]">
              Tanggal Transaksi
            </label>
            <input
              id="tx-date"
              type="date"
              value={transactionDate}
              onChange={(e) => setTransactionDate(e.target.value)}
              className="h-10 w-full rounded-md border border-[#D5DCE4] bg-white px-3 text-sm text-[#17202A] transition-colors duration-150 focus:border-[#1E3A5F] focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="tx-note" className="block text-xs font-medium text-[#475569]">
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
              className="h-10 w-full rounded-md border border-[#D5DCE4] bg-white px-3 text-sm text-[#17202A] placeholder:text-[#64748B] transition-colors duration-150 focus:border-[#1E3A5F] focus:outline-none"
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
