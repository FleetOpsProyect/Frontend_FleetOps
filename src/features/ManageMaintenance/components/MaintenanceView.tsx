import {
  FiCheckCircle,
  FiEdit2,
  FiPlay,
  FiPlus,
  FiRefreshCw,
  FiSearch,
  FiSliders,
  FiTool,
  FiUserPlus,
} from 'react-icons/fi';
import { AlertBanner } from '../../../shared/components/AlertBanner';
import { Button } from '../../../shared/components/Button';
import { ConfirmDialog } from '../../../shared/components/ConfirmDialog';
import { CopyableId } from '../../../shared/components/CopyableId';
import { CustomSelect } from '../../../shared/components/CustomSelect';
import { DataTable, type TableColumn } from '../../../shared/components/DataTable';
import { EmptyState } from '../../../shared/components/EmptyState';
import { Input } from '../../../shared/components/Input';
import { LoadingState } from '../../../shared/components/LoadingState';
import { Modal } from '../../../shared/components/Modal';
import { PageHeader } from '../../../shared/components/PageHeader';
import { StatCard } from '../../../shared/components/StatCard';
import { StatusText } from '../../../shared/components/StatusText';
import { TabNav } from '../../../shared/components/TabNav';
import { TextArea } from '../../../shared/components/TextArea';
import type { MaintenanceOrder, MaintenanceRule, Technician, Vehicle } from '../../../shared/types/domain';
import {
  formatCurrencyCOP,
  formatDateTime,
  formatNumber,
  formatShortId,
} from '../../../shared/utils/formatters';
import { useMaintenance, type MaintenanceTab } from '../hooks/useMaintenance';
import {
  MAINTENANCE_LOG_TYPES,
  MAINTENANCE_STATUS_OPTIONS,
  MAINTENANCE_TYPE_OPTIONS,
  OPEN_ORDER_STATUSES,
  ORDER_STEPS,
  RULE_CATEGORY_OPTIONS,
  TECHNICIAN_STATUS_OPTIONS,
  RULE_LIMITS,
  RULE_SCOPE_OPTIONS,
  ruleCategoryLabel,
} from '../utils/maintenanceUtils';
import '../styles/maintenance.css';

function summaryCount(summary: Record<string, unknown> | undefined, group: string, key: string) {
  const block = summary?.[group] as Record<string, unknown> | undefined;
  const value = block?.[key];
  return typeof value === 'number' ? value : 0;
}

