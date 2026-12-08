import { apiClient } from '../../../shared/services/apiClient';
import type {
  MaintenanceLog,
  MaintenanceOrder,
  MaintenanceRule,
  PaginatedResult,
  Technician,
} from '../../../shared/types/domain';
import { extractArray, extractTotal } from '../../../shared/utils/validators';
import { normalizeOrder } from '../utils/maintenanceUtils';

/**
 * G3 Maintenance API contract notes:
 * - Pagination is 1-based (`page` >= 1). The UI keeps 0-based pages and converts here.
 * - Order filters are `estado` and `tipo_mantenimiento`; responses use English enum names
 *   (SCHEDULED_PENDING, IN_PROGRESS...), normalized to the Spanish contract values the UI uses.
 */
const MAX_PAGE_SIZE = 100;

export interface OrderFilters {
  status?: string;
  maintenance_type?: string;
  technician_id?: string;
  vehicle_id?: string;
}

export async function listMaintenanceOrders(
  params: OrderFilters & { onlyMine?: boolean; page?: number; size?: number },
): Promise<PaginatedResult<MaintenanceOrder> & { summary?: Record<string, unknown> }> {
  const endpoint = params.onlyMine ? '/maintenance/my_orders' : '/maintenance';
  const size = params.size ?? 15;
  const query: Record<string, string | number> = {
    page: (params.page ?? 0) + 1,
    size,
  };
  if (params.status && params.status !== 'ALL') query.estado = params.status;
  if (!params.onlyMine) {
    if (params.maintenance_type && params.maintenance_type !== 'ALL') {
      query.tipo_mantenimiento = params.maintenance_type;
    }
    if (params.technician_id && params.technician_id !== 'ALL') query.tecnico_id = params.technician_id;
    if (params.vehicle_id?.trim()) query.vehiculo_id = params.vehicle_id.trim();
  }

  const { data } = await apiClient.get<Record<string, unknown>>(endpoint, { params: query });
  const items = extractArray<MaintenanceOrder>(data).map(normalizeOrder);
  return {
    items,
    page: typeof data?.page === 'number' ? data.page - 1 : 0,
    size: typeof data?.size === 'number' ? data.size : size,
    total: extractTotal(data, items.length),
    summary: (data?.resumen ?? data?.summary) as Record<string, unknown> | undefined,
  };
}

export async function getMaintenanceOrderDetail(orderId: string): Promise<MaintenanceOrder> {
  const { data } = await apiClient.get<MaintenanceOrder>(
    `/maintenance/${encodeURIComponent(orderId)}`,
  );
  return normalizeOrder(data);
}

export async function createManualMaintenanceOrder(payload: {
  vehicle_id: string;
  maintenance_type: string;
  description: string;
  assigned_workshop: string;
  technician_id?: string;
}): Promise<{ orden_id: string; mensaje?: string }> {
  const { data } = await apiClient.post<{ orden_id: string; mensaje?: string }>('/maintenance', {
    vehiculo_id: payload.vehicle_id,
    tipo_mantenimiento: payload.maintenance_type,
    descripcion: payload.description,
    taller_asignado: payload.assigned_workshop,
    tecnico_id: payload.technician_id || undefined,
  });
  return data;
}

export async function assignOrderTechnician(orderId: string, technicianId: string): Promise<void> {
  await apiClient.put(`/maintenance/${encodeURIComponent(orderId)}/technician`, {
    tecnico_id: technicianId,
  });
}

export async function updateMaintenanceStatus(
  orderId: string,
  status: 'EN_PROCESO' | 'COMPLETADO',
): Promise<void> {
  await apiClient.put(`/maintenance/${encodeURIComponent(orderId)}/status`, { estado: status });
}

export async function addMaintenanceLog(
  orderId: string,
  payload: {
    log_type: string;
    notes: string;
    cost_delta?: number;
    attachments?: { file_url: string; file_name: string }[];
  },
): Promise<MaintenanceLog> {
  const { data } = await apiClient.post<MaintenanceLog>(
    `/maintenance/${encodeURIComponent(orderId)}/logs`,
    payload,
  );
  return data;
}

/** Runs the preventive inspection (HU-02) now; it is synchronous and answers 204 when done. */
export async function runPreventiveInspection(): Promise<void> {
  await apiClient.post('/maintenance/inspections');
}

export async function listMaintenanceRules(): Promise<MaintenanceRule[]> {
  const { data } = await apiClient.get('/maintenance/rules', {
    params: { page: 1, size: MAX_PAGE_SIZE },
  });
  return extractArray<MaintenanceRule>(data);
}

export async function createMaintenanceRule(payload: {
  scope_type: string;
  vehicle_category?: string;
  vehicle_id?: string;
  mileage_interval_km: number;
  time_interval_days: number;
  routine_description?: string;
}): Promise<MaintenanceRule> {
  const { data } = await apiClient.post<MaintenanceRule>('/maintenance/rules', payload);
  return data;
}

/** Both thresholds are required by the API; description and active flag keep their value when omitted. */
export async function updateMaintenanceRule(
  ruleId: string,
  payload: {
    mileage_interval_km: number;
    time_interval_days: number;
    routine_description?: string;
    is_active?: boolean;
  },
): Promise<MaintenanceRule> {
  const { data } = await apiClient.put<MaintenanceRule>(
    `/maintenance/rules/${encodeURIComponent(ruleId)}`,
    payload,
  );
  return data;
}

export async function listTechnicians(): Promise<Technician[]> {
  const { data } = await apiClient.get('/technicians', {
    params: { page: 1, size: MAX_PAGE_SIZE },
  });
  return extractArray<Technician>(data);
}

export async function createTechnician(payload: {
  name: string;
  email: string;
  phone_number?: string;
}): Promise<Technician> {
  const { data } = await apiClient.post<Technician>('/technicians', payload);
  return data;
}
