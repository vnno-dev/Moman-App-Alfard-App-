export function Card({ children, className = '' }) {
  return (
    <div
      className={`rounded-lg border border-[#D5DCE4] bg-white p-4 md:p-5 ${className}`}
    >
      {children}
    </div>
  );
}
