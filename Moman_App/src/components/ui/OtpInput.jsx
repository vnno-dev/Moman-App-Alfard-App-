import { useId, useRef } from 'react';

export function OtpInput({
  value = '',
  onChange,
  length = 6,
  error = '',
  disabled = false,
}) {
  const groupId = useId();
  const errorId = `${groupId}-error`;
  const inputRefs = useRef([]);

  const digits = Array.from({ length }, (_, idx) => value[idx] || '');

  const focusIndex = (idx) => {
    const target = inputRefs.current[idx];
    if (target) {
      target.focus();
      target.select();
    }
  };

  const handleChange = (idx, raw) => {
    const clean = raw.replace(/\D/g, '');
    if (!clean) {
      const next = [...digits];
      next[idx] = '';
      onChange(next.join(''));
      return;
    }

    if (clean.length > 1) {
      const pasted = clean.slice(0, length).split('');
      const next = Array.from({ length }, (_, i) => pasted[i] || digits[i] || '');
      onChange(next.join(''));
      focusIndex(Math.min(pasted.length, length - 1));
      return;
    }

    const next = [...digits];
    next[idx] = clean;
    onChange(next.join(''));
    if (idx < length - 1) {
      focusIndex(idx + 1);
    }
  };

  const handleKeyDown = (idx, e) => {
    if (e.key === 'Backspace') {
      if (digits[idx]) {
        const next = [...digits];
        next[idx] = '';
        onChange(next.join(''));
      } else if (idx > 0) {
        focusIndex(idx - 1);
      }
      e.preventDefault();
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      e.preventDefault();
      focusIndex(idx - 1);
    } else if (e.key === 'ArrowRight' && idx < length - 1) {
      e.preventDefault();
      focusIndex(idx + 1);
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (!pasted) return;
    onChange(pasted);
    focusIndex(Math.min(pasted.length, length - 1));
  };

  return (
    <div className="space-y-2">
      <div
        role="group"
        aria-label={`Masukkan ${length} digit kode OTP`}
        aria-describedby={error ? errorId : undefined}
        className="flex items-center justify-between gap-2"
      >
        {digits.map((digit, idx) => (
          <input
            key={idx}
            ref={(el) => {
              inputRefs.current[idx] = el;
            }}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={length}
            autoComplete={idx === 0 ? 'one-time-code' : 'off'}
            aria-label={`Digit ${idx + 1} dari ${length}`}
            aria-invalid={Boolean(error)}
            disabled={disabled}
            value={digit}
            onChange={(e) => handleChange(idx, e.target.value)}
            onKeyDown={(e) => handleKeyDown(idx, e)}
            onPaste={handlePaste}
            className={`h-12 w-10 rounded-lg border bg-surface text-center font-display text-xl font-bold tabular-nums text-ink transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/25 disabled:bg-canvas disabled:text-ink-muted sm:h-13 sm:w-12 ${
              error
                ? 'border-expense focus:border-expense'
                : digit
                  ? 'border-brand bg-brand-soft/40'
                  : 'border-line focus:border-brand'
            }`}
          />
        ))}
      </div>

      {error && (
        <p id={errorId} role="alert" className="text-center text-xs text-expense">
          {error}
        </p>
      )}
    </div>
  );
}
