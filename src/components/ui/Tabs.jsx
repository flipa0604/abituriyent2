export default function Tabs({ tabs, activeTab, onChange, className = '' }) {
  return (
    <div
      role="tablist"
      className={`flex flex-wrap gap-2 border-b border-slate-200 pb-4 mb-6 ${className}`}
    >
      {tabs.map((tab) => {
        const value = typeof tab === 'object' ? tab.value : tab;
        const label = typeof tab === 'object' ? tab.label : tab;
        const isActive = activeTab === value;
        return (
          <button
            key={value}
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(value)}
            className={`
              px-5 py-2.5 font-semibold rounded-xl transition-all duration-200
              ${isActive
                ? 'bg-[rgb(var(--color-primary))] text-white shadow-md'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-800'
              }
            `}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
