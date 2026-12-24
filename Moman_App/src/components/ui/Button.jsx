const VARIANTS = {
  primary:
    'bg-brand text-white hover:bg-brand-hover disabled:bg-brand-line',
  secondary:
    'bg-subtle text-ink border border-line hover:bg-[#E2E8F0] disabled:text-ink-muted',
  outline:
    'border border-line bg-surface text-ink hover:bg-subtle disabled:text-ink-muted',
  danger:
    'bg-expense text-white hover:bg-danger disabled:bg-expense-line',
  'danger-outline':
    'border border-expense-line bg-surface text-expense hover:bg-expense-soft disabled:text-ink-muted',
  ghost:
    'bg-transparent text-ink-secondary hover:bg-subtle hover:text-ink',
};

const SIZES = {
  sm: 'h-8 px-3 text-xs rounded-md',
  md: 'h-10 px-4 text-sm rounded-md',
  lg: 'h-11 px-5 text-sm rounded-md',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  loading = false,
  disabled = false,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/30 disabled:cursor-not-allowed ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading ? 'Memproses...' : children}
    </button>
  );
}
