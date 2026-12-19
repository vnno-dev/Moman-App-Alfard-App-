const VARIANTS = {
  primary:
    'bg-[#1E3A5F] text-white hover:bg-[#162C49] disabled:bg-[#9CB4CE]',
  secondary:
    'bg-[#EEF1F4] text-[#17202A] border border-[#D5DCE4] hover:bg-[#E2E8F0] disabled:text-[#64748B]',
  outline:
    'border border-[#D5DCE4] bg-white text-[#17202A] hover:bg-[#EEF1F4] disabled:text-[#64748B]',
  danger:
    'bg-[#B91C1C] text-white hover:bg-[#991B1B] disabled:bg-[#F2C6C6]',
  'danger-outline':
    'border border-[#F2C6C6] bg-white text-[#B91C1C] hover:bg-[#FDF2F2] disabled:text-[#64748B]',
  ghost:
    'bg-transparent text-[#475569] hover:bg-[#EEF1F4] hover:text-[#17202A]',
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
      className={`inline-flex items-center justify-center gap-2 font-medium transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]/30 disabled:cursor-not-allowed ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
      {...props}
    >
      {loading ? 'Memproses...' : children}
    </button>
  );
}