export function MaintenanceView() {
  const m = useMaintenance();
  const {
    isAdmin,
    isTechnician,
    activeTab,
    setActiveTab,
    orders,
    ordersTotal,
    ordersPage,
    setOrdersPage,
    ordersSummary,
    selectedOrder,
    technicianById,
    vehicleById,
  } = m;

  const vehicleLabel = (vehicleId?: string | null) => {
    if (!vehicleId) return '—';
    const vehicle = vehicleById.get(vehicleId);
    return vehicle ? vehicle.plate : formatShortId(vehicleId);
  };

  const technicianLabel = (technicianId?: string | null) => {
    if (!technicianId) return 'Sin asignar';
    return technicianById.get(technicianId)?.name ?? formatShortId(technicianId);
  };

  const orderColumns: TableColumn<MaintenanceOrder>[] = [
    {
      key: 'id',
      header: 'Orden',
      render: (row) => (
        <span className="font-medium text-slate-900 tabular-nums">{formatShortId(row.id, 10)}</span>
      ),
    },
    {
      key: 'vehicle',
      header: 'Vehículo',
      render: (row) => (
        <span className="text-xs text-slate-700 tabular-nums">{vehicleLabel(row.vehicle_id)}</span>
      ),
    },
    {
      key: 'type',
      header: 'Tipo',
      render: (row) => <StatusText status={row.maintenance_type} />,
    },
    {
      key: 'status',
      header: 'Estado',
      render: (row) => <StatusText status={row.status} />,
    },
    ...(isAdmin
      ? [
          {
            key: 'technician',
            header: 'Técnico',
            render: (row: MaintenanceOrder) => (
              <span className="text-xs text-slate-700">{technicianLabel(row.technician_id)}</span>
            ),
          },
        ]
      : []),
    {
      key: 'cost',
      header: 'Costo',
      align: 'right',
      render: (row) => (
        <span className="text-xs text-slate-700 tabular-nums">
          {formatCurrencyCOP(row.total_cost)}
        </span>
      ),
    },
  ];

  const ruleColumns: TableColumn<MaintenanceRule>[] = [
    {
      key: 'scope',
      header: 'Alcance',
      render: (row) => (
        <div>
          <p className="text-sm font-medium text-slate-900">{row.scope_type}</p>
          <p className="text-xs text-slate-500">
            {row.vehicle_category
              ? ruleCategoryLabel(row.vehicle_category)
              : row.vehicle_id
                ? vehicleLabel(row.vehicle_id)
                : 'Toda la flota'}
          </p>
        </div>
      ),
    },
    {
      key: 'km',
      header: 'Umbral kilometraje',
      align: 'right',
      render: (row) => (
        <span className="text-xs text-slate-700 tabular-nums">
          {row.mileage_interval_km ? formatNumber(row.mileage_interval_km, 'km') : '—'}
        </span>
      ),
    },
    {
      key: 'days',
      header: 'Umbral tiempo',
      align: 'right',
      render: (row) => (
        <span className="text-xs text-slate-700 tabular-nums">
          {row.time_interval_days ? `${row.time_interval_days} días` : '—'}
        </span>
      ),
    },
    {
      key: 'active',
      header: 'Estado',
      render: (row) => (
        <StatusText
          label={row.is_active ? 'Activa' : 'Inactiva'}
          tone={row.is_active ? 'positive' : 'neutral'}
        />
      ),
    },
    {
      key: 'action',
      header: 'Acción',
      align: 'right',
      render: (row) => (
        <div className="flex justify-end gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => m.openEditRule(row)}
            icon={<FiEdit2 className="h-3.5 w-3.5" />}
          >
            Editar
          </Button>
          {row.scope_type === 'GLOBAL' ? (
            <span className="self-center text-xs text-slate-400">Obligatoria</span>
          ) : (
            <Button variant="ghost" size="sm" onClick={() => m.handleToggleRule(row)}>
              {row.is_active ? 'Desactivar' : 'Activar'}
            </Button>
          )}
        </div>
      ),
    },
  ];

  const techColumns: TableColumn<Technician>[] = [
    {
      key: 'name',
      header: 'Técnico',
      render: (row) => (
        <div>
          <p className="text-sm font-medium text-slate-900">{row.name}</p>
          <p className="text-xs text-slate-500">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'id',
      header: 'ID',
      render: (row) => <CopyableId value={row.id} />,
    },
    {
      key: 'phone',
      header: 'Teléfono',
      render: (row) => <span className="text-xs text-slate-600">{row.phone_number || '—'}</span>,
    },
    {
      key: 'active',
      header: 'Estado',
      render: (row) => (
        <StatusText
          label={row.is_active ? 'Activo' : 'Inactivo'}
          tone={row.is_active ? 'positive' : 'neutral'}
        />
      ),
    },
  ];

  const canAssign =
    isAdmin && selectedOrder && !['COMPLETADO', 'CANCELADO'].includes(String(selectedOrder.status));

  return (
    <div>
      <PageHeader
        title={isTechnician ? 'Portal técnico de mantenimiento' : 'Gestión de mantenimiento'}
        subtitle={
          isTechnician
            ? 'Consulta tus órdenes asignadas, documenta la bitácora técnica y libera vehículos reparados.'
            : 'Órdenes preventivas y correctivas, inspección de la flota, reglas y equipo técnico.'
        }
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={m.loadOrders}
              icon={<FiRefreshCw className="h-3.5 w-3.5" />}
            >
              Actualizar
            </Button>
            {isAdmin ? (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => m.setConfirmInspectionOpen(true)}
                  loading={m.runningInspection}
                  icon={<FiSearch className="h-3.5 w-3.5" />}
                >
                  Ejecutar inspección preventiva
                </Button>
                <Button size="sm" onClick={m.openOrderModal} icon={<FiPlus className="h-3.5 w-3.5" />}>
                  Nueva orden manual
                </Button>
              </>
            ) : null}
          </>
        }
      />

      {isAdmin ? (
        <TabNav
          activeTab={activeTab}
          onChange={(id) => setActiveTab(id as MaintenanceTab)}
          tabs={[
            { id: 'orders', label: 'Órdenes de trabajo', count: ordersTotal || undefined },
            { id: 'rules', label: 'Reglas preventivas' },
            { id: 'technicians', label: 'Técnicos registrados' },
          ]}
        />
      ) : null}

      {activeTab === 'orders' ? (
        <div className="space-y-4">
          {isAdmin && ordersSummary ? (
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <StatCard
                label="Programadas"
                value={summaryCount(ordersSummary, 'by_status', 'PROGRAMADO_PENDIENTE')}
                tone="warning"
              />
              <StatCard
                label="En reparación"
                value={summaryCount(ordersSummary, 'by_status', 'EN_PROCESO')}
              />
              <StatCard
                label="Completadas"
                value={summaryCount(ordersSummary, 'by_status', 'COMPLETADO')}
                tone="positive"
              />
              <StatCard
                label="Preventivas / correctivas"
                value={`${summaryCount(ordersSummary, 'by_type', 'PREVENTIVO')} / ${summaryCount(ordersSummary, 'by_type', 'CORRECTIVO')}`}
              />
            </div>
          ) : null}

          {isTechnician && ordersSummary ? (
            <div className="grid grid-cols-2 gap-3">
              <StatCard
                label="Pendientes por iniciar"
                value={summaryCount(ordersSummary, 'by_status', 'PROGRAMADO_PENDIENTE')}
                tone="warning"
              />
              <StatCard
                label="En reparación"
                value={summaryCount(ordersSummary, 'by_status', 'EN_PROCESO')}
              />
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-3">
            <CustomSelect
              label="Estado de orden"
              value={m.statusFilter}
              options={isTechnician ? TECHNICIAN_STATUS_OPTIONS : MAINTENANCE_STATUS_OPTIONS}
              onChange={m.setStatusFilter}
            />
            {isAdmin ? (
              <>
                <CustomSelect
                  label="Tipo de mantenimiento"
                  value={m.typeFilter}
                  options={MAINTENANCE_TYPE_OPTIONS}
                  onChange={m.setTypeFilter}
                />
                <CustomSelect
                  label="Técnico"
                  value={m.technicianFilter}
                  options={[{ value: 'ALL', label: 'Todos los técnicos' }, ...m.technicianOptions]}
                  onChange={m.setTechnicianFilter}
                />
              </>
            ) : null}
          </div>

          {m.ordersError?.code === 'TECHNICIAN_IDENTITY_MISSING' ? (
            <AlertBanner
              variant="warning"
              title="Tu usuario no está vinculado a un técnico"
              message="La cuenta no tiene el atributo custom:technician_id en Cognito. Pide al líder de flota tu identificador de técnico y al administrador de Cognito que lo asigne; luego vuelve a iniciar sesión."
            />
          ) : m.ordersError ? (
            <AlertBanner
              variant="warning"
              title="No fue posible consultar las órdenes de mantenimiento"
              message={m.ordersError.message}
              onRetry={m.loadOrders}
            />
          ) : null}

          <div className="maintenance-split">
            <DataTable
              columns={orderColumns}
              rows={orders}
              rowKey={(row) => row.id}
              loading={m.loadingOrders}
              selectedRowKey={selectedOrder?.id}
              onRowClick={m.selectOrder}
              page={ordersPage}
              size={15}
              total={ordersTotal}
              onPageChange={setOrdersPage}
              emptyTitle="Sin órdenes de mantenimiento"
              emptyDescription={
                isTechnician
                  ? 'No tienes órdenes abiertas asignadas con estos filtros.'
                  : 'Ejecuta la inspección preventiva, cambia los filtros o registra una orden manual.'
              }
            />

            <aside className="rounded-lg border border-slate-200 bg-white p-5">
              {!selectedOrder ? (
                <EmptyState
                  title="Selecciona una orden"
                  description={
                    isTechnician
                      ? 'Haz clic en una fila para ver el vehículo, registrar la bitácora o avanzar la reparación.'
                      : 'Haz clic en una fila para ver la bitácora técnica, asignar responsable o avanzar su estado.'
                  }
                  icon={<FiTool className="h-5 w-5" />}
                />
              ) : (
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="min-w-0">
                      <h2 className="truncate text-sm font-semibold text-slate-900">
                        Orden {selectedOrder.id}
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Vehículo {vehicleLabel(selectedOrder.vehicle_id)}
                      </p>
                    </div>
                    <StatusText status={selectedOrder.status} />
                  </div>

                  {isTechnician ? <OrderProgress status={String(selectedOrder.status)} /> : null}

                  <p className="text-xs leading-relaxed text-slate-700">
                    {selectedOrder.description}
                  </p>

                  {isTechnician ? (
                    <VehicleSummary vehicle={vehicleById.get(selectedOrder.vehicle_id)} />
                  ) : null}

                  <dl className="grid grid-cols-2 gap-2.5 text-xs">
                    <div>
                      <dt className="text-slate-500">Tipo / Origen</dt>
                      <dd className="mt-0.5 font-medium text-slate-900">
                        {selectedOrder.maintenance_type} / {selectedOrder.origin || 'SISTEMA'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Costo acumulado</dt>
                      <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                        {formatCurrencyCOP(selectedOrder.total_cost)}
                      </dd>
                    </div>
                    {isAdmin ? (
                      <div>
                        <dt className="text-slate-500">Técnico</dt>
                        <dd className="mt-0.5 font-medium text-slate-900">
                          {technicianLabel(selectedOrder.technician_id)}
                        </dd>
                      </div>
                    ) : null}
                    <div>
                      <dt className="text-slate-500">Taller</dt>
                      <dd className="mt-0.5 font-medium text-slate-900">
                        {selectedOrder.assigned_workshop || '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Kilometraje</dt>
                      <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                        {selectedOrder.current_mileage != null
                          ? formatNumber(selectedOrder.current_mileage, 'km')
                          : '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Creada</dt>
                      <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                        {selectedOrder.created_at ? formatDateTime(selectedOrder.created_at) : '—'}
                      </dd>
                    </div>
                    {selectedOrder.completed_at ? (
                      <div>
                        <dt className="text-slate-500">Finalizada</dt>
                        <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                          {formatDateTime(selectedOrder.completed_at)}
                        </dd>
                      </div>
                    ) : null}
                    {selectedOrder.incident_id ? (
                      <div>
                        <dt className="text-slate-500">Incidente</dt>
                        <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                          {formatShortId(selectedOrder.incident_id)}
                        </dd>
                      </div>
                    ) : null}
                  </dl>

                  {canAssign ? (
                    <div className="flex items-end gap-2 border-t border-slate-100 pt-3">
                      <div className="flex-1">
                        <CustomSelect
                          label="Asignar técnico"
                          value={m.assignTechId}
                          options={m.technicianOptions}
                          placeholder={
                            m.technicianOptions.length ? 'Seleccionar técnico…' : 'Registra técnicos primero'
                          }
                          disabled={m.technicianOptions.length === 0}
                          onChange={m.setAssignTechId}
                        />
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        loading={m.assigningTech}
                        disabled={!m.assignTechId || m.assignTechId === selectedOrder.technician_id}
                        onClick={m.handleAssignTechnician}
                      >
                        Asignar
                      </Button>
                    </div>
                  ) : null}

                  {isAdmin && selectedOrder.status === 'EN_PROCESO' ? (
                    <p className="rounded border border-slate-100 bg-slate-50 p-2.5 text-[11px] text-slate-600">
                      El técnico asignado registra la bitácora y finaliza la orden desde su portal; al
                      completarla, el vehículo se libera en Vehículos.
                    </p>
                  ) : null}

                  {isTechnician && selectedOrder.status === 'PROGRAMADO_PENDIENTE' ? (
                    <Button
                      className="w-full"
                      loading={m.updatingStatus}
                      onClick={() => m.handleAdvanceStatus('EN_PROCESO')}
                      icon={<FiPlay className="h-3.5 w-3.5" />}
                    >
                      Iniciar reparación (En proceso)
                    </Button>
                  ) : null}

                  {isTechnician && selectedOrder.status === 'EN_PROCESO' ? (
                    <Button
                      className="w-full"
                      loading={m.updatingStatus}
                      onClick={() => m.setConfirmCompleteOpen(true)}
                      icon={<FiCheckCircle className="h-3.5 w-3.5" />}
                    >
                      Finalizar orden y liberar vehículo
                    </Button>
                  ) : null}

                  <div className="border-t border-slate-100 pt-3">
                    <h3 className="mb-2 text-xs font-semibold text-slate-900">
                      Bitácora de reparación
                    </h3>
                    {m.loadingDetail ? (
                      <LoadingState variant="spinner" label="Cargando bitácora…" />
                    ) : !selectedOrder.logs || selectedOrder.logs.length === 0 ? (
                      <p className="text-xs text-slate-500">Sin registros en bitácora aún.</p>
                    ) : (
                      <ul className="max-h-48 space-y-2 overflow-y-auto pr-1 text-xs">
                        {selectedOrder.logs.map((log) => (
                          <li
                            key={log.id}
                            className="rounded border border-slate-100 bg-slate-50 p-2.5"
                          >
                            <div className="flex items-center justify-between text-[11px] text-slate-500">
                              <span className="font-medium text-slate-700">
                                {log.log_type}
                                {log.author_name ? ` · ${log.author_name}` : ''}
                              </span>
                              <span className="tabular-nums">
                                {formatDateTime(log.registered_at)}
                              </span>
                            </div>
                            <p className="mt-1 text-slate-700">{log.notes}</p>
                            {log.cost_delta ? (
                              <p className="mt-1 font-medium text-slate-800 tabular-nums">
                                Costo adicional: {formatCurrencyCOP(log.cost_delta)}
                              </p>
                            ) : null}
                            {log.attachments && log.attachments.length > 0 ? (
                              <ul className="mt-1 space-y-0.5">
                                {log.attachments.map((file) => (
                                  <li key={file.id ?? file.file_url}>
                                    <a
                                      href={file.file_url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-blue-700 underline underline-offset-2"
                                    >
                                      {file.file_name}
                                    </a>
                                  </li>
                                ))}
                              </ul>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    )}

                    {isTechnician && OPEN_ORDER_STATUSES.includes(String(selectedOrder.status)) ? (
                      <form onSubmit={m.handleAddLog} className="mt-3 space-y-2.5 border-t border-slate-100 pt-3">
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <CustomSelect
                            label="Tipo de nota"
                            value={m.logType}
                            options={MAINTENANCE_LOG_TYPES}
                            onChange={m.setLogType}
                          />
                          <Input
                            label="Costo (COP, opcional)"
                            name="logCost"
                            type="number"
                            min="0"
                            placeholder="Ej. 120000…"
                            value={m.logCost}
                            onChange={(e) => m.setLogCost(e.target.value)}
                          />
                        </div>
                        <TextArea
                          label="Avance o novedad técnica (mínimo 10 caracteres)"
                          name="logNotes"
                          rows={2}
                          placeholder="Registra diagnóstico, repuestos o pruebas…"
                          value={m.logNotes}
                          onChange={(e) => m.setLogNotes(e.target.value)}
                          required
                        />
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <Input
                            label="Enlace de evidencia (opcional)"
                            name="logAttachmentUrl"
                            type="url"
                            placeholder="https://…"
                            value={m.logAttachmentUrl}
                            onChange={(e) => m.setLogAttachmentUrl(e.target.value)}
                          />
                          <Input
                            label="Nombre del archivo"
                            name="logAttachmentName"
                            placeholder="Ej. factura-repuestos.pdf…"
                            value={m.logAttachmentName}
                            disabled={!m.logAttachmentUrl.trim()}
                            onChange={(e) => m.setLogAttachmentName(e.target.value)}
                          />
                        </div>
                        <Button type="submit" size="sm" loading={m.savingLog} className="w-full">
                          Guardar en bitácora
                        </Button>
                      </form>
                    ) : null}
                  </div>
                </div>
              )}
            </aside>
          </div>
        </div>
      ) : null}

      {activeTab === 'rules' && isAdmin ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Prioridad de inspección preventiva automática: Vehículo &gt; Categoría &gt; Global. Se
              genera la orden cuando el vehículo alcanza el umbral de kilómetros o de días.
            </p>
            <Button size="sm" onClick={m.openRuleModal} icon={<FiSliders className="h-3.5 w-3.5" />}>
              Nueva regla preventiva
            </Button>
          </div>

          {m.rulesError ? (
            <AlertBanner variant="warning" message={m.rulesError.message} onRetry={m.loadRules} />
          ) : null}

          <DataTable
            columns={ruleColumns}
            rows={m.rules}
            rowKey={(row) => row.id}
            loading={m.loadingRules}
            emptyTitle="Sin reglas preventivas cargadas"
            emptyDescription="Crea reglas por categoría o vehículo para parametrizar umbrales de mantenimiento."
          />
        </div>
      ) : null}

      {activeTab === 'technicians' && isAdmin ? (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button
              size="sm"
              onClick={() => m.setTechModalOpen(true)}
              icon={<FiUserPlus className="h-3.5 w-3.5" />}
            >
              Registrar técnico
            </Button>
          </div>

          {m.techsError ? (
            <AlertBanner variant="warning" message={m.techsError.message} onRetry={m.loadTechnicians} />
          ) : null}

          <DataTable
            columns={techColumns}
            rows={m.technicians}
            rowKey={(row) => row.id}
            loading={m.loadingTechs}
            emptyTitle="Sin técnicos registrados"
            emptyDescription="Agrega técnicos para poder asignarles órdenes preventivas y correctivas."
          />
        </div>
      ) : null}

      {/* Modal: manual order */}
      <Modal
        open={m.orderModalOpen}
        onClose={() => m.setOrderModalOpen(false)}
        title="Registrar orden manual de mantenimiento"
        subtitle="El vehículo debe estar Activo y sin otra orden abierta; quedará bloqueado en mantenimiento."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => m.setOrderModalOpen(false)}
              disabled={m.creatingOrder}
            >
              Cancelar
            </Button>
            <Button type="submit" form="create-order-form" loading={m.creatingOrder}>
              Crear orden
            </Button>
          </>
        }
      >
        <form id="create-order-form" onSubmit={m.handleCreateOrder} noValidate className="space-y-4">
          {m.vehiclesUnavailable ? (
            <Input
              label="UUID del vehículo"
              name="orderVehicleId"
              placeholder="Ej. 3451d013-5675-46ad-b25b-55dd78572976…"
              value={m.orderForm.vehicle_id}
              onChange={(e) => m.setOrderForm((p) => ({ ...p, vehicle_id: e.target.value }))}
              error={m.orderFormErrors.vehicle_id}
              hint={m.vehiclesUnavailable ? 'No se pudo cargar el inventario; ingresa el UUID.' : undefined}
              required
            />
          ) : (
            <CustomSelect
              label="Vehículo (activos)"
              value={m.orderForm.vehicle_id}
              options={m.activeVehicleOptions}
              onChange={(v) => m.setOrderForm((p) => ({ ...p, vehicle_id: v }))}
              error={m.orderFormErrors.vehicle_id}
              placeholder={m.loadingActiveVehicles ? 'Cargando vehículos activos…' : 'Seleccionar…'}
              hint={
                !m.loadingActiveVehicles && m.activeVehicleOptions.length === 0
                  ? 'No hay vehículos activos disponibles para mantenimiento.'
                  : undefined
              }
              disabled={m.loadingActiveVehicles}
              searchable
              searchPlaceholder="Buscar por placa…"
              required
            />
          )}
          <CustomSelect
            label="Tipo de mantenimiento"
            value={m.orderForm.maintenance_type}
            options={MAINTENANCE_TYPE_OPTIONS.filter((o) => o.value !== 'ALL')}
            onChange={(v) => m.setOrderForm((p) => ({ ...p, maintenance_type: v }))}
          />
          <Input
            label="Taller asignado"
            name="orderWorkshop"
            placeholder="Ej. Taller central Cali…"
            value={m.orderForm.assigned_workshop}
            onChange={(e) => m.setOrderForm((p) => ({ ...p, assigned_workshop: e.target.value }))}
            error={m.orderFormErrors.assigned_workshop}
            required
          />
          <CustomSelect
            label="Técnico responsable (opcional)"
            value={m.orderForm.technician_id}
            options={[{ value: '', label: 'Sin asignar' }, ...m.technicianOptions]}
            onChange={(v) => m.setOrderForm((p) => ({ ...p, technician_id: v }))}
          />
          <TextArea
            label="Descripción del trabajo (10 a 300 caracteres)"
            name="orderDescription"
            placeholder="Detalla la revisión o reparación requerida…"
            value={m.orderForm.description}
            onChange={(e) => m.setOrderForm((p) => ({ ...p, description: e.target.value }))}
            error={m.orderFormErrors.description}
            required
          />
        </form>
      </Modal>

      {/* Modal: new preventive rule */}
      <Modal
        open={m.ruleModalOpen}
        onClose={() => m.setRuleModalOpen(false)}
        title="Crear regla de inspección preventiva"
        footer={
          <>
            <Button variant="secondary" onClick={() => m.setRuleModalOpen(false)} disabled={m.savingRule}>
              Cancelar
            </Button>
            <Button type="submit" form="create-rule-form" loading={m.savingRule}>
              Guardar regla
            </Button>
          </>
        }
      >
        <form id="create-rule-form" onSubmit={m.handleCreateRule} noValidate className="space-y-4">
          <CustomSelect
            label="Alcance de la regla"
            value={m.ruleForm.scope_type}
            options={RULE_SCOPE_OPTIONS}
            onChange={(v) => m.setRuleForm((p) => ({ ...p, scope_type: v }))}
          />
          {m.ruleForm.scope_type === 'CATEGORIA' ? (
            <CustomSelect
              label="Categoría de vehículo"
              value={m.ruleForm.vehicle_category}
              options={RULE_CATEGORY_OPTIONS}
              onChange={(v) => m.setRuleForm((p) => ({ ...p, vehicle_category: v }))}
              error={m.ruleErrors.vehicle_category}
            />
          ) : null}
          {m.ruleForm.scope_type === 'VEHICULO' ? (
            m.vehiclesUnavailable || m.allVehicleOptions.length === 0 ? (
              <Input
                label="UUID del vehículo"
                name="ruleVehicleId"
                value={m.ruleForm.vehicle_id}
                onChange={(e) => m.setRuleForm((p) => ({ ...p, vehicle_id: e.target.value }))}
                error={m.ruleErrors.vehicle_id}
              />
            ) : (
              <CustomSelect
                label="Vehículo"
                value={m.ruleForm.vehicle_id}
                options={m.allVehicleOptions}
                onChange={(v) => m.setRuleForm((p) => ({ ...p, vehicle_id: v }))}
                error={m.ruleErrors.vehicle_id}
              />
            )
          ) : null}
          <RuleThresholdFields
            form={m.ruleForm}
            errors={m.ruleErrors}
            onChange={(patch) => m.setRuleForm((p) => ({ ...p, ...patch }))}
          />
        </form>
      </Modal>

      {/* Modal: edit preventive rule */}
      <Modal
        open={m.editingRule !== null}
        onClose={() => m.setEditingRule(null)}
        title="Editar regla preventiva"
        subtitle="El alcance y su objetivo no se editan; solo los umbrales y la rutina."
        footer={
          <>
            <Button variant="secondary" onClick={() => m.setEditingRule(null)} disabled={m.savingRule}>
              Cancelar
            </Button>
            <Button type="submit" form="edit-rule-form" loading={m.savingRule}>
              Guardar cambios
            </Button>
          </>
        }
      >
        <form id="edit-rule-form" onSubmit={m.handleUpdateRule} noValidate className="space-y-4">
          <RuleThresholdFields
            form={m.editRuleForm}
            errors={m.editRuleErrors}
            onChange={(patch) => m.setEditRuleForm((p) => ({ ...p, ...patch }))}
          />
        </form>
      </Modal>

      {/* Modal: register technician */}
      <Modal
        open={m.techModalOpen}
        onClose={() => m.setTechModalOpen(false)}
        title="Registrar técnico de mantenimiento"
        footer={
          <>
            <Button variant="secondary" onClick={() => m.setTechModalOpen(false)} disabled={m.savingTech}>
              Cancelar
            </Button>
            <Button type="submit" form="create-tech-form" loading={m.savingTech}>
              Guardar técnico
            </Button>
          </>
        }
      >
        <form id="create-tech-form" onSubmit={m.handleCreateTechnician} noValidate className="space-y-4">
          <Input
            label="Nombre completo"
            name="techName"
            placeholder="Ej. Ricardo Morales…"
            value={m.techForm.name}
            onChange={(e) => m.setTechForm((p) => ({ ...p, name: e.target.value }))}
            error={m.techErrors.name}
            required
          />
          <Input
            label="Correo electrónico corporativo"
            name="techEmail"
            type="email"
            placeholder="tecnico@fleetops.test…"
            value={m.techForm.email}
            onChange={(e) => m.setTechForm((p) => ({ ...p, email: e.target.value }))}
            error={m.techErrors.email}
            required
          />
          <Input
            label="Teléfono (opcional)"
            name="techPhone"
            placeholder="Ej. +573001234567…"
            value={m.techForm.phone_number}
            onChange={(e) => m.setTechForm((p) => ({ ...p, phone_number: e.target.value }))}
          />
          <Input
            label="Nombre de usuario (opcional)"
            name="techUsername"
            placeholder="Si lo dejas vacío se genera automáticamente…"
            value={m.techForm.username}
            onChange={(e) => m.setTechForm((p) => ({ ...p, username: e.target.value }))}
          />
        </form>
      </Modal>

      {/* Modal: technician credentials created */}
      <Modal
        open={Boolean(m.createdTechCredentials)}
        onClose={() => m.setCreatedTechCredentials(null)}
        title="Acceso creado para el técnico"
        subtitle="La contraseña ya fue copiada al portapapeles."
        size="sm"
        footer={<Button onClick={() => m.setCreatedTechCredentials(null)}>Cerrar</Button>}
      >
        {m.createdTechCredentials ? (
          <dl className="space-y-3 text-xs">
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
              <dt className="text-slate-500">Usuario</dt>
              <dd className="mt-1">
                <CopyableId value={m.createdTechCredentials.username} labelPrefix="Usuario" />
              </dd>
            </div>
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
              <dt className="text-slate-500">Contraseña</dt>
              <dd className="mt-1">
                <CopyableId value={m.createdTechCredentials.password} labelPrefix="Contraseña" />
              </dd>
            </div>
            {m.createdTechCredentials.entity_id ? (
              <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
                <dt className="text-slate-500">ID</dt>
                <dd className="mt-1">
                  <CopyableId value={m.createdTechCredentials.entity_id} />
                </dd>
              </div>
            ) : null}
          </dl>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={m.confirmInspectionOpen}
        onClose={() => m.setConfirmInspectionOpen(false)}
        onConfirm={m.handleRunInspection}
        loading={m.runningInspection}
        variant="primary"
        title="Ejecutar inspección preventiva"
        message="Se evaluará toda la flota activa contra las reglas vigentes. Cada vehículo que alcance un umbral recibirá una orden preventiva y quedará bloqueado en mantenimiento."
        confirmLabel="Ejecutar ahora"
      />

      <ConfirmDialog
        open={m.confirmCompleteOpen}
        onClose={() => m.setConfirmCompleteOpen(false)}
        onConfirm={() => m.handleAdvanceStatus('COMPLETADO')}
        loading={m.updatingStatus}
        variant="primary"
        title="Finalizar orden de mantenimiento"
        message="Al marcar esta orden como COMPLETADO se calculará el costo total desde la bitácora y se enviará el evento de liberación del vehículo al inventario."
        confirmLabel="Finalizar y liberar vehículo"
      />
    </div>
  );
}

function OrderProgress({ status }: { status: string }) {
  const currentIndex = ORDER_STEPS.findIndex((step) => step.value === status);
  if (currentIndex < 0) return null;
  return (
    <ol className="flex items-center gap-1 text-[11px]" aria-label="Avance de la orden">
      {ORDER_STEPS.map((step, index) => {
        const reached = index <= currentIndex;
        return (
          <li key={step.value} className="flex flex-1 items-center gap-1">
            <span
              className={`h-1.5 flex-1 rounded-full ${reached ? 'bg-blue-600' : 'bg-slate-200'}`}
              aria-hidden="true"
            />
            <span
              className={reached ? 'font-medium text-slate-900' : 'text-slate-400'}
              aria-current={index === currentIndex ? 'step' : undefined}
            >
              {step.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function VehicleSummary({ vehicle }: { vehicle?: Vehicle }) {
  if (!vehicle) {
    return (
      <p className="rounded border border-slate-100 bg-slate-50 p-2.5 text-[11px] text-slate-500">
        Datos del vehículo no disponibles.
      </p>
    );
  }
  return (
    <div className="rounded border border-slate-100 bg-slate-50 p-2.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-slate-900">
          {vehicle.plate} · {vehicle.brand} {vehicle.model} {vehicle.year ?? ''}
        </p>
        <StatusText status={String(vehicle.status)} />
      </div>
      <p className="mt-1 text-[11px] text-slate-600 tabular-nums">
        {ruleCategoryLabel(String(vehicle.vehicle_type))} · Odómetro{' '}
        {vehicle.odometer_km != null ? formatNumber(vehicle.odometer_km, 'km') : '—'}
      </p>
    </div>
  );
}

function RuleThresholdFields({
  form,
  errors,
  onChange,
}: {
  form: { mileage_interval_km: string; time_interval_days: string; routine_description: string };
  errors: Record<string, string>;
  onChange: (patch: Partial<{ mileage_interval_km: string; time_interval_days: string; routine_description: string }>) => void;
}) {
  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Input
          label={`Intervalo kilometraje (${RULE_LIMITS.minKm}–${RULE_LIMITS.maxKm} km)`}
          name="mileageInterval"
          type="number"
          min={RULE_LIMITS.minKm}
          max={RULE_LIMITS.maxKm}
          value={form.mileage_interval_km}
          onChange={(e) => onChange({ mileage_interval_km: e.target.value })}
          error={errors.mileage_interval_km}
        />
        <Input
          label={`Intervalo de tiempo (${RULE_LIMITS.minDays}–${RULE_LIMITS.maxDays} días)`}
          name="timeInterval"
          type="number"
          min={RULE_LIMITS.minDays}
          max={RULE_LIMITS.maxDays}
          value={form.time_interval_days}
          onChange={(e) => onChange({ time_interval_days: e.target.value })}
          error={errors.time_interval_days}
        />
      </div>
      <TextArea
        label="Rutina de mantenimiento (opcional)"
        name="routineDescription"
        rows={2}
        placeholder="Ej. Cambio de aceite, filtros y revisión de frenos…"
        value={form.routine_description}
        onChange={(e) => onChange({ routine_description: e.target.value })}
        error={errors.routine_description}
      />
    </>
  );
}
