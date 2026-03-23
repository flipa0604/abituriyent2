export default function Card({ title, children, className = '', padding = true }) {
  return (
    <div
      className={`
        rounded-2xl border border-slate-200 bg-white shadow-[var(--shadow-card)]
        ${padding ? 'p-5 sm:p-6' : ''}
        ${className}
      `}
    >
      {title && <h3 className="text-lg font-bold text-slate-800 mb-4">{title}</h3>}
      {children}
    </div>
  );
}
