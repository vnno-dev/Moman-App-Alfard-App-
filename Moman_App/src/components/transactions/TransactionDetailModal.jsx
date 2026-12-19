import { useState } from 'react';
import { CategoryIcon } from '../../lib/categoryIcons';
import { formatRupiah } from '../../lib/format';
import { Button } from '../ui/Button';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { CurrencyInput } from '../ui/CurrencyInput';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';

function TransactionEditForm({
  transaction,
  categories,
  onClose,
  onSave,
  onRequestDelete,
  isSaving,
}) {
  const [type, setType] = useState(transaction.type);
  const [amount, setAmount] = useState(Number(transaction.amount) || 0);
  const [categoryId, setCategoryId] = useState(transaction.categoryId);
  const [note, setNote] = useState(transaction.note || '');
  const [transactionDate, setTransactionDate] = useState(
    String(transaction.transactionDate).slice(0, 10)
  );
  const [error, setError] = useState('');

  const availableCategories = categories.filter(
    (c) => (!c.isArchived || c.id === categoryId) && (c.type === type || c.type === 'both')
  );

  const effectiveCategoryId = availableCategories.some((c) => c.id === categoryId)
    ? categoryId
    : availableCategories[0]?.id || '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!amount || amount <= 0) {
      setError('Nominal harus lebih besar dari Rp0.');
      return;
    }
    if (!effectiveCategoryId) {
      setError('Kategori wajib dipilih.');
      return;
    }

    await onSave(transaction, {
      type,
      amount,
      categoryId: effectiveCategoryId,
      note,
      transactionDate,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-1 rounded-md bg-[#EEF1F4] p-1">
        <button
          type="button"
          onClick={() => setType('expense')}
          className={`h-9 rounded text-sm font-medium transition-colors duration-150 ${
            type === 'expense'
              ? 'border border-[#D5DCE4] bg-white text-[#B91C1C]'
              : 'text-[#475569]'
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
              : 'text-[#475569]'
          }`}
        >
          Pemasukan
        </button>
      </div>

      <CurrencyInput
        label="Nominal"
        value={amount}
        onChange={(val) => {
          setAmount(val);
          if (error) setError('');
        }}
        size="md"
        error={error}
      />

      <div className="space-y-1">
        <label className="block text-xs font-medium text-[#475569]">Kategori</label>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {availableCategories.map((cat) => {
            const selected = effectiveCategoryId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryId(cat.id)}
                className={`flex flex-col items-center gap-1 rounded-md border p-2 text-center transition-colors duration-150 ${
                  selected
                    ? 'border-[#1E3A5F] bg-[#EAF0F6] text-[#1E3A5F]'
                    : 'border-[#D5DCE4] bg-white text-[#475569] hover:bg-[#F8FAFC]'
                }`}
              >
                <CategoryIcon
                  name={cat.icon}
                  color={selected ? '#1E3A5F' : cat.color}
                  className="h-4 w-4"
                />
                <span className="line-clamp-1 text-[11px] font-medium">
                  {cat.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <Input
        id="edit-tx-note"
        label="Catatan"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Keterangan singkat..."
      />

      <Input
        id="edit-tx-date"
        label="Tanggal Transaksi"
        type="date"
        value={transactionDate}
        onChange={(e) => setTransactionDate(e.target.value)}
      />

      <div className="flex items-center justify-between gap-3 border-t border-[#E6EBF0] pt-3">
        <Button type="button" variant="danger-outline" size="sm" onClick={onRequestDelete}>
          Hapus
        </Button>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" size="sm" loading={isSaving}>
            Simpan Perubahan
          </Button>
        </div>
      </div>
    </form>
  );
}

export function TransactionDetailModal({
  transaction,
  categories = [],
  isOpen,
  onClose,
  onSave,
  onDelete,
  isSaving = false,
  isDeleting = false,
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (!transaction) return null;

  const txLabel = transaction.note || transaction.category?.name || 'ini';

  return (
    <>
      <Modal isOpen={isOpen} onClose={onClose} title="Detail Transaksi">
        <TransactionEditForm
          key={transaction.clientId || transaction.id}
          transaction={transaction}
          categories={categories}
          onClose={onClose}
          onSave={onSave}
          onRequestDelete={() => setConfirmOpen(true)}
          isSaving={isSaving}
        />
      </Modal>

      <ConfirmDialog
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={async () => {
          await onDelete(transaction);
          setConfirmOpen(false);
        }}
        loading={isDeleting}
        title="Hapus Transaksi"
        message={`Hapus transaksi ${txLabel} (${formatRupiah(transaction.amount)})? Tindakan ini tidak bisa dibatalkan.`}
      />
    </>
  );
}
