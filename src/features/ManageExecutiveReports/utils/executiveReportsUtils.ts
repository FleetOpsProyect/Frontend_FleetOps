import type { ExecutiveReport } from '../../../shared/types/domain';

export const REPORT_RANGE_OPTIONS = [
  { value: 'ALL', label: 'Todo el histórico' },
  { value: 'HOY', label: 'Hoy' },
  { value: 'SEMANA_ACTUAL', label: 'Semana actual' },
  { value: 'MES_ACTUAL', label: 'Mes actual' },
  { value: 'PERSONALIZADO', label: 'Rango personalizado' },
];

/** Paleta de acentos por dominio. Las clases van completas para que Tailwind las detecte. */
export const ACCENTS = {
  green: { bar: 'bg-emerald-500', soft: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  blue: { bar: 'bg-blue-500', soft: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
  amber: { bar: 'bg-amber-500', soft: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  red: { bar: 'bg-red-500', soft: 'bg-red-50', text: 'text-red-700', border: 'border-red-200' },
  violet: { bar: 'bg-violet-500', soft: 'bg-violet-50', text: 'text-violet-700', border: 'border-violet-200' },
  cyan: { bar: 'bg-cyan-500', soft: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-200' },
  slate: { bar: 'bg-slate-500', soft: 'bg-slate-100', text: 'text-slate-700', border: 'border-slate-300' },
} as const;

export type Accent = keyof typeof ACCENTS;

export const SEVERITY_COLORS: Record<string, string> = {
  INFO: '#3B82F6',
  WARNING: '#F59E0B',
  CRITICAL: '#EF4444',
};

export const SEVERITY_LABELS: Record<string, string> = {
  INFO: 'Informativas',
  WARNING: 'Advertencia',
  CRITICAL: 'Críticas',
};

export const DELIVERY_COLORS: Record<string, string> = {
  sent: '#22C55E',
  pending: '#94A3B8',
  failed: '#EF4444',
};

export const DELIVERY_LABELS: Record<string, string> = {
  sent: 'Enviadas',
  pending: 'Pendientes',
  failed: 'Fallidas',
};

export const RANGE_LABELS: Record<string, string> = {
  HOY: 'Hoy',
  SEMANA_ACTUAL: 'Semana actual',
  MES_ACTUAL: 'Mes actual',
  PERSONALIZADO: 'Rango personalizado',
};

/** "99.60%" → 99.6. null si no viene o no es un número. */
export function parsePercent(value?: string | null): number | null {
  if (value == null) return null;
  const n = Number.parseFloat(String(value).replace('%', '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

/** Segmentos ordenados de un mapa de conteos, con color y etiqueta conocidos. */
export function toSegments(
  record: Record<string, number> | null | undefined,
  order: string[],
  colors: Record<string, string>,
  labels: Record<string, string>,
) {
  return order.map((key) => ({
    label: labels[key] ?? key,
    value: Number(record?.[key] ?? 0),
    color: colors[key] ?? '#94A3B8',
  }));
}

/** Un tiempo medio negativo es un dato inconsistente de la fuente: se muestra como sin dato. */
export function validDuration(value?: number | null): number | null {
  return value == null || value < 0 ? null : value;
}

export function buildFleetDistributionChart(
  report: ExecutiveReport | null,
  fallbackSummary?: Record<string, number>,
) {
  const disponibles = report?.vehiculos_disponibles ?? fallbackSummary?.ACTIVE ?? 0;
  const enRuta = report?.vehiculos_en_asignacion ?? fallbackSummary?.ON_ROUTE ?? 0;
  const mantenimiento = report?.vehiculos_en_mantenimiento ?? fallbackSummary?.IN_MAINTENANCE ?? 0;
  const bloqueados = report?.vehiculos_bloqueados ?? fallbackSummary?.BLOCKED ?? 0;
  const inactivosDoc =
    report?.vehiculos_inactivos_por_documentos ?? fallbackSummary?.INACTIVE_EXPIRED_DOCUMENTS ?? 0;

  return [
    { name: 'Disponibles', value: disponibles, color: '#22C55E' },
    { name: 'En asignación', value: enRuta, color: '#3B82F6' },
    { name: 'Mantenimiento', value: mantenimiento, color: '#F59E0B' },
    { name: 'Bloqueados', value: bloqueados, color: '#EF4444' },
    { name: 'Docs. vencidos', value: inactivosDoc, color: '#94A3B8' },
  ];
}

export function buildMaintenanceComparisonChart(report: ExecutiveReport | null) {
  return [
    { name: 'Preventivas', cantidad: report?.ordenes_preventivas ?? 0, color: '#22C55E' },
    { name: 'Correctivas', cantidad: report?.ordenes_correctivas ?? 0, color: '#F97316' },
    { name: 'Incid. leves', cantidad: report?.incidentes_leves ?? 0, color: '#F59E0B' },
    { name: 'Incid. graves', cantidad: report?.incidentes_graves ?? 0, color: '#EF4444' },
  ];
}
