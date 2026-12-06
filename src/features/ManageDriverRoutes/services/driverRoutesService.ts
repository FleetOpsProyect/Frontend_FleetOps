import { apiClient } from '../../../shared/services/apiClient';
import type { Assignment, Driver, RouteRecord, Vehicle } from '../../../shared/types/domain';
import { extractArray } from '../../../shared/utils/validators';

export async function fetchMyRoutes(estado?: string): Promise<RouteRecord[]> {
  const params: Record<string, string | number> = { page: 0, size: 50 };
  if (estado && estado !== 'ALL') params.estado = estado;
  const { data } = await apiClient.get('/route', { params });
  return extractArray<RouteRecord>(data);
}

export async function fetchRouteById(routeId: string): Promise<RouteRecord> {
  const { data } = await apiClient.get<RouteRecord>(`/route/${encodeURIComponent(routeId)}`);
  return data;
}

export async function fetchRouteByAssignment(assignmentId: string): Promise<RouteRecord> {
  const { data } = await apiClient.get<RouteRecord>(
    `/route/assignment/${encodeURIComponent(assignmentId)}`,
  );
  return data;
}

export async function startRouteOrder(asignacionId: string): Promise<RouteRecord> {
  const { data } = await apiClient.post<RouteRecord>('/route/start', {
    asignacion_id: asignacionId,
  });
  return data;
}

export async function finishRouteOrder(payload: {
  asignacion_id: string;
  destino_latitud?: number;
  destino_longitud?: number;
}): Promise<RouteRecord> {
  const { data } = await apiClient.post<RouteRecord>('/route', payload);
  return data;
}

export async function fetchDriverAssignments(driverId?: string | null): Promise<Assignment[]> {
  const params = driverId ? { driver_id: driverId } : undefined;
  const { data } = await apiClient.get('/assignment', { params });
  return extractArray<Record<string, unknown>>(data).map((raw) => ({
    id: String(raw.id ?? raw.assignment_id ?? raw.asignacion_id ?? ''),
    employee_id: String(raw.employee_id ?? raw.empleado_id ?? ''),
    vehicle_id: (raw.vehicle_id ?? raw.vehiculo_id ?? null) as string | null,
    driver_id: (raw.driver_id ?? raw.conductor_id ?? null) as string | null,
    vehicle_type: String(raw.vehicle_type ?? raw.tipo_vehiculo ?? ''),
    status: String(raw.status ?? raw.estado ?? 'PENDIENTE'),
    start_date: String(raw.start_date ?? raw.fecha_inicio ?? ''),
    end_date: String(raw.end_date ?? raw.fecha_fin ?? ''),
    created_at: (raw.created_at ?? null) as string | undefined,
  }));
}

export async function fetchOwnDriverProfile(driverId: string): Promise<Driver> {
  const { data } = await apiClient.get<Driver>(`/drivers/${encodeURIComponent(driverId)}`);
  return data;
}

export async function fetchVehicleById(vehicleId: string): Promise<Vehicle> {
  const { data } = await apiClient.get<Vehicle>(`/vehicles/${encodeURIComponent(vehicleId)}`);
  return data;
}
