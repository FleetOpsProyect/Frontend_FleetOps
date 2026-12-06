import type { ExecutiveReport } from '../../../shared/types/domain';

export const REPORT_RANGE_OPTIONS = [
  { value: 'ALL', label: 'Todo el histórico' },
  { value: 'HOY', label: 'Hoy' },
  { value: 'SEMANA_ACTUAL', label: 'Semana actual' },
  { value: 'MES_ACTUAL', label: 'Mes actual' },
  { value: 'PERSONALIZADO', label: 'Rango personalizado' },
];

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
    { name: 'Disponibles', value: disponibles, color: '#15803D' },
    { name: 'En asignación', value: enRuta, color: '#1D4ED8' },
    { name: 'Mantenimiento', value: mantenimiento, color: '#D97706' },
    { name: 'Bloqueados', value: bloqueados, color: '#B91C1C' },
    { name: 'Docs. vencidos', value: inactivosDoc, color: '#64748B' },
  ];
}

export function buildMaintenanceComparisonChart(report: ExecutiveReport | null) {
  return [
    {
      name: 'Órdenes preventivas',
      cantidad: report?.ordenes_preventivas ?? 0,
      color: '#15803D',
    },
    {
      name: 'Órdenes correctivas',
      cantidad: report?.ordenes_correctivas ?? 0,
      color: '#B91C1C',
    },
    {
      name: 'Incidentes leves',
      cantidad: report?.incidentes_leves ?? 0,
      color: '#D97706',
    },
    {
      name: 'Incidentes graves',
      cantidad: report?.incidentes_graves ?? 0,
      color: '#991B1B',
    },
  ];
}
