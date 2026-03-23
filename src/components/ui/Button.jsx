export default function Button({
  type = 'button',
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  className = '',
  children,
  ...props
}) {
  const base =
    'inline-flex items-center justify-center font-semibold rounded-xl transition-all duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60 disabled:pointer-events-none';

  const variants = {
    primary:
      'bg-[rgb(var(--color-primary))] text-white hover:bg-[rgb(var(--color-primary-hover))] shadow-sm hover:shadow-md active:scale-[0.98]',
    success:
      'bg-[rgb(var(--color-success))] text-white hover:bg-[rgb(var(--color-success-hover))] shadow-sm hover:shadow-md active:scale-[0.98]',
    danger:
      'bg-[rgb(var(--color-danger))] text-white hover:bg-[rgb(var(--color-danger-hover))] shadow-sm active:scale-[0.98]',
    parent:
      'bg-[rgb(var(--color-parent))] text-white hover:bg-[rgb(var(--color-parent-hover))] shadow-sm hover:shadow-md active:scale-[0.98]',
    secondary:
      'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 active:scale-[0.98]',
    ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
    link: 'text-[rgb(var(--color-primary))] hover:underline bg-transparent shadow-none',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-5 py-2.5 text-sm',
    lg: 'px-6 py-3 text-base',
    xl: 'px-8 py-3.5 text-base',
    block: 'w-full px-5 py-3 text-sm',
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`${base} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {loading ? (
        <>
          <span className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" aria-hidden />
          Saqlanmoqda…
        </>
      ) : (
        children
      )}
    </button>
  );
}
