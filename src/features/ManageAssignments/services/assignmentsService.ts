import { apiClient } from '../../../shared/services/apiClient';
import type { Assignment } from '../../../shared/types/domain';
import { extractArray } from '../../../shared/utils/validators';

export interface AssignmentFilterParams {
  activeOnly?: boolean;
  status?: string;
  start_date?: string;
  end_date?: string;
  page?: number;
  size?: number;
}

function normalize(raw: Record<string, unknown>): Assignment {
  return {
    id: String(raw.id ?? raw.assignment_id ?? raw.asignacion_id ?? ''),
    employee_id: String(raw.employee_id ?? raw.empleado_id ?? ''),
    vehicle_id: (raw.vehicle_id ?? raw.vehiculo_id ?? null) as string | null,
    driver_id: (raw.driver_id ?? raw.conductor_id ?? null) as string | null,
    vehicle_type: String(raw.vehicle_type ?? raw.tipo_vehiculo ?? ''),
    status: String(raw.status ?? raw.estado ?? 'PENDIENTE'),
    start_date: String(raw.start_date ?? raw.fecha_inicio ?? ''),
    end_date: String(raw.end_date ?? raw.fecha_fin ?? ''),
    origin: (raw.origin ?? null) as string | null,
    destination: (raw.destination ?? null) as string | null,
    created_at: (raw.created_at ?? null) as string | undefined,
  };
}

export async function listAssignments(params: AssignmentFilterParams): Promise<Assignment[]> {
  const endpoint = params.activeOnly ? '/assignment/active' : '/assignment';
  const query: Record<string, string | number> = {};
  if (params.status && params.status !== 'ALL') query.status = params.status;
  if (params.start_date) query.start_date = params.start_date;
  if (params.end_date) query.end_date = params.end_date;
  if (typeof params.page === 'number') query.page = params.page;
  if (typeof params.size === 'number') query.size = params.size;

  const { data } = await apiClient.get(endpoint, { params: query });
  return extractArray<Record<string, unknown>>(data).map(normalize);
}

export async function createAdminAssignment(payload: {
  employee_id: string;
  vehicle_type: string;
  start_date: string;
  end_date: string;
}): Promise<Assignment> {
  const { data } = await apiClient.post<Record<string, unknown>>('/assignment', payload);
  return normalize((data.data as Record<string, unknown>) ?? data);
}

export async function getAssignmentDetail(id: string): Promise<Assignment> {
  const { data } = await apiClient.get<Record<string, unknown>>(
    `/assignment/${encodeURIComponent(id)}`,
  );
  return normalize(data);
}

export async function cancelAssignmentAdmin(id: string): Promise<void> {
  await apiClient.put(`/assignment/${encodeURIComponent(id)}/status`, {
    estado: 'CANCELADA',
    status: 'CANCELADA',
  });
}
