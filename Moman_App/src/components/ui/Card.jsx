export function Card({ children, className = '', ...props }) {
  return (
    <div
      className={`rounded-xl border border-line bg-surface p-4 shadow-[0_1px_2px_rgba(23,32,42,0.04)] md:p-5 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
