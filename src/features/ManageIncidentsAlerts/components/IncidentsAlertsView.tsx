import { FiBell, FiCheck, FiRefreshCw, FiSend } from 'react-icons/fi';
import { AlertBanner } from '../../../shared/components/AlertBanner';
import { Button } from '../../../shared/components/Button';
import { CustomSelect } from '../../../shared/components/CustomSelect';
import { DataTable, type TableColumn } from '../../../shared/components/DataTable';
import { EmptyState } from '../../../shared/components/EmptyState';
import { Input } from '../../../shared/components/Input';
import { LoadingState } from '../../../shared/components/LoadingState';
import { Modal } from '../../../shared/components/Modal';
import { PageHeader } from '../../../shared/components/PageHeader';
import { StatCard } from '../../../shared/components/StatCard';
import { StatusText } from '../../../shared/components/StatusText';
import { TextArea } from '../../../shared/components/TextArea';
import type { Incident } from '../../../shared/types/domain';
import { formatDateTime, formatShortId } from '../../../shared/utils/formatters';
import { useIncidentsAlerts } from '../hooks/useIncidentsAlerts';
import {
  INCIDENT_SEVERITY_OPTIONS,
  MANUAL_NOTIFICATION_TYPES,
  MANUAL_RECIPIENT_ROLES,
  NOTIFICATION_ACK_OPTIONS,
  NOTIFICATION_SEVERITY_OPTIONS,
} from '../utils/incidentsAlertsUtils';
import '../styles/incidentsAlerts.css';

