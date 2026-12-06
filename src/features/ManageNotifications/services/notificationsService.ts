import { apiClient } from '../../../shared/services/apiClient';
import type {
  FleetNotification,
  NotificationStatusSummary,
  PaginatedResult,
} from '../../../shared/types/domain';
import { extractArray, extractTotal } from '../../../shared/utils/validators';

export const NOTIFICATIONS_UPDATED_EVENT = 'fleetops:notifications-updated';

export function emitNotificationsUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(NOTIFICATIONS_UPDATED_EVENT));
  }
}

export interface NotificationsSummaryBreakdown {
  by_severity?: Record<string, number>;
  by_delivery_status?: Record<string, number>;
  by_acknowledgement_status?: Record<string, number>;
}

export interface NotificationsListResult extends PaginatedResult<FleetNotification> {
  breakdown?: NotificationsSummaryBreakdown;
}

export async function getNotificationsStatus(): Promise<NotificationStatusSummary> {
  const { data } = await apiClient.get<NotificationStatusSummary>('/notifications/status');
  return data;
}

export async function listNotifications(params: {
  severity?: string;
  acknowledgement_status?: string;
  type?: string;
  page?: number;
  size?: number;
}): Promise<NotificationsListResult> {
  const query: Record<string, string | number> = {
    page: params.page ?? 0,
    size: params.size ?? 25,
  };
  if (params.severity && params.severity !== 'ALL') query.severity = params.severity;
  if (params.acknowledgement_status && params.acknowledgement_status !== 'ALL') {
    query.acknowledgement_status = params.acknowledgement_status;
  }
  if (params.type && params.type !== 'ALL') {
    query.type = params.type;
  }

  const { data } = await apiClient.get<Record<string, unknown>>('/notifications', {
    params: query,
  });
  const items = extractArray<FleetNotification>(data);
  const breakdown = data?.summary as NotificationsSummaryBreakdown | undefined;

  return {
    items,
    page: typeof data?.page === 'number' ? data.page : 0,
    size: typeof data?.size === 'number' ? data.size : 25,
    total: extractTotal(data, items.length),
    breakdown,
  };
}

export async function acknowledgeNotification(notificationId: string): Promise<void> {
  await apiClient.put(`/notifications/${encodeURIComponent(notificationId)}/acknowledgement`);
  emitNotificationsUpdated();
}

export async function createManualNotification(payload: {
  type: string;
  severity: string;
  recipient_role: string;
  message: string;
  reference_id?: string;
}): Promise<FleetNotification> {
  const { data } = await apiClient.post<FleetNotification>('/notifications', payload);
  emitNotificationsUpdated();
  return data;
}
