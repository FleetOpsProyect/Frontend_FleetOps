import { apiClient } from '../../../shared/services/apiClient';
import type {
  MaintenanceLog,
  MaintenanceOrder,
  MaintenanceRule,
  PaginatedResult,
  Technician,
} from '../../../shared/types/domain';
import { extractArray, extractTotal } from '../../../shared/utils/validators';

export async function listMaintenanceOrders(params: {
  onlyMine?: boolean;
  status?: string;
  maintenance_type?: string;
  page?: number;
  size?: number;
}): Promise<PaginatedResult<MaintenanceOrder> & { summary?: Record<string, unknown> }> {
  const endpoint = params.onlyMine ? '/maintenance/my_orders' : '/maintenance';
  const query: Record<string, string | number> = {
    page: params.page ?? 0,
    size: params.size ?? 15,
  };
  if (params.status && params.status !== 'ALL') query.status = params.status;
  if (!params.onlyMine && params.maintenance_type && params.maintenance_type !== 'ALL') {
    query.maintenance_type = params.maintenance_type;
  }

  const { data } = await apiClient.get<Record<string, unknown>>(endpoint, { params: query });
  const items = extractArray<MaintenanceOrder>(data);
  return {
    items,
    page: typeof data?.page === 'number' ? data.page : 0,
    size: typeof data?.size === 'number' ? data.size : 15,
    total: extractTotal(data, items.length),
    summary: (data?.resumen ?? data?.summary) as Record<string, unknown> | undefined,
  };
}

export async function getMaintenanceOrderDetail(orderId: string): Promise<MaintenanceOrder> {
  const { data } = await apiClient.get<MaintenanceOrder>(
    `/maintenance/${encodeURIComponent(orderId)}`,
  );
  return data;
}

export async function createManualMaintenanceOrder(payload: {
  vehicle_id: string;
  maintenance_type: string;
  description: string;
  technician_id?: string;
}): Promise<MaintenanceOrder> {
  const { data } = await apiClient.post<MaintenanceOrder>('/maintenance', payload);
  return data;
}

export async function assignOrderTechnician(
  orderId: string,
  technicianId: string,
): Promise<MaintenanceOrder> {
  const { data } = await apiClient.put<MaintenanceOrder>(
    `/maintenance/${encodeURIComponent(orderId)}/technician`,
    { technician_id: technicianId },
  );
  return data;
}

export async function updateMaintenanceStatus(
  orderId: string,
  status: 'EN_PROCESO' | 'COMPLETADO',
): Promise<MaintenanceOrder> {
  const { data } = await apiClient.put<MaintenanceOrder>(
    `/maintenance/${encodeURIComponent(orderId)}/status`,
    { status },
  );
  return data;
}

export async function addMaintenanceLog(
  orderId: string,
  payload: { log_type: string; notes: string; cost_delta?: number },
): Promise<MaintenanceLog> {
  const { data } = await apiClient.post<MaintenanceLog>(
    `/maintenance/${encodeURIComponent(orderId)}/logs`,
    payload,
  );
  return data;
}

export async function listMaintenanceRules(): Promise<MaintenanceRule[]> {
  const { data } = await apiClient.get('/maintenance/rules', { params: { page: 0, size: 50 } });
  return extractArray<MaintenanceRule>(data);
}

export async function createMaintenanceRule(payload: {
  scope_type: string;
  vehicle_category?: string;
  vehicle_id?: string;
  mileage_interval_km?: number;
  time_interval_days?: number;
}): Promise<MaintenanceRule> {
  const { data } = await apiClient.post<MaintenanceRule>('/maintenance/rules', payload);
  return data;
}

export async function updateMaintenanceRule(
  ruleId: string,
  payload: { mileage_interval_km?: number; time_interval_days?: number; is_active?: boolean },
): Promise<MaintenanceRule> {
  const { data } = await apiClient.put<MaintenanceRule>(
    `/maintenance/rules/${encodeURIComponent(ruleId)}`,
    payload,
  );
  return data;
}

export async function listTechnicians(): Promise<Technician[]> {
  const { data } = await apiClient.get('/technicians', { params: { page: 0, size: 50 } });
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
