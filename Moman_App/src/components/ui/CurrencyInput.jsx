import { useId } from 'react';
import { X } from 'lucide-react';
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
  id,
  autoFocus = false,
}) {
  const fallbackId = useId();
  const inputId = id || fallbackId;
  const errorId = `${inputId}-error`;
  const displayValue = value ? formatRibuan(value) : '';

  const handleInputChange = (e) => {
    const numeric = parseDigits(e.target.value);
    onChange(numeric);
  };

  return (
    <div className="space-y-1">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-medium text-ink-secondary">
          {label}
        </label>
      )}
      <div
        className={`flex items-center rounded-md border bg-surface px-3 transition-colors duration-150 ${
          size === 'lg' ? 'h-12' : 'h-10'
        } ${
          error
            ? 'border-expense focus-within:border-expense'
            : 'border-line focus-within:border-brand'
        }`}
      >
        <span
          className={`mr-2 select-none font-medium text-ink-muted ${
            size === 'lg' ? 'text-base' : 'text-sm'
          }`}
        >
          Rp
        </span>
        <input
          id={inputId}
          type="text"
          inputMode="numeric"
          autoFocus={autoFocus}
          value={displayValue}
          onChange={handleInputChange}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className={`w-full bg-transparent font-semibold tabular-nums text-ink placeholder:text-[#94A3B8] focus:outline-none ${
            size === 'lg' ? 'text-2xl' : 'text-base'
          }`}
        />
        {value > 0 && (
          <button
            type="button"
            onClick={() => onChange(0)}
            aria-label="Hapus nominal"
            className="ml-1 flex h-7 w-7 shrink-0 items-center justify-center rounded text-ink-muted transition-colors hover:bg-subtle hover:text-ink"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      {error && (
        <p id={errorId} role="alert" className="text-xs text-expense">
          {error}
        </p>
      )}
    </div>
  );
}