export function IncidentsAlertsView() {
  const {
    isAdmin,
    incidents,
    incidentsTotal,
    incidentsPage,
    setIncidentsPage,
    bySeverity,
    incidentSeverity,
    setIncidentSeverity,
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
  } = useIncidentsAlerts();

  const incidentColumns: TableColumn<Incident>[] = [
    {
      key: 'id',
      header: 'Incidente',
      render: (row) => (
        <span className="font-medium text-slate-900 tabular-nums" title={row.incident_id}>
          {formatShortId(row.incident_id)}
        </span>
      ),
    },
    {
      key: 'assignment',
      header: 'Asignación',
      render: (row) => (
        <span className="text-xs text-slate-600 tabular-nums" title={row.assignment_id}>
          {formatShortId(row.assignment_id)}
        </span>
      ),
    },
    {
      key: 'severity',
      header: 'Severidad',
      render: (row) => <StatusText status={row.severity} />,
    },
    {
      key: 'desc',
      header: 'Descripción',
      render: (row) => (
        <p className="max-w-xs truncate text-xs text-slate-700" title={row.description}>
          {row.description}
        </p>
      ),
    },
    {
      key: 'reported',
      header: 'Reportado',
      render: (row) => (
        <span className="text-xs text-slate-500 tabular-nums">
          {formatDateTime(row.reported_at)}
        </span>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Centro de incidentes y alertas tempranas"
        subtitle="Seguimiento de incidentes en ruta, protocolo automático de atención y bandeja de alertas tempranas."
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                loadIncidents();
                loadNotifications();
              }}
              icon={<FiRefreshCw className="h-3.5 w-3.5" />}
            >
              Actualizar
            </Button>
            {isAdmin ? (
              <Button
                size="sm"
                onClick={() => setManualModalOpen(true)}
                icon={<FiSend className="h-3.5 w-3.5" />}
              >
                Emitir alerta manual
              </Button>
            ) : null}
          </>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Incidentes graves"
          value={bySeverity.severe}
          helper="Activan interrupción de ruta"
          tone={bySeverity.severe > 0 ? 'danger' : 'default'}
        />
        <StatCard
          label="Incidentes leves"
          value={bySeverity.minor}
          helper="Sin detención operativa"
          tone="warning"
        />
        <StatCard
          label="Alertas críticas pendientes"
          value={notifStatus?.critical_alerts_pending ?? 0}
          helper="Requieren confirmación"
          tone={(notifStatus?.critical_alerts_pending ?? 0) > 0 ? 'danger' : 'default'}
        />
        <StatCard
          label="Notificaciones totales"
          value={notifStatus?.total_notifications ?? notifications.length}
          helper={
            notifStatus?.deliveries
              ? `Enviadas: ${notifStatus.deliveries.sent ?? 0} / Fallidas: ${notifStatus.deliveries.failed ?? 0}`
              : undefined
          }
        />
      </div>

      <div className="incidents-alerts-grid">
        {/* Panel izquierdo: Incidentes G5 */}
        <section className="space-y-3 min-w-0">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Historial de incidentes</h2>
            <div className="w-full sm:w-52">
              <CustomSelect
                value={incidentSeverity}
                options={INCIDENT_SEVERITY_OPTIONS}
                onChange={setIncidentSeverity}
              />
            </div>
          </div>

          {incidentsError ? (
            <AlertBanner
              variant="warning"
              title="Servicio de incidentes no disponible"
              message={incidentsError.message}
              onRetry={loadIncidents}
            />
          ) : null}

          <DataTable
            columns={incidentColumns}
            rows={incidents}
            rowKey={(row) => row.incident_id}
            loading={loadingIncidents}
            selectedRowKey={selectedIncident?.incident_id}
            onRowClick={inspectIncident}
            page={incidentsPage}
            size={12}
            total={incidentsTotal}
            onPageChange={setIncidentsPage}
            emptyTitle="Sin incidentes registrados"
            emptyDescription="Los reportes de incidentes leves y graves enviados desde ruta aparecerán aquí."
          />

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold text-slate-800">
              Protocolo automático ante incidente grave
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs text-slate-600 sm:grid-cols-4">
              <div className="rounded border border-slate-200 bg-slate-50 px-2.5 py-2">
                <p className="font-medium text-slate-900">1. Reporte en ruta</p>
                <p className="text-[11px] text-slate-500">Registro inmediato</p>
              </div>
              <div className="rounded border border-slate-200 bg-slate-50 px-2.5 py-2">
                <p className="font-medium text-slate-900">2. Recorrido</p>
                <p className="text-[11px] text-slate-500">Interrumpe ruta</p>
              </div>
              <div className="rounded border border-slate-200 bg-slate-50 px-2.5 py-2">
                <p className="font-medium text-slate-900">3. Vehículo y conductor</p>
                <p className="text-[11px] text-slate-500">Bloqueo preventivo</p>
              </div>
              <div className="rounded border border-slate-200 bg-slate-50 px-2.5 py-2">
                <p className="font-medium text-slate-900">4. Taller</p>
                <p className="text-[11px] text-slate-500">Orden correctiva</p>
              </div>
            </div>
          </div>
        </section>

        {/* Panel derecho: Bandeja de alertas G4 */}
        <section className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="mb-3 flex flex-col gap-2 border-b border-slate-100 pb-3">
            <h2 className="text-sm font-semibold text-slate-900">Bandeja de alertas tempranas</h2>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <CustomSelect
                value={notifSeverity}
                options={NOTIFICATION_SEVERITY_OPTIONS}
                onChange={setNotifSeverity}
              />
              <CustomSelect
                value={notifAck}
                options={NOTIFICATION_ACK_OPTIONS}
                onChange={setNotifAck}
              />
            </div>
          </div>

          {notifsError ? (
            <AlertBanner
              variant="warning"
              title="Servicio de notificaciones no disponible"
              message={notifsError.message}
              onRetry={loadNotifications}
            />
          ) : loadingNotifs ? (
            <LoadingState variant="spinner" label="Consultando alertas…" />
          ) : notifications.length === 0 ? (
            <EmptyState
              title="Sin alertas para el filtro actual"
              description="No existen notificaciones pendientes bajo los criterios seleccionados."
              icon={<FiBell className="h-5 w-5" />}
            />
          ) : (
            <ul className="space-y-2.5">
              {notifications.map((notif) => {
                const isPending = notif.acknowledgement_status.toUpperCase() === 'PENDING';
                const borderColor =
                  notif.severity === 'CRITICAL'
                    ? 'border-l-[#B91C1C]'
                    : notif.severity === 'WARNING'
                      ? 'border-l-[#D97706]'
                      : 'border-l-slate-400';

                return (
                  <li
                    key={notif.notification_id}
                    className={`rounded-md border border-slate-200 border-l-[3px] p-3 ${borderColor}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <StatusText status={notif.severity} />
                      <span className="text-[11px] text-slate-500 tabular-nums">
                        {formatDateTime(notif.created_at)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-800">{notif.message}</p>
                    <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span>
                        {notif.type} / Envío: {notif.delivery_status}
                      </span>
                      {isAdmin && isPending ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          loading={ackingId === notif.notification_id}
                          onClick={() => handleAck(notif.notification_id)}
                          icon={<FiCheck className="h-3 w-3" />}
                        >
                          Confirmar lectura
                        </Button>
                      ) : (
                        <StatusText status={notif.acknowledgement_status} />
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Modal: Detalle de incidente */}
      <Modal
        open={Boolean(selectedIncident)}
        onClose={() => setSelectedIncident(null)}
        title="Detalle del incidente"
        subtitle={selectedIncident?.incident_id}
      >
        {selectedIncident ? (
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <StatusText status={selectedIncident.severity} />
              <span className="text-slate-500 tabular-nums">
                {formatDateTime(selectedIncident.reported_at)}
              </span>
            </div>
            <div>
              <p className="text-slate-500">Asignación vinculada</p>
              <p className="mt-0.5 font-medium text-slate-900 tabular-nums break-all">
                {selectedIncident.assignment_id}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Descripción reportada</p>
              <p className="mt-1 rounded border border-slate-200 bg-slate-50 p-3 leading-relaxed text-slate-800">
                {selectedIncident.description}
              </p>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Modal: Emitir alerta manual */}
      <Modal
        open={manualModalOpen}
        onClose={() => setManualModalOpen(false)}
        title="Emitir notificación operativa manual"
        subtitle="Se encola en el despachador de alertas y queda visible en el tablero de seguimiento."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setManualModalOpen(false)}
              disabled={sendingManual}
            >
              Cancelar
            </Button>
            <Button type="submit" form="manual-alert-form" loading={sendingManual}>
              Emitir alerta
            </Button>
          </>
        }
      >
        <form id="manual-alert-form" onSubmit={handleSendManual} noValidate className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <CustomSelect
              label="Tipo de alerta"
              value={manualForm.type}
              options={MANUAL_NOTIFICATION_TYPES}
              onChange={(v) => setManualForm((p) => ({ ...p, type: v }))}
            />
            <CustomSelect
              label="Severidad"
              value={manualForm.severity}
              options={[
                { value: 'INFO', label: 'Informativa (INFO)' },
                { value: 'WARNING', label: 'Advertencia (WARNING)' },
                { value: 'CRITICAL', label: 'Crítica (CRITICAL)' },
              ]}
              onChange={(v) => setManualForm((p) => ({ ...p, severity: v }))}
            />
          </div>
          <CustomSelect
            label="Rol destinatario"
            value={manualForm.recipient_role}
            options={MANUAL_RECIPIENT_ROLES}
            onChange={(v) => setManualForm((p) => ({ ...p, recipient_role: v }))}
          />
          <Input
            label="ID de referencia (opcional)"
            name="notifRef"
            placeholder="Código de vehículo, orden o documento…"
            value={manualForm.reference_id}
            onChange={(e) => setManualForm((p) => ({ ...p, reference_id: e.target.value }))}
          />
          <TextArea
            label="Mensaje"
            name="notifMessage"
            maxLength={500}
            placeholder="Escribe el aviso operativo para el área destinataria…"
            value={manualForm.message}
            onChange={(e) => setManualForm((p) => ({ ...p, message: e.target.value }))}
            error={manualErrors.message}
            required
          />
        </form>
      </Modal>
    </div>
  );
}
