import {
  FiCheck,
  FiInbox,
  FiMail,
  FiRefreshCw,
  FiSearch,
  FiSend,
} from 'react-icons/fi';
import { AlertBanner } from '../../../shared/components/AlertBanner';
import { Button } from '../../../shared/components/Button';
import { CopyableId } from '../../../shared/components/CopyableId';
import { CustomSelect } from '../../../shared/components/CustomSelect';
import { EmptyState } from '../../../shared/components/EmptyState';
import { Input } from '../../../shared/components/Input';
import { LoadingState } from '../../../shared/components/LoadingState';
import { Modal } from '../../../shared/components/Modal';
import { PageHeader } from '../../../shared/components/PageHeader';
import { StatCard } from '../../../shared/components/StatCard';
import { StatusText } from '../../../shared/components/StatusText';
import { TextArea } from '../../../shared/components/TextArea';
import { formatDateTime } from '../../../shared/utils/formatters';
import { useNotifications, type AckFilterTab } from '../hooks/useNotifications';
import {
  formatDeliveryStatus,
  formatNotificationType,
  formatRecipientRole,
  MANUAL_NOTIFICATION_TYPES,
  MANUAL_RECIPIENT_ROLES,
  NOTIFICATION_SEVERITY_OPTIONS,
  NOTIFICATION_TYPE_OPTIONS,
} from '../utils/notificationsUtils';
import '../styles/notifications.css';

