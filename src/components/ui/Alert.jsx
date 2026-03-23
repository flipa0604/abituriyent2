export default function Alert({ type = 'error', onClose, children, className = '' }) {
  const isError = type === 'error';
  const styles = isError
    ? 'bg-red-50 text-red-800 border-red-100'
    : 'bg-emerald-50 text-emerald-800 border-emerald-100';

  return (
    <div
      className={`flex items-center justify-between gap-3 p-4 rounded-xl font-medium border ${styles} ${className}`}
      role="alert"
    >
      <span>{children}</span>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 p-1 rounded-lg opacity-70 hover:opacity-100 hover:bg-black/5 font-bold text-lg leading-none"
          aria-label="Yopish"
        >
          ×
        </button>
      )}
    </div>
  );
}
