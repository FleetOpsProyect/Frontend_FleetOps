import { apiClient } from '../../../shared/services/apiClient';
import type { Assignment } from '../../../shared/types/domain';
import { extractArray } from '../../../shared/utils/validators';

export interface CreateAssignmentPayload {
  employee_id: string;
  vehicle_type: string;
  start_date: string;
  end_date: string;
}

function normalizeAssignment(raw: Record<string, unknown>): Assignment {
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

export async function fetchEmployeeAssignments(employeeId?: string): Promise<Assignment[]> {
  const params = employeeId ? { employee_id: employeeId } : undefined;
  const { data } = await apiClient.get('/assignment', { params });
  return extractArray<Record<string, unknown>>(data).map(normalizeAssignment);
}

export async function fetchAssignmentById(id: string): Promise<Assignment> {
  const { data } = await apiClient.get<Record<string, unknown>>(
    `/assignment/${encodeURIComponent(id)}`,
  );
  return normalizeAssignment(data);
}

export async function createAssignmentRequest(
  payload: CreateAssignmentPayload,
): Promise<Assignment> {
  const { data } = await apiClient.post<Record<string, unknown>>('/assignment', payload);
  return normalizeAssignment((data.data as Record<string, unknown>) ?? data);
}

export async function cancelPendingAssignment(id: string): Promise<void> {
  await apiClient.put(`/assignment/${encodeURIComponent(id)}/status`, {
    estado: 'CANCELADA',
    status: 'CANCELADA',
  });
}
