export default function Input({
  type = 'text',
  label,
  id,
  error,
  className = '',
  containerClassName = '',
  ...props
}) {
  const inputId = id || props.name || props.placeholder?.replace(/\s/g, '-');
  return (
    <div className={containerClassName}>
      {label && (
        <label htmlFor={inputId} className="block text-sm font-semibold text-slate-700 mb-1.5">
          {label}
        </label>
      )}
      <input
        type={type}
        id={inputId}
        className={`
          w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-slate-900
          placeholder:text-slate-400
          focus:border-[rgb(var(--color-primary))] focus:ring-2 focus:ring-[rgb(var(--color-primary)/0.15)]
          transition-colors duration-200
          disabled:bg-slate-50 disabled:text-slate-500
          ${error ? 'border-red-300 focus:border-red-500 focus:ring-red-500/20' : ''}
          ${className}
        `}
        {...props}
      />
      {error && <p className="mt-1.5 text-sm text-red-600 font-medium" role="alert">{error}</p>}
    </div>
  );
}
