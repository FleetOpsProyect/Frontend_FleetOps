import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../../../shared/context/AuthContext';
import { useToast } from '../../../shared/context/ToastContext';
import type {
  FleetNotification,
  Incident,
  NormalizedApiError,
  NotificationStatusSummary,
} from '../../../shared/types/domain';
import { normalizeApiError } from '../../../shared/utils/errorHandler';
import {
  acknowledgeNotification,
  createManualNotification,
  getIncidentDetail,
  getNotificationsStatus,
  listIncidents,
  listNotifications,
} from '../services/incidentsAlertsService';
import { validateManualNotification } from '../utils/incidentsAlertsUtils';

export function useIncidentsAlerts() {
  const { session } = useAuth();
  const toast = useToast();
  const isAdmin = session?.role === 'FLEET_ADMIN';

  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [incidentsTotal, setIncidentsTotal] = useState(0);
  const [incidentsPage, setIncidentsPage] = useState(0);
  const [bySeverity, setBySeverity] = useState({ minor: 0, severe: 0 });
  const [incidentSeverity, setIncidentSeverity] = useState('ALL');
  const [loadingIncidents, setLoadingIncidents] = useState(true);
  const [incidentsError, setIncidentsError] = useState<NormalizedApiError | null>(null);
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);

  const [notifications, setNotifications] = useState<FleetNotification[]>([]);
  const [notifStatus, setNotifStatus] = useState<NotificationStatusSummary | null>(null);
  const [notifSeverity, setNotifSeverity] = useState('ALL');
  const [notifAck, setNotifAck] = useState('PENDING');
  const [loadingNotifs, setLoadingNotifs] = useState(true);
  const [notifsError, setNotifsError] = useState<NormalizedApiError | null>(null);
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

  const loadIncidents = useCallback(async () => {
    setLoadingIncidents(true);
    setIncidentsError(null);
    try {
      const res = await listIncidents({
        severity: incidentSeverity,
        page: incidentsPage,
        size: 12,
      });
      setIncidents(res.items);
      setIncidentsTotal(res.total);
      setBySeverity(res.bySeverity);
    } catch (err) {
      setIncidentsError(normalizeApiError(err));
    } finally {
      setLoadingIncidents(false);
    }
  }, [incidentSeverity, incidentsPage]);

  const loadNotifications = useCallback(async () => {
    setLoadingNotifs(true);
    setNotifsError(null);
    const [statusRes, listRes] = await Promise.allSettled([
      getNotificationsStatus(),
      listNotifications({
        severity: notifSeverity,
        acknowledgement_status: notifAck,
        page: 0,
        size: 15,
      }),
    ]);

    if (statusRes.status === 'fulfilled') setNotifStatus(statusRes.value);
    if (listRes.status === 'fulfilled') {
      setNotifications(listRes.value.items);
    } else {
      setNotifications([]);
      setNotifsError(normalizeApiError(listRes.reason));
    }
    setLoadingNotifs(false);
  }, [notifSeverity, notifAck]);

  useEffect(() => {
    loadIncidents();
  }, [loadIncidents]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const inspectIncident = async (item: Incident) => {
    setSelectedIncident(item);
    try {
      const fresh = await getIncidentDetail(item.incident_id);
      setSelectedIncident(fresh);
    } catch {
      // Mantiene datos existentes
    }
  };

  const handleAck = async (notificationId: string) => {
    setAckingId(notificationId);
    try {
      await acknowledgeNotification(notificationId);
      toast.success('Alerta marcada como atendida');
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
      toast.success('Notificación manual creada', 'Entró en cola de despacho de alertas.');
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

  return {
    isAdmin,
    incidents,
    incidentsTotal,
    incidentsPage,
    setIncidentsPage,
    bySeverity,
    incidentSeverity,
    setIncidentSeverity: (v: string) => {
      setIncidentSeverity(v);
      setIncidentsPage(0);
    },
    loadingIncidents,
    incidentsError,
    loadIncidents,
    selectedIncident,
    setSelectedIncident,
    inspectIncident,
    notifications,
    notifStatus,
    notifSeverity,
    setNotifSeverity,
    notifAck,
    setNotifAck,
    loadingNotifs,
    notifsError,
    loadNotifications,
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
