import { apiClient } from '../../../shared/services/apiClient';
import type {
  FuelRecord,
  FuelSummary,
  PaginatedResult,
  RouteRecord,
} from '../../../shared/types/domain';
import { extractArray, extractTotal } from '../../../shared/utils/validators';

export async function listAuditRoutes(params: {
  estado?: string;
  vehiculo_id?: string;
  fecha_desde?: string;
  fecha_hasta?: string;
  page?: number;
  size?: number;
}): Promise<PaginatedResult<RouteRecord>> {
  const query: Record<string, string | number> = {
    page: params.page ?? 0,
    size: params.size ?? 12,
  };
  if (params.estado && params.estado !== 'ALL') query.estado = params.estado;
  if (params.vehiculo_id?.trim()) query.vehiculo_id = params.vehiculo_id.trim();
  if (params.fecha_desde) query.fecha_desde = params.fecha_desde;
  if (params.fecha_hasta) query.fecha_hasta = params.fecha_hasta;

  const { data } = await apiClient.get<Record<string, unknown>>('/route', { params: query });
  const items = extractArray<RouteRecord>(data);
  return {
    items,
    page: typeof data?.page === 'number' ? data.page : 0,
    size: typeof data?.size === 'number' ? data.size : 12,
    total: extractTotal(data, items.length),
  };
}

export async function getAuditRouteDetail(routeId: string): Promise<RouteRecord> {
  const { data } = await apiClient.get<RouteRecord>(`/route/${encodeURIComponent(routeId)}`);
  return data;
}

export async function listFuelRecords(params: {
  anomalous?: string;
  vehicle_id?: string;
  page?: number;
  size?: number;
}): Promise<PaginatedResult<FuelRecord> & { fuelSummary: FuelSummary | null }> {
  const query: Record<string, string | number | boolean> = {
    page: params.page ?? 0,
    size: params.size ?? 12,
  };
  if (params.anomalous === 'true') query.anomalous_consumption = true;
  if (params.anomalous === 'false') query.anomalous_consumption = false;
  if (params.vehicle_id?.trim()) query.vehicle_id = params.vehicle_id.trim();

  const { data } = await apiClient.get<Record<string, unknown>>('/fuel_records', { params: query });
  const items = extractArray<FuelRecord>(data);
  const fuelSummary = (data?.summary as FuelSummary | undefined) ?? null;

  return {
    items,
    page: typeof data?.page === 'number' ? data.page : 0,
    size: typeof data?.size === 'number' ? data.size : 12,
    total: extractTotal(data, items.length),
    fuelSummary,
  };
}
