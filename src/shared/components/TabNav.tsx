import { CustomSelect } from './CustomSelect';

interface TabItem {
  id: string;
  label: string;
  count?: number;
  indicator?: boolean;
}

interface TabNavProps {
  tabs: TabItem[];
  activeTab: string;
  onChange: (tabId: string) => void;
}

export function TabNav({ tabs, activeTab, onChange }: TabNavProps) {
  const useMobileSelect = tabs.length > 2;
  const selectOptions = tabs.map((tab) => ({
    value: tab.id,
    label: `${tab.indicator ? '● ' : ''}${tab.label}${typeof tab.count === 'number' ? ` (${tab.count})` : ''}`,
  }));

  return (
    <div className="mb-5">
      {/* Móvil: usa select solo cuando hay más de 2 pestañas; con 2 pestañas se dejan ambas visibles */}
      {useMobileSelect ? (
        <div className="sm:hidden">
          <CustomSelect
            label="Sección"
            value={activeTab}
            options={selectOptions}
            onChange={onChange}
          />
        </div>
      ) : null}

      <div
        role="tablist"
        className={`${useMobileSelect ? 'hidden sm:flex' : 'flex'} flex-wrap items-center gap-1 border-b border-slate-200`}
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange(tab.id)}
              className={`shrink-0 whitespace-nowrap border-b-2 px-3.5 py-2 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 cursor-pointer ${
                isActive
                  ? 'border-[#15803D] text-slate-900'
                  : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                {tab.indicator ? (
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                  />
                ) : null}
                <span>{tab.label}</span>
              </span>
              {typeof tab.count === 'number' ? (
                <span className="ml-1.5 text-slate-400 tabular-nums">({tab.count})</span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
