import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../../shared/context/AuthContext';
import { useToast } from '../../../shared/context/ToastContext';
import { useDebounce } from '../../../shared/hooks/useDebounce';
import type {
  FleetNotification,
  NormalizedApiError,
  NotificationStatusSummary,
} from '../../../shared/types/domain';
import { normalizeApiError } from '../../../shared/utils/errorHandler';
import { fetchAllPages } from '../../../shared/utils/pagination';
import {
  acknowledgeNotification,
  createManualNotification,
  getNotificationsStatus,
  listNotifications,
  type NotificationsSummaryBreakdown,
} from '../services/notificationsService';
import { validateManualNotification } from '../utils/notificationsUtils';

export type AckFilterTab = 'ALL' | 'PENDING' | 'ACKNOWLEDGED';

export function useNotifications() {
  const { session } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const isAdmin = session?.role === 'FLEET_ADMIN';

  const [notifications, setNotifications] = useState<FleetNotification[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [statusSummary, setStatusSummary] = useState<NotificationStatusSummary | null>(null);
  const [breakdown, setBreakdown] = useState<NotificationsSummaryBreakdown | null>(null);

  const [ackTab, setAckTab] = useState<AckFilterTab>('ALL');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 200);
  const isClientFiltering = debouncedSearch.trim().length > 0 || typeFilter !== 'ALL';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<NormalizedApiError | null>(null);
  const [selectedNotification, setSelectedNotification] = useState<FleetNotification | null>(null);
  const [ackingId, setAckingId] = useState<string | null>(null);

  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [manualForm, setManualForm] = useState({
    type: 'GENERAL',
    severity: 'WARNING',
    recipient_role: 'FLEET_ADMINISTRATOR',
    message: '',
    reference_id: '',
  });
  const [manualErrors, setManualErrors] = useState<Record<string, string>>({});
  const [sendingManual, setSendingManual] = useState(false);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [statusRes, listRes] = await Promise.allSettled([
      getNotificationsStatus(),
      isClientFiltering
        ? fetchAllPages(
            (p, s) =>
              listNotifications({
                severity: severityFilter,
                acknowledgement_status: ackTab,
                type: typeFilter,
                page: p,
                size: s,
              }),
            { pageSize: 100 },
          ).then((items) => ({
            items,
            page: 0,
            size: items.length,
            total: items.length,
            breakdown: undefined,
          }))
        : listNotifications({
            severity: severityFilter,
            acknowledgement_status: ackTab,
            type: typeFilter,
            page,
            size: 25,
          }),
    ]);

    if (statusRes.status === 'fulfilled') {
      setStatusSummary(statusRes.value);
    }

    if (listRes.status === 'fulfilled') {
      setNotifications(listRes.value.items);
      setTotal(listRes.value.total);
      if (listRes.value.breakdown) {
        setBreakdown(listRes.value.breakdown);
      }
    } else {
      setNotifications([]);
      setTotal(0);
      setError(normalizeApiError(listRes.reason));
    }
    setLoading(false);
  }, [severityFilter, ackTab, typeFilter, page, isClientFiltering]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  // Si llega ?id=<notification_id> desde la campanita del sidebar, abre automáticamente esa notificación
  const targetId = searchParams.get('id');
  useEffect(() => {
    if (!targetId || notifications.length === 0) return;
    const found = notifications.find((n) => n.notification_id === targetId);
    if (found) {
      setSelectedNotification(found);
      const next = new URLSearchParams(searchParams);
      next.delete('id');
      setSearchParams(next, { replace: true });
    }
  }, [targetId, notifications, searchParams, setSearchParams]);

  const filteredMatches = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return notifications.filter((item) => {
      if (typeFilter !== 'ALL' && (item.type ?? '').toUpperCase() !== typeFilter) {
        return false;
      }
      if (!q) return true;
      const hay = [
        item.subject,
        item.message,
        item.recipient_email,
        item.recipient_role,
        item.type,
        item.reference_id,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [notifications, debouncedSearch, typeFilter]);

  const displayedNotifications = useMemo(() => {
    if (!isClientFiltering) return filteredMatches;
    const start = page * 25;
    return filteredMatches.slice(start, start + 25);
  }, [filteredMatches, isClientFiltering, page]);

  const effectiveTotal = isClientFiltering ? filteredMatches.length : total;

  const handleAck = async (notificationId: string) => {
    setAckingId(notificationId);
    try {
      await acknowledgeNotification(notificationId);
      toast.success('Notificación confirmada como leída');
      if (selectedNotification?.notification_id === notificationId) {
        setSelectedNotification((prev) =>
          prev
            ? {
                ...prev,
                acknowledgement_status: 'ACKNOWLEDGED',
                acknowledged_at: new Date().toISOString(),
              }
            : null,
        );
      }
      await loadNotifications();
    } catch (err) {
      toast.error('No se pudo confirmar la lectura', normalizeApiError(err).message);
    } finally {
      setAckingId(null);
    }
  };

  const handleSendManual = async (event: FormEvent) => {
    event.preventDefault();
    const errors = validateManualNotification(manualForm);
    setManualErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSendingManual(true);
    try {
      await createManualNotification({
        type: manualForm.type,
        severity: manualForm.severity,
        recipient_role: manualForm.recipient_role,
        message: manualForm.message.trim(),
        reference_id: manualForm.reference_id.trim() || undefined,
      });
      toast.success('Alerta manual enviada', 'Se registró en la bandeja de notificaciones.');
      setManualModalOpen(false);
      setManualForm({
        type: 'GENERAL',
        severity: 'WARNING',
        recipient_role: 'FLEET_ADMINISTRATOR',
        message: '',
        reference_id: '',
      });
      await loadNotifications();
    } catch (err) {
      toast.error('No se pudo crear la notificación', normalizeApiError(err).message);
    } finally {
      setSendingManual(false);
    }
  };

  const pendingCount = breakdown?.by_acknowledgement_status?.PENDING ?? 0;
  const acknowledgedCount = breakdown?.by_acknowledgement_status?.ACKNOWLEDGED ?? 0;

  return {
    isAdmin,
    notifications: displayedNotifications,
    rawCount: notifications.length,
    total: effectiveTotal,
    page,
    setPage,
    statusSummary,
    pendingCount,
    acknowledgedCount,
    ackTab,
    setAckTab: (v: AckFilterTab) => {
      setAckTab(v);
      setPage(0);
    },
    severityFilter,
    setSeverityFilter: (v: string) => {
      setSeverityFilter(v);
      setPage(0);
    },
    typeFilter,
    setTypeFilter: (v: string) => {
      setTypeFilter(v);
      setPage(0);
    },
    searchQuery,
    setSearchQuery: (v: string) => {
      setSearchQuery(v);
      setPage(0);
    },
    loading,
    error,
    loadNotifications,
    selectedNotification,
    setSelectedNotification,
    ackingId,
    handleAck,
    manualModalOpen,
    setManualModalOpen,
    manualForm,
    setManualForm,
    manualErrors,
    sendingManual,
    handleSendManual,
  };
}
