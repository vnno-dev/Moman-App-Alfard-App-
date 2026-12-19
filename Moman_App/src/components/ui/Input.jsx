export function Input({
  label,
  error,
  className = '',
  id,
  ...props
}) {
  return (
    <div className="space-y-1">
      {label && (
        <label htmlFor={id} className="block text-xs font-medium text-[#475569]">
          {label}
        </label>
      )}
      <input
        id={id}
        className={`h-10 w-full rounded-md border bg-white px-3 text-sm text-[#17202A] placeholder:text-[#64748B] transition-colors duration-150 focus:outline-none ${
          error
            ? 'border-[#B91C1C] focus:border-[#B91C1C]'
            : 'border-[#D5DCE4] focus:border-[#1E3A5F]'
        } ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-[#B91C1C]">{error}</p>}
    </div>
  );
}
