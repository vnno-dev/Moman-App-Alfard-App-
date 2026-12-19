import { useState } from 'react';
import { CategoryIcon } from '../../lib/categoryIcons';
import {
  CATEGORY_COLOR_PALETTE,
  CATEGORY_ICON_OPTIONS,
} from '../../lib/defaultCategories';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Modal } from '../ui/Modal';

export function CategoryManagerModal({
  isOpen,
  onClose,
  categories = [],
  onCreateCategory,
  onUpdateCategory,
}) {
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState('');
  const [type, setType] = useState('expense');
  const [icon, setIcon] = useState('coffee');
  const [color, setColor] = useState(CATEGORY_COLOR_PALETTE[0]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const resetForm = () => {
    setEditing(null);
    setName('');
    setType('expense');
    setIcon('coffee');
    setColor(CATEGORY_COLOR_PALETTE[0]);
    setError('');
  };

  const startEdit = (cat) => {
    setEditing(cat);
    setName(cat.name);
    setType(cat.type);
    setIcon(cat.icon);
    setColor(cat.color);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Nama kategori tidak boleh kosong.');
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await onUpdateCategory(editing.id, { name, type, icon, color });
      } else {
        await onCreateCategory({ name, type, icon, color });
      }
      resetForm();
    } catch (err) {
      setError(err.message || 'Gagal menyimpan kategori.');
    } finally {
      setSaving(false);
    }
  };

  const customCategories = categories.filter((c) => !c.isDefault);
  const defaultCategories = categories.filter((c) => c.isDefault);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Kelola Kategori" maxWidth="max-w-xl">
      <div className="space-y-5">
        <form
          onSubmit={handleSubmit}
          className="space-y-3 rounded-md border border-[#D5DCE4] bg-[#F4F6F8] p-4"
        >
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-[#17202A]">
              {editing ? `Edit Kategori: ${editing.name}` : 'Tambah Kategori Baru'}
            </h4>
            {editing && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-medium text-[#1D4ED8] hover:underline"
              >
                Batal edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              id="cat-name"
              label="Nama Kategori"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder="Mis. Ngopi, Cicilan"
              error={error}
            />

            <div className="space-y-1">
              <label htmlFor="cat-type" className="block text-xs font-medium text-[#475569]">
                Jenis Transaksi
              </label>
              <select
                id="cat-type"
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="h-10 w-full rounded-md border border-[#D5DCE4] bg-white px-3 text-sm text-[#17202A] focus:border-[#1E3A5F] focus:outline-none"
              >
                <option value="expense">Pengeluaran</option>
                <option value="income">Pemasukan</option>
                <option value="both">Keduanya</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <span className="block text-xs font-medium text-[#475569]">Warna Label</span>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_COLOR_PALETTE.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setColor(hex)}
                  aria-label={`Warna ${hex}`}
                  className={`h-6 w-6 rounded border-2 transition-colors duration-150 ${
                    color === hex ? 'border-[#17202A] ring-1 ring-[#17202A]' : 'border-white'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <span className="block text-xs font-medium text-[#475569]">Ikon Kategori</span>
            <div className="grid grid-cols-7 gap-1.5 sm:grid-cols-11">
              {CATEGORY_ICON_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  title={opt.label}
                  onClick={() => setIcon(opt.key)}
                  className={`flex h-9 items-center justify-center rounded border transition-colors duration-150 ${
                    icon === opt.key
                      ? 'border-[#1E3A5F] bg-[#EAF0F6]'
                      : 'border-[#D5DCE4] bg-white hover:bg-[#EEF1F4]'
                  }`}
                >
                  <CategoryIcon name={opt.key} color={color} className="h-4 w-4" />
                </button>
              ))}
            </div>
          </div>

          <Button type="submit" loading={saving} className="w-full">
            {editing ? 'Simpan Perubahan' : 'Tambah Kategori'}
          </Button>
        </form>

        {/* Kategori Kustom */}
        <div className="space-y-2">
          <h4 className="text-sm font-semibold text-[#17202A]">
            Kategori Buatan Sendiri ({customCategories.length})
          </h4>
          {customCategories.length === 0 ? (
            <p className="rounded-md border border-dashed border-[#D5DCE4] py-4 text-center text-xs text-[#64748B]">
              Belum ada kategori buatan sendiri.
            </p>
          ) : (
            <div className="overflow-hidden rounded-md border border-[#D5DCE4] bg-white">
              {customCategories.map((cat) => (
                <div
                  key={cat.id}
                  className={`flex items-center justify-between border-b border-[#E6EBF0] px-3 py-2 last:border-b-0 ${
                    cat.isArchived ? 'bg-[#F4F6F8] opacity-65' : ''
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded border border-[#E6EBF0] bg-[#F8FAFC]">
                      <CategoryIcon name={cat.icon} color={cat.color} className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm font-medium text-[#17202A]">
                        {cat.name}
                        {cat.isArchived ? ' (Diarsipkan)' : ''}
                      </p>
                      <p className="text-xs text-[#64748B]">
                        {cat.type === 'expense'
                          ? 'Pengeluaran'
                          : cat.type === 'income'
                            ? 'Pemasukan'
                            : 'Pengeluaran & Pemasukan'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-xs font-medium">
                    <button
                      type="button"
                      onClick={() => startEdit(cat)}
                      className="text-[#1D4ED8] hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateCategory(cat.id, { isArchived: !cat.isArchived })
                      }
                      className="text-[#475569] hover:text-[#17202A] hover:underline"
                    >
                      {cat.isArchived ? 'Aktifkan' : 'Arsipkan'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Kategori Bawaan */}
        <div className="space-y-2">
          <h4 className="text-sm font-semibold text-[#17202A]">Kategori Bawaan</h4>
          <div className="flex flex-wrap gap-1.5">
            {defaultCategories.map((cat) => (
              <span
                key={cat.id}
                className="inline-flex items-center gap-1.5 rounded border border-[#D5DCE4] bg-[#F4F6F8] px-2.5 py-1 text-xs text-[#17202A]"
              >
                <CategoryIcon name={cat.icon} color={cat.color} className="h-3.5 w-3.5" />
                <span>{cat.name}</span>
                <span className="text-[10px] text-[#64748B]">Bawaan</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}