function formatCompactInboxDate(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  const day = d.toLocaleDateString('es-CO', { day: '2-digit', month: 'short' }).replace('.', '');
  const time = d.toLocaleTimeString('es-CO', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `${day} · ${time}`;
}

function cleanSubject(subject?: string | null, fallbackType?: string | null): string {
  const cleaned = (subject ?? '').replace(/\[FleetOps\]\s*/gi, '').trim();
  if (cleaned) return cleaned;
  return `${formatNotificationType(fallbackType)} — Alerta operativa`;
}

export function NotificationsInboxView() {
  const {
    isAdmin,
    notifications,
    total,
    page,
    setPage,
    statusSummary,
    pendingCount,
    acknowledgedCount,
    ackTab,
    setAckTab,
    severityFilter,
    setSeverityFilter,
    typeFilter,
    setTypeFilter,
    searchQuery,
    setSearchQuery,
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
  } = useNotifications();

  const tabs: Array<{ id: AckFilterTab; label: string; count?: number }> = [
    { id: 'ALL', label: 'Recibidos', count: statusSummary?.total_notifications ?? total },
    { id: 'PENDING', label: 'Sin leer', count: pendingCount },
    { id: 'ACKNOWLEDGED', label: 'Confirmados', count: acknowledgedCount },
  ];

  const totalPages = Math.max(1, Math.ceil(total / 25));

  return (
    <div>
      <PageHeader
        title="Bandeja de notificaciones"
        subtitle="Alertas operativas, eventos de combustible, vencimientos documentales y avisos del sistema."
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={loadNotifications}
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
          label="Sin leer"
          value={pendingCount}
          helper="Pendientes de confirmación"
          tone={pendingCount > 0 ? 'positive' : 'default'}
        />
        <StatCard
          label="Críticas pendientes"
          value={statusSummary?.critical_alerts_pending ?? 0}
          helper="Requieren atención prioritaria"
          tone={(statusSummary?.critical_alerts_pending ?? 0) > 0 ? 'danger' : 'default'}
        />
        <StatCard
          label="Correos enviados"
          value={statusSummary?.deliveries?.sent ?? 0}
          helper={`Total registradas: ${statusSummary?.total_notifications ?? total}`}
        />
        <StatCard
          label="Entregas fallidas"
          value={statusSummary?.deliveries?.failed ?? 0}
          helper="Revisar destinatario configurado"
          tone={(statusSummary?.deliveries?.failed ?? 0) > 0 ? 'warning' : 'default'}
        />
      </div>

      {/* Bandeja de entrada estilo Gmail */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        {/* Fila 1: Pestañas limpias sin quiebre de línea */}
        <div className="flex items-center gap-6 overflow-x-auto border-b border-slate-200 px-5">
          {tabs.map((tab) => {
            const active = ackTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setAckTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 py-3 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-[#15803D] text-slate-900'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.count === 'number' ? (
                  <span
                    className={`text-[11px] tabular-nums ${
                      active ? 'font-semibold text-[#15803D]' : 'text-slate-400'
                    }`}
                  >
                    {tab.count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Fila 2: Buscador amplio + filtros con texto completo */}
        <div className="flex flex-col gap-2.5 border-b border-slate-200 bg-slate-50/60 px-5 py-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 min-w-0">
            <FiSearch
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar por asunto, mensaje, placa o correo…"
              aria-label="Buscar notificaciones"
              className="w-full rounded-md border border-slate-300 bg-white py-1.5 pr-3 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:shrink-0">
            <div className="sm:w-48">
              <CustomSelect
                value={severityFilter}
                options={NOTIFICATION_SEVERITY_OPTIONS}
                onChange={setSeverityFilter}
              />
            </div>
            <div className="sm:w-48">
              <CustomSelect
                value={typeFilter}
                options={NOTIFICATION_TYPE_OPTIONS}
                onChange={setTypeFilter}
              />
            </div>
          </div>
        </div>

        {error ? (
          <div className="p-5">
            <AlertBanner
              variant={error.isServiceUnavailable ? 'warning' : 'error'}
              title="No se pudo consultar la bandeja de notificaciones"
              message={error.message}
              onRetry={loadNotifications}
            />
          </div>
        ) : null}

        {loading && notifications.length === 0 ? (
          <div className="p-5">
            <LoadingState rows={6} />
          </div>
        ) : notifications.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={<FiInbox className="h-5 w-5" />}
              title="Bandeja vacía"
              description="No hay notificaciones que coincidan con los filtros seleccionados."
            />
          </div>
        ) : (
          <>
            <div
              className={`notifications-inbox-scroll max-h-[calc(100vh-330px)] min-h-[280px] overflow-y-auto transition-opacity duration-150 ${
                loading ? 'pointer-events-none opacity-55' : 'opacity-100'
              }`}
            >
              <ul className="divide-y divide-slate-200">
              {notifications.map((item) => {
                const isPending = (item.acknowledgement_status ?? '').toUpperCase() === 'PENDING';
                const isSelected = selectedNotification?.notification_id === item.notification_id;
                const subjectText = cleanSubject(item.subject, item.type);
                const recipientLabel =
                  item.recipient_email || formatRecipientRole(item.recipient_role);

                return (
                  <li
                    key={item.notification_id}
                    onClick={() => setSelectedNotification(item)}
                    className={`notifications-inbox-row cursor-pointer border-l-2 px-5 py-3.5 ${
                      isPending
                        ? 'notifications-inbox-row--unread border-l-emerald-600/55'
                        : 'notifications-inbox-row--read border-l-transparent'
                    } ${isSelected ? 'notifications-inbox-row--selected' : ''}`}
                  >
                    <div className="flex items-start gap-4">
                      {/* Columna 1: Módulo + Severidad (escritorio) */}
                      <div className="hidden w-32 shrink-0 flex-col gap-1 pt-0.5 md:flex">
                        <span className="truncate text-xs font-medium text-slate-700">
                          {formatNotificationType(item.type)}
                        </span>
                        <StatusText status={item.severity} />
                      </div>

                      {/* Columna 2: Asunto + extracto (espacio principal estilo Gmail) */}
                      <div className="min-w-0 flex-1">
                        <div className="mb-1 flex items-center justify-between gap-2 md:hidden">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-medium text-slate-500">
                              {formatNotificationType(item.type)}
                            </span>
                            <StatusText status={item.severity} />
                          </div>
                          <span className="shrink-0 text-[11px] text-slate-400 tabular-nums">
                            {formatCompactInboxDate(item.created_at)}
                          </span>
                        </div>

                        <p
                          className={`truncate text-[13px] ${
                            isPending ? 'font-semibold text-slate-900' : 'font-normal text-slate-700'
                          }`}
                        >
                          {subjectText}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {item.message}
                        </p>
                      </div>

                      {/* Columna 3: Fecha compacta + destinatario */}
                      <div className="hidden w-36 shrink-0 flex-col items-end gap-0.5 pt-0.5 text-right sm:flex">
                        <span
                          className={`whitespace-nowrap text-xs tabular-nums ${
                            isPending ? 'font-medium text-slate-800' : 'text-slate-500'
                          }`}
                        >
                          {formatCompactInboxDate(item.created_at)}
                        </span>
                        <span className="max-w-full truncate text-[11px] text-slate-400">
                          {recipientLabel}
                        </span>
                      </div>

                      {/* Columna 4: Acción rápida discreta */}
                      <div
                        className="flex shrink-0 items-center self-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {isPending ? (
                          <button
                            type="button"
                            disabled={ackingId === item.notification_id}
                            onClick={() => handleAck(item.notification_id)}
                            title="Marcar como leída"
                            aria-label="Marcar como leída"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 transition-colors hover:border-[#15803D] hover:bg-emerald-50 hover:text-[#15803D] disabled:opacity-50 cursor-pointer"
                          >
                            <FiCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        ) : (
                          <span
                            title="Confirmada"
                            className="inline-flex h-8 w-8 items-center justify-center text-slate-300"
                          >
                            <FiCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
              </ul>
            </div>

            {totalPages > 1 ? (
              <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/70 px-5 py-2.5 text-xs text-slate-600">
                <span className="tabular-nums">
                  Página {page + 1} de {totalPages} ({total} registros)
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page === 0}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                  >
                    Anterior
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page + 1 >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Siguiente
                  </Button>
                </div>
              </div>
            ) : null}
          </>
        )}
      </div>

      {/* Panel lateral de lectura detallada */}
      <Modal
        open={Boolean(selectedNotification)}
        onClose={() => setSelectedNotification(null)}
        title={
          selectedNotification
            ? cleanSubject(selectedNotification.subject, selectedNotification.type)
            : 'Detalle de notificación'
        }
        subtitle={
          selectedNotification
            ? `${formatNotificationType(selectedNotification.type)} · ${formatDateTime(selectedNotification.created_at)}`
            : undefined
        }
        footer={
          selectedNotification &&
          (selectedNotification.acknowledgement_status ?? '').toUpperCase() === 'PENDING' ? (
            <>
              <Button variant="secondary" onClick={() => setSelectedNotification(null)}>
                Cerrar
              </Button>
              <Button
                loading={ackingId === selectedNotification.notification_id}
                onClick={() => handleAck(selectedNotification.notification_id)}
                icon={<FiCheck className="h-3.5 w-3.5" />}
              >
                Confirmar lectura
              </Button>
            </>
          ) : (
            <Button variant="secondary" onClick={() => setSelectedNotification(null)}>
              Cerrar
            </Button>
          )
        }
      >
        {selectedNotification ? (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2 text-slate-600">
                <FiMail className="h-4 w-4 text-slate-400" aria-hidden="true" />
                <span>
                  Para:{' '}
                  <strong className="font-medium text-slate-900">
                    {selectedNotification.recipient_email ||
                      formatRecipientRole(selectedNotification.recipient_role)}
                  </strong>
                </span>
              </div>
              <StatusText status={selectedNotification.severity} />
            </div>

            <div className="rounded-md border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-800">
              {selectedNotification.message}
            </div>

            <dl className="grid grid-cols-1 gap-3 border-t border-slate-200 pt-3 sm:grid-cols-2">
              <div>
                <dt className="text-[11px] uppercase tracking-wider text-slate-400">
                  Rol destinatario
                </dt>
                <dd className="mt-0.5 font-medium text-slate-800">
                  {formatRecipientRole(selectedNotification.recipient_role)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-wider text-slate-400">
                  Estado de lectura
                </dt>
                <dd className="mt-0.5">
                  <StatusText status={selectedNotification.acknowledgement_status} />
                </dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-wider text-slate-400">
                  Despacho de correo
                </dt>
                <dd className="mt-0.5 font-medium text-slate-800">
                  {formatDeliveryStatus(selectedNotification.delivery_status)}
                  {selectedNotification.failure_reason
                    ? ` (${selectedNotification.failure_reason})`
                    : ''}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-wider text-slate-400">
                  Fecha de envío
                </dt>
                <dd className="mt-0.5 text-slate-700 tabular-nums">
                  {selectedNotification.sent_at
                    ? formatDateTime(selectedNotification.sent_at)
                    : 'Pendiente'}
                </dd>
              </div>
              {selectedNotification.reference_id ? (
                <div className="sm:col-span-2">
                  <dt className="text-[11px] uppercase tracking-wider text-slate-400">
                    Referencia asociada
                  </dt>
                  <dd className="mt-0.5">
                    <CopyableId value={selectedNotification.reference_id} />
                  </dd>
                </div>
              ) : null}
              <div className="sm:col-span-2">
                <dt className="text-[11px] uppercase tracking-wider text-slate-400">
                  Identificador
                </dt>
                <dd className="mt-0.5">
                  <CopyableId value={selectedNotification.notification_id} />
                </dd>
              </div>
            </dl>
          </div>
        ) : null}
      </Modal>

      {/* Emitir alerta manual (solo FLEET_ADMIN) */}
      <Modal
        open={manualModalOpen}
        onClose={() => setManualModalOpen(false)}
        title="Emitir alerta manual"
        subtitle="Envía una notificación operativa al rol correspondiente."
        footer={
          <>
            <Button variant="secondary" onClick={() => setManualModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="manual-notif-form" loading={sendingManual}>
              Enviar alerta
            </Button>
          </>
        }
      >
        <form id="manual-notif-form" onSubmit={handleSendManual} className="space-y-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <CustomSelect
              label="Módulo / Tipo"
              value={manualForm.type}
              options={MANUAL_NOTIFICATION_TYPES}
              onChange={(v) => setManualForm((p) => ({ ...p, type: v }))}
              error={manualErrors.type}
            />
            <CustomSelect
              label="Severidad"
              value={manualForm.severity}
              options={NOTIFICATION_SEVERITY_OPTIONS.filter((o) => o.value !== 'ALL')}
              onChange={(v) => setManualForm((p) => ({ ...p, severity: v }))}
              error={manualErrors.severity}
            />
          </div>
          <CustomSelect
            label="Rol destinatario"
            value={manualForm.recipient_role}
            options={MANUAL_RECIPIENT_ROLES}
            onChange={(v) => setManualForm((p) => ({ ...p, recipient_role: v }))}
            error={manualErrors.recipient_role}
          />
          <TextArea
            label="Mensaje de la alerta"
            required
            placeholder="Describe el aviso operativo para el equipo…"
            value={manualForm.message}
            onChange={(e) => setManualForm((p) => ({ ...p, message: e.target.value }))}
            error={manualErrors.message}
          />
          <Input
            label="ID de referencia (opcional)"
            placeholder="ID del vehículo, ruta o asignación"
            value={manualForm.reference_id}
            onChange={(e) => setManualForm((p) => ({ ...p, reference_id: e.target.value }))}
          />
        </form>
      </Modal>
    </div>
  );
}
