import type { ReactNode } from 'react';
import { formatShortId } from '../../../shared/utils/formatters';
import { ACCENTS, type Accent } from '../utils/executiveReportsUtils';

/** Tarjeta de KPI con ícono, acento de color y barra de progreso opcional (0-100). */
export function KpiTile({
  icon,
  label,
  value,
  helper,
  accent = 'slate',
  progress,
  highlight = false,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  helper?: ReactNode;
  accent?: Accent;
  progress?: number | null;
  highlight?: boolean;
}) {
  const a = ACCENTS[accent];
  return (
    <div
      className={`report-tile fleet-card-hover relative overflow-hidden rounded-xl border bg-white px-4 py-4 ${
        highlight ? a.border : 'border-slate-200'
      }`}
    >
      <span className={`absolute inset-y-0 left-0 w-1 ${a.bar}`} aria-hidden />
      <div className="flex items-start gap-3">
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${a.soft} ${a.text}`}
          aria-hidden
        >
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium text-slate-500">{label}</p>
          <p className="mt-0.5 text-2xl font-semibold tabular-nums tracking-tight text-slate-900">
            {value}
          </p>
          {helper ? <div className="mt-1 text-xs text-slate-500">{helper}</div> : null}
        </div>
      </div>
      {progress != null ? (
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`report-progress h-full rounded-full ${a.bar}`}
            style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
          />
        </div>
      ) : null}
    </div>
  );
}

/** Contenedor de sección con ícono, título, descripción y acción opcional a la derecha. */
export function SectionCard({
  icon,
  title,
  subtitle,
  accent = 'slate',
  aside,
  children,
  className = '',
}: {
  icon: ReactNode;
  title: string;
  subtitle?: string;
  accent?: Accent;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const a = ACCENTS[accent];
  return (
    <section className={`report-section rounded-xl border border-slate-200 bg-white p-5 ${className}`}>
      <header className="mb-4 flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${a.soft} ${a.text}`}
            aria-hidden
          >
            {icon}
          </span>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
            {subtitle ? <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p> : null}
          </div>
        </div>
        {aside}
      </header>
      {children}
    </section>
  );
}

/** Ranking de vehículos con barra proporcional al mayor valor. */
export function RankingList({
  items,
  accent = 'slate',
  empty,
}: {
  items: Array<{ id: string; value: number; label: string; detail?: string }>;
  accent?: Accent;
  empty: string;
}) {
  if (items.length === 0) {
    return <p className="rounded-lg bg-slate-50 px-3 py-4 text-center text-xs text-slate-500">{empty}</p>;
  }
  const max = Math.max(...items.map((i) => i.value), 1);
  const a = ACCENTS[accent];
  return (
    <ol className="space-y-2.5">
      {items.map((item, idx) => (
        <li key={`${item.id}-${idx}`} className="text-xs">
          <div className="flex items-center justify-between gap-3">
            <span className="flex min-w-0 items-center gap-2">
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${
                  idx === 0 ? `${a.bar} text-white` : 'bg-slate-100 text-slate-600'
                }`}
              >
                {idx + 1}
              </span>
              <span className="truncate font-medium text-slate-800" title={item.id}>
                {formatShortId(item.id, 14)}
              </span>
            </span>
            <span className="shrink-0 font-semibold tabular-nums text-slate-900">{item.label}</span>
          </div>
          <div className="mt-1 flex items-center gap-2 pl-7">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
              <div
                className={`report-progress h-full rounded-full ${a.bar}`}
                style={{ width: `${(item.value / max) * 100}%` }}
              />
            </div>
            {item.detail ? <span className="shrink-0 text-[11px] text-slate-500">{item.detail}</span> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Barras horizontales apiladas de un desglose (por ejemplo severidades o estados de envío). */
export function BreakdownBar({
  segments,
  empty,
}: {
  segments: Array<{ label: string; value: number; color: string }>;
  empty: string;
}) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  if (total === 0) {
    return <p className="rounded-lg bg-slate-50 px-3 py-3 text-center text-xs text-slate-500">{empty}</p>;
  }
  return (
    <div>
      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
        {segments
          .filter((s) => s.value > 0)
          .map((s) => (
            <div
              key={s.label}
              className="report-progress h-full first:rounded-l-full last:rounded-r-full"
              style={{ width: `${(s.value / total) * 100}%`, backgroundColor: s.color }}
              title={`${s.label}: ${s.value}`}
            />
          ))}
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs sm:grid-cols-3">
        {segments.map((s) => (
          <li key={s.label} className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-slate-600">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
              {s.label}
            </span>
            <span className="font-semibold tabular-nums text-slate-900">{s.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Indicador circular para un porcentaje (0-100). */
export function RadialGauge({
  value,
  label,
  color = '#22C55E',
  size = 132,
}: {
  value: number | null;
  label: string;
  color?: string;
  size?: number;
}) {
  const stroke = 11;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = value == null ? 0 : Math.max(0, Math.min(100, value));
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={stroke} />
        <circle
          className="report-gauge"
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (pct / 100) * c}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-2xl font-semibold tabular-nums text-white">
          {value == null ? '—' : `${value.toFixed(1)}%`}
        </span>
        <span className="mt-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-300">{label}</span>
      </div>
    </div>
  );
}

/** Dato pequeño de etiqueta/valor para filas compactas. */
export function MiniStat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-lg bg-slate-50 px-3 py-2.5">
      <p className="text-[11px] font-medium text-slate-500">{label}</p>
      <p className={`mt-0.5 text-base font-semibold tabular-nums ${tone ?? 'text-slate-900'}`}>{value}</p>
    </div>
  );
}
