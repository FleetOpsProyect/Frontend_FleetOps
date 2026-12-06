interface StatCardProps {
  label: string;
  value: string | number;
  helper?: string;
  tone?: 'default' | 'positive' | 'warning' | 'danger';
}

const VALUE_TONE: Record<NonNullable<StatCardProps['tone']>, string> = {
  default: 'text-slate-900',
  positive: 'text-[#15803D]',
  warning: 'text-[#B45309]',
  danger: 'text-[#B91C1C]',
};

export function StatCard({ label, value, helper, tone = 'default' }: StatCardProps) {
  return (
    <div className="fleet-card-hover rounded-lg border border-slate-200 bg-white px-4 py-3.5">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`mt-1 text-xl font-semibold tabular-nums tracking-tight ${VALUE_TONE[tone]}`}>
        {value}
      </p>
      {helper ? <p className="mt-1 text-xs text-slate-500">{helper}</p> : null}
    </div>
  );
}
