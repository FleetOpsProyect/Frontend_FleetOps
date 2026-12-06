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
import { CustomSelect } from '../../../shared/components/CustomSelect';
import { EmptyState } from '../../../shared/components/EmptyState';
import { Input } from '../../../shared/components/Input';
import { LoadingState } from '../../../shared/components/LoadingState';
import { Modal } from '../../../shared/components/Modal';
import { PageHeader } from '../../../shared/components/PageHeader';
import { StatCard } from '../../../shared/components/StatCard';
import { StatusText } from '../../../shared/components/StatusText';
import { TextArea } from '../../../shared/components/TextArea';
import { formatDateTime, formatShortId } from '../../../shared/utils/formatters';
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

      {/* Barra estilo bandeja de entrada (Gmail) */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-200 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-1 border-b border-slate-100 pb-2 lg:border-b-0 lg:pb-0">
            {tabs.map((tab) => {
              const active = ackTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAckTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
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

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:flex lg:items-center">
            <div className="relative sm:col-span-3 lg:w-64">
              <FiSearch
                className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar asunto, mensaje o correo…"
                aria-label="Buscar notificaciones"
                className="w-full rounded-md border border-slate-300 bg-white py-1.5 pr-3 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
              />
            </div>
            <div className="lg:w-44">
              <CustomSelect
                value={severityFilter}
                options={NOTIFICATION_SEVERITY_OPTIONS}
                onChange={setSeverityFilter}
              />
            </div>
            <div className="lg:w-44">
              <CustomSelect
                value={typeFilter}
                options={NOTIFICATION_TYPE_OPTIONS}
                onChange={setTypeFilter}
              />
            </div>
          </div>
        </div>

        {error ? (
          <div className="p-4">
            <AlertBanner
              variant={error.isServiceUnavailable ? 'warning' : 'error'}
              title="No se pudo consultar la bandeja de notificaciones"
              message={error.message}
              onRetry={loadNotifications}
            />
          </div>
        ) : null}

        {loading ? (
          <div className="p-5">
            <LoadingState rows={6} />
          </div>
        ) : notifications.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<FiInbox className="h-5 w-5" />}
              title="Bandeja vacía"
              description="No hay notificaciones que coincidan con los filtros seleccionados."
            />
          </div>
        ) : (
          <>
            {/* Encabezado de columnas en escritorio */}
            <div className="hidden grid-cols-[120px_1fr_170px_110px_145px_96px] items-center gap-3 border-b border-slate-200 bg-slate-50/80 px-4 py-2 text-[11px] font-medium uppercase tracking-wider text-slate-500 lg:grid">
              <span>Módulo</span>
              <span>Asunto y detalle</span>
              <span>Destinatario</span>
              <span>Severidad</span>
              <span>Fecha</span>
              <span className="text-right">Acción</span>
            </div>

            <ul className="divide-y divide-slate-200">
              {notifications.map((item) => {
                const isPending = (item.acknowledgement_status ?? '').toUpperCase() === 'PENDING';
                const isSelected = selectedNotification?.notification_id === item.notification_id;
                const subjectText =
                  item.subject?.replace(/^\[FleetOps\]\s*/i, '') ||
                  `${formatNotificationType(item.type)} — Alerta operativa`;

                return (
                  <li
                    key={item.notification_id}
                    onClick={() => setSelectedNotification(item)}
                    className={`notifications-inbox-row cursor-pointer border-l-2 px-4 py-3 ${
                      isPending
                        ? 'notifications-inbox-row--unread border-l-[#15803D]'
                        : 'notifications-inbox-row--read border-l-transparent'
                    } ${isSelected ? 'notifications-inbox-row--selected' : ''}`}
                  >
                    {/* Vista escritorio estilo fila Gmail */}
                    <div className="hidden grid-cols-[120px_1fr_170px_110px_145px_96px] items-center gap-3 lg:grid">
                      <span className="truncate text-xs font-medium text-slate-600">
                        {formatNotificationType(item.type)}
                      </span>

                      <div className="min-w-0">
                        <p
                          className={`truncate text-xs ${
                            isPending ? 'font-semibold text-slate-900' : 'font-normal text-slate-700'
                          }`}
                        >
                          {subjectText}
                          <span className="font-normal text-slate-400"> — {item.message}</span>
                        </p>
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-xs text-slate-600">
                          {item.recipient_email || formatRecipientRole(item.recipient_role)}
                        </p>
                      </div>

                      <div>
                        <StatusText status={item.severity} />
                      </div>

                      <span className="text-xs text-slate-500 tabular-nums">
                        {formatDateTime(item.created_at)}
                      </span>

                      <div
                        className="flex justify-end"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {isPending ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            loading={ackingId === item.notification_id}
                            onClick={() => handleAck(item.notification_id)}
                            icon={<FiCheck className="h-3.5 w-3.5" />}
                          >
                            Leer
                          </Button>
                        ) : (
                          <span className="text-[11px] text-slate-400">Confirmada</span>
                        )}
                      </div>
                    </div>

                    {/* Vista móvil/tablet */}
                    <div className="flex flex-col gap-1.5 lg:hidden">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                          {formatNotificationType(item.type)}
                        </span>
                        <span className="text-[11px] text-slate-400 tabular-nums">
                          {formatDateTime(item.created_at)}
                        </span>
                      </div>
                      <p
                        className={`text-xs ${
                          isPending ? 'font-semibold text-slate-900' : 'font-medium text-slate-700'
                        }`}
                      >
                        {subjectText}
                      </p>
                      <p className="line-clamp-2 text-xs text-slate-500">{item.message}</p>
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <StatusText status={item.severity} />
                        <div onClick={(e) => e.stopPropagation()}>
                          {isPending ? (
                            <Button
                              variant="secondary"
                              size="sm"
                              loading={ackingId === item.notification_id}
                              onClick={() => handleAck(item.notification_id)}
                              icon={<FiCheck className="h-3.5 w-3.5" />}
                            >
                              Confirmar
                            </Button>
                          ) : (
                            <span className="text-[11px] text-slate-400">Confirmada</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            {totalPages > 1 ? (
              <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/70 px-4 py-2.5 text-xs text-slate-600">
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

      {/* Panel de lectura detallada estilo correo */}
      <Modal
        open={Boolean(selectedNotification)}
        onClose={() => setSelectedNotification(null)}
        title={
          selectedNotification?.subject?.replace(/^\[FleetOps\]\s*/i, '') ||
          'Detalle de notificación'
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
                  <dd className="mt-0.5 font-mono text-[11px] text-slate-600 break-all">
                    {selectedNotification.reference_id}
                  </dd>
                </div>
              ) : null}
              <div className="sm:col-span-2">
                <dt className="text-[11px] uppercase tracking-wider text-slate-400">
                  Identificador
                </dt>
                <dd className="mt-0.5 text-slate-500 tabular-nums">
                  {formatShortId(selectedNotification.notification_id)}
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
