import { formatRibuan, parseDigits } from '../../lib/format';

/**
 * Input nominal Rupiah dengan pemisah ribuan otomatis saat diketik.
 * Mengirim nilai angka murni ke handler onChange.
 */
export function CurrencyInput({
  value,
  onChange,
  label,
  error,
  placeholder = '0',
  size = 'lg',
  id = 'nominal-input',
  autoFocus = false,
}) {
  const displayValue = value ? formatRibuan(value) : '';

  const handleInputChange = (e) => {
    const numeric = parseDigits(e.target.value);
    onChange(numeric);
  };

  return (
    <div className="space-y-1">
      {label && (
        <label htmlFor={id} className="block text-xs font-medium text-[#475569]">
          {label}
        </label>
      )}
      <div
        className={`flex items-center rounded-md border bg-white px-3 transition-colors duration-150 ${
          size === 'lg' ? 'h-12' : 'h-10'
        } ${
          error
            ? 'border-[#B91C1C] focus-within:border-[#B91C1C]'
            : 'border-[#D5DCE4] focus-within:border-[#1E3A5F]'
        }`}
      >
        <span
          className={`mr-2 select-none font-medium text-[#64748B] ${
            size === 'lg' ? 'text-base' : 'text-sm'
          }`}
        >
          Rp
        </span>
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoFocus={autoFocus}
          value={displayValue}
          onChange={handleInputChange}
          placeholder={placeholder}
          className={`w-full bg-transparent font-semibold tabular-nums text-[#17202A] placeholder:text-[#94A3B8] focus:outline-none ${
            size === 'lg' ? 'text-2xl' : 'text-base'
          }`}
        />
      </div>
      {error && <p className="text-xs text-[#B91C1C]">{error}</p>}
    </div>
  );
}
