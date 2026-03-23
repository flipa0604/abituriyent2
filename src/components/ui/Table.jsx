export function Table({ children, className = '' }) {
  return (
    <div className={`overflow-x-auto rounded-2xl border border-slate-200 ${className}`}>
      <table className="w-full text-left border-collapse">
        {children}
      </table>
    </div>
  );
}

export function TableHead({ columns }) {
  return (
    <thead>
      <tr className="bg-slate-50 border-b border-slate-200">
        {columns.map((col) => (
          <th
            key={col.key || col}
            className={`p-4 text-sm font-bold text-slate-700 ${col.align === 'center' ? 'text-center' : ''}`}
          >
            {col.label ?? col}
          </th>
        ))}
      </tr>
    </thead>
  );
}

export function TableBody({ children }) {
  return <tbody className="divide-y divide-slate-100">{children}</tbody>;
}

export function TableRow({ children, highlight = false, className = '' }) {
  return (
    <tr className={`hover:bg-slate-50/80 transition-colors ${highlight ? 'bg-amber-50' : ''} ${className}`}>
      {children}
    </tr>
  );
}

export function TableCell({ children, align, className = '', ...props }) {
  return (
    <td className={`p-4 text-slate-700 ${align === 'center' ? 'text-center' : ''} ${className}`} {...props}>
      {children}
    </td>
  );
}
