import { apiClient } from '../../../shared/services/apiClient';
import type { PaginatedResult, Vehicle, VehicleHistoryItem } from '../../../shared/types/domain';
import { extractArray, extractTotal } from '../../../shared/utils/validators';

export interface ListVehiclesParams {
  status?: string;
  type?: string;
  valid_until?: string;
  page?: number;
  size?: number;
}

export interface CreateVehiclePayload {
  plate: string;
  vehicle_type: string;
  brand: string;
  model: string;
  year: number;
  color?: string;
  notes?: string;
  odometer_km: number;
}

export interface UpdateVehiclePayload {
  brand: string;
  model: string;
  year: number;
  color?: string;
  notes?: string;
}

export async function listVehicles(
  params: ListVehiclesParams,
): Promise<PaginatedResult<Vehicle> & { summaryCounts: Record<string, number> }> {
  const query: Record<string, string | number> = {};
  if (params.status && params.status !== 'ALL') query.status = params.status;
  if (params.type && params.type !== 'ALL') query.type = params.type;
  if (params.valid_until) {
    query.valid_until = params.valid_until;
  } else {
    query.page = params.page ?? 0;
    query.size = params.size ?? 15;
  }

  const { data } = await apiClient.get<Record<string, unknown>>('/vehicles', { params: query });
  const items = extractArray<Vehicle>(data);
  const total = extractTotal(data, items.length);
  const summaryCounts =
    (data?.summary as Record<string, number> | undefined) ??
    (data?.resumen as Record<string, number> | undefined) ??
    {};

  return {
    items,
    page: typeof data?.page === 'number' ? data.page : 0,
    size: typeof data?.size === 'number' ? data.size : params.size ?? 15,
    total,
    summaryCounts,
  };
}

export async function getVehicleDetail(vehicleId: string): Promise<Vehicle> {
  const { data } = await apiClient.get<Vehicle>(`/vehicles/${encodeURIComponent(vehicleId)}`);
  return data;
}

export async function getVehicleHistory(vehicleId: string): Promise<VehicleHistoryItem[]> {
  const { data } = await apiClient.get(`/vehicles/${encodeURIComponent(vehicleId)}/history`, {
    params: { page: 0, size: 30 },
  });
  return extractArray<VehicleHistoryItem>(data);
}

export async function createVehicle(payload: CreateVehiclePayload): Promise<Vehicle> {
  const { data } = await apiClient.post<Vehicle>('/vehicles', payload);
  return data;
}

export async function updateVehicle(
  vehicleId: string,
  payload: UpdateVehiclePayload,
): Promise<Vehicle> {
  const { data } = await apiClient.put<Vehicle>(
    `/vehicles/${encodeURIComponent(vehicleId)}`,
    payload,
  );
  return data;
}

export async function deleteVehicle(vehicleId: string): Promise<void> {
  await apiClient.delete(`/vehicles/${encodeURIComponent(vehicleId)}`);
}
