import type { FuelRecord, RouteRecord } from '../../../shared/types/domain';
import { formatShortId } from '../../../shared/utils/formatters';

export const ROUTE_STATUS_FILTER_OPTIONS = [
  { value: 'ALL', label: 'Todos los estados' },
  { value: 'EN_CURSO', label: 'En curso' },
  { value: 'FINALIZADA', label: 'Finalizada' },
  { value: 'INTERRUMPIDA', label: 'Interrumpida' },
];

export const FUEL_ANOMALY_OPTIONS = [
  { value: 'ALL', label: 'Todos los tanqueos' },
  { value: 'true', label: 'Solo consumos anómalos' },
  { value: 'false', label: 'Solo consumos normales' },
];

export function buildEfficiencyChartData(records: FuelRecord[]) {
  return records
    .filter((r) => r.efficiency_km_per_gallon != null)
    .slice(0, 8)
    .map((r) => ({
      label: formatShortId(r.vehicle_id, 6),
      efficiency: Number(r.efficiency_km_per_gallon ?? 0),
      anomalous: r.anomalous_consumption,
    }));
}

export function sumRoutesDistance(routes: RouteRecord[]): number {
  return routes.reduce((acc, r) => acc + (r.distancia_recorrida_km ?? 0), 0);
}
