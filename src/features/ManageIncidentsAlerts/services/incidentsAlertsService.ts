import { apiClient } from '../../../shared/services/apiClient';
import type {
  FleetNotification,
  Incident,
  NotificationStatusSummary,
  PaginatedResult,
} from '../../../shared/types/domain';
import { extractArray, extractTotal } from '../../../shared/utils/validators';

export async function listIncidents(params: {
  severity?: string;
  assignment_id?: string;
  page?: number;
  size?: number;
}): Promise<PaginatedResult<Incident> & { bySeverity: { minor: number; severe: number } }> {
  const query: Record<string, string | number> = {
    page: params.page ?? 0,
    size: params.size ?? 15,
  };
  if (params.severity && params.severity !== 'ALL') query.severity = params.severity;
  if (params.assignment_id) query.assignment_id = params.assignment_id;

  const { data } = await apiClient.get<Record<string, unknown>>('/incidents', { params: query });
  const items = extractArray<Incident>(data);
  const summary = data?.summary as { by_severity?: { minor?: number; severe?: number } } | undefined;

  return {
    items,
    page: typeof data?.page === 'number' ? data.page : 0,
    size: typeof data?.size === 'number' ? data.size : 15,
    total: extractTotal(data, items.length),
    bySeverity: {
      minor: summary?.by_severity?.minor ?? 0,
      severe: summary?.by_severity?.severe ?? 0,
    },
  };
}

export async function getIncidentDetail(id: string): Promise<Incident> {
  const { data } = await apiClient.get<Incident>(`/incidents/${encodeURIComponent(id)}`);
  return data;
}

export async function getNotificationsStatus(): Promise<NotificationStatusSummary> {
  const { data } = await apiClient.get<NotificationStatusSummary>('/notifications/status');
  return data;
}

export async function listNotifications(params: {
  severity?: string;
  acknowledgement_status?: string;
  page?: number;
  size?: number;
}): Promise<PaginatedResult<FleetNotification>> {
  const query: Record<string, string | number> = {
    page: params.page ?? 0,
    size: params.size ?? 15,
  };
  if (params.severity && params.severity !== 'ALL') query.severity = params.severity;
  if (params.acknowledgement_status && params.acknowledgement_status !== 'ALL') {
    query.acknowledgement_status = params.acknowledgement_status;
  }

  const { data } = await apiClient.get<Record<string, unknown>>('/notifications', {
    params: query,
  });
  const items = extractArray<FleetNotification>(data);
  return {
    items,
    page: typeof data?.page === 'number' ? data.page : 0,
    size: typeof data?.size === 'number' ? data.size : 15,
    total: extractTotal(data, items.length),
  };
}

export async function acknowledgeNotification(notificationId: string): Promise<void> {
  await apiClient.put(`/notifications/${encodeURIComponent(notificationId)}/acknowledgement`);
}

export async function createManualNotification(payload: {
  type: string;
  severity: string;
  recipient_role: string;
  message: string;
  reference_id?: string;
}): Promise<FleetNotification> {
  const { data } = await apiClient.post<FleetNotification>('/notifications', payload);
  return data;
}
