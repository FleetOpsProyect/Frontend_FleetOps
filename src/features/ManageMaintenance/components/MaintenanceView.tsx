import {
  FiCheckCircle,
  FiPlay,
  FiPlus,
  FiRefreshCw,
  FiSliders,
  FiTool,
  FiUserPlus,
} from 'react-icons/fi';
import { AlertBanner } from '../../../shared/components/AlertBanner';
import { Button } from '../../../shared/components/Button';
import { ConfirmDialog } from '../../../shared/components/ConfirmDialog';
import { CustomSelect } from '../../../shared/components/CustomSelect';
import { DataTable, type TableColumn } from '../../../shared/components/DataTable';
import { EmptyState } from '../../../shared/components/EmptyState';
import { Input } from '../../../shared/components/Input';
import { LoadingState } from '../../../shared/components/LoadingState';
import { Modal } from '../../../shared/components/Modal';
import { PageHeader } from '../../../shared/components/PageHeader';
import { StatusText } from '../../../shared/components/StatusText';
import { TabNav } from '../../../shared/components/TabNav';
import { TextArea } from '../../../shared/components/TextArea';
import type { MaintenanceOrder, MaintenanceRule, Technician } from '../../../shared/types/domain';
import {
  formatCurrencyCOP,
  formatDateTime,
  formatNumber,
  formatShortId,
} from '../../../shared/utils/formatters';
import { VEHICLE_TYPE_OPTIONS } from '../../ManageVehicles/utils/vehicleValidation';
import { useMaintenance, type MaintenanceTab } from '../hooks/useMaintenance';
import {
  MAINTENANCE_LOG_TYPES,
  MAINTENANCE_STATUS_OPTIONS,
  MAINTENANCE_TYPE_OPTIONS,
  RULE_SCOPE_OPTIONS,
} from '../utils/maintenanceUtils';
import '../styles/maintenance.css';

export function MaintenanceView() {
  const {
    isAdmin,
    isTechnician,
    activeTab,
    setActiveTab,
    orders,
    ordersTotal,
    ordersPage,
    setOrdersPage,
    statusFilter,
    setStatusFilter,
    typeFilter,
    setTypeFilter,
    loadingOrders,
    ordersError,
    loadOrders,
    selectedOrder,
    loadingDetail,
    selectOrder,
    logType,
    setLogType,
    logNotes,
    setLogNotes,
    logCost,
    setLogCost,
    savingLog,
    handleAddLog,
    confirmCompleteOpen,
    setConfirmCompleteOpen,
    updatingStatus,
    handleAdvanceStatus,
    assignTechId,
    setAssignTechId,
    handleAssignTechnician,
    orderModalOpen,
    setOrderModalOpen,
    orderForm,
    setOrderForm,
    orderFormErrors,
    creatingOrder,
    handleCreateOrder,
    rules,
    loadingRules,
    rulesError,
    loadRules,
    ruleModalOpen,
    setRuleModalOpen,
    ruleForm,
    setRuleForm,
    ruleErrors,
    savingRule,
    handleCreateRule,
    handleToggleRule,
    technicians,
    loadingTechs,
    techsError,
    loadTechnicians,
    techModalOpen,
    setTechModalOpen,
    techForm,
    setTechForm,
    techErrors,
    savingTech,
    handleCreateTechnician,
  } = useMaintenance();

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
        <span className="text-xs text-slate-700 tabular-nums">{formatShortId(row.vehicle_id)}</span>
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
            {row.vehicle_category || (row.vehicle_id ? formatShortId(row.vehicle_id) : 'Toda la flota')}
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
      render: (row) =>
        row.scope_type === 'GLOBAL' ? (
          <span className="text-xs text-slate-400">Obligatoria</span>
        ) : (
          <Button variant="ghost" size="sm" onClick={() => handleToggleRule(row)}>
            {row.is_active ? 'Desactivar' : 'Activar'}
          </Button>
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
      header: 'Identificador',
      render: (row) => <span className="text-xs text-slate-600 tabular-nums">{row.id}</span>,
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

  return (
    <div>
      <PageHeader
        title={isTechnician ? 'Portal técnico de mantenimiento' : 'Gestión de mantenimiento'}
        subtitle={
          isTechnician
            ? 'Consulta tus órdenes asignadas, documenta la bitácora técnica y libera vehículos reparados.'
            : 'Órdenes preventivas y correctivas, reglas de inspección y equipo técnico.'
        }
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={loadOrders}
              icon={<FiRefreshCw className="h-3.5 w-3.5" />}
            >
              Actualizar
            </Button>
            {isAdmin ? (
              <Button
                size="sm"
                onClick={() => setOrderModalOpen(true)}
                icon={<FiPlus className="h-3.5 w-3.5" />}
              >
                Nueva orden manual
              </Button>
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
          <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-3">
            <CustomSelect
              label="Estado de orden"
              value={statusFilter}
              options={MAINTENANCE_STATUS_OPTIONS}
              onChange={setStatusFilter}
            />
            {isAdmin ? (
              <CustomSelect
                label="Tipo de mantenimiento"
                value={typeFilter}
                options={MAINTENANCE_TYPE_OPTIONS}
                onChange={setTypeFilter}
              />
            ) : null}
          </div>

          {ordersError ? (
            <AlertBanner
              variant="warning"
              title="No fue posible consultar las órdenes de mantenimiento"
              message={ordersError.message}
              onRetry={loadOrders}
            />
          ) : null}

          <div className="maintenance-split">
            <DataTable
              columns={orderColumns}
              rows={orders}
              rowKey={(row) => row.id}
              loading={loadingOrders}
              selectedRowKey={selectedOrder?.id}
              onRowClick={selectOrder}
              page={ordersPage}
              size={15}
              total={ordersTotal}
              onPageChange={setOrdersPage}
              emptyTitle="Sin órdenes de mantenimiento"
              emptyDescription="Selecciona otra combinación de filtros o registra una nueva orden manual."
            />

            <aside className="rounded-lg border border-slate-200 bg-white p-5">
              {!selectedOrder ? (
                <EmptyState
                  title="Selecciona una orden"
                  description="Haz clic en una fila para ver la bitácora técnica, asignar responsable o avanzar su estado."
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
                        Vehículo {formatShortId(selectedOrder.vehicle_id)}
                      </p>
                    </div>
                    <StatusText status={selectedOrder.status} />
                  </div>

                  <p className="text-xs leading-relaxed text-slate-700">
                    {selectedOrder.description}
                  </p>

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
                  </dl>

                  {isAdmin && selectedOrder.status !== 'COMPLETADO' ? (
                    <div className="flex items-end gap-2 border-t border-slate-100 pt-3">
                      <div className="flex-1">
                        <Input
                          label="Asignar técnico (ID tec-…)"
                          name="assignTechId"
                          placeholder="Ej. tec-01…"
                          value={assignTechId}
                          onChange={(e) => setAssignTechId(e.target.value)}
                        />
                      </div>
                      <Button variant="secondary" size="sm" onClick={handleAssignTechnician}>
                        Asignar
                      </Button>
                    </div>
                  ) : null}

                  {isTechnician && selectedOrder.status === 'PROGRAMADO_PENDIENTE' ? (
                    <Button
                      className="w-full"
                      loading={updatingStatus}
                      onClick={() => handleAdvanceStatus('EN_PROCESO')}
                      icon={<FiPlay className="h-3.5 w-3.5" />}
                    >
                      Iniciar reparación (En proceso)
                    </Button>
                  ) : null}

                  {isTechnician && selectedOrder.status === 'EN_PROCESO' ? (
                    <Button
                      className="w-full"
                      loading={updatingStatus}
                      onClick={() => setConfirmCompleteOpen(true)}
                      icon={<FiCheckCircle className="h-3.5 w-3.5" />}
                    >
                      Finalizar orden y liberar vehículo
                    </Button>
                  ) : null}

                  <div className="border-t border-slate-100 pt-3">
                    <h3 className="mb-2 text-xs font-semibold text-slate-900">
                      Bitácora de reparación
                    </h3>
                    {loadingDetail ? (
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
                              <span className="font-medium text-slate-700">{log.log_type}</span>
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
                          </li>
                        ))}
                      </ul>
                    )}

                    {isTechnician && selectedOrder.status === 'EN_PROCESO' ? (
                      <form onSubmit={handleAddLog} className="mt-3 space-y-2.5 border-t border-slate-100 pt-3">
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <CustomSelect
                            label="Tipo de nota"
                            value={logType}
                            options={MAINTENANCE_LOG_TYPES}
                            onChange={setLogType}
                          />
                          <Input
                            label="Costo (COP, opcional)"
                            name="logCost"
                            type="number"
                            min="0"
                            placeholder="Ej. 120000…"
                            value={logCost}
                            onChange={(e) => setLogCost(e.target.value)}
                          />
                        </div>
                        <TextArea
                          label="Avance o novedad técnica"
                          name="logNotes"
                          rows={2}
                          placeholder="Registra diagnóstico, repuestos o pruebas…"
                          value={logNotes}
                          onChange={(e) => setLogNotes(e.target.value)}
                          required
                        />
                        <Button type="submit" size="sm" loading={savingLog} className="w-full">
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
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500">
              Prioridad de inspección preventiva automática: Vehículo &gt; Categoría &gt; Global.
            </p>
            <Button
              size="sm"
              onClick={() => setRuleModalOpen(true)}
              icon={<FiSliders className="h-3.5 w-3.5" />}
            >
              Nueva regla preventiva
            </Button>
          </div>

          {rulesError ? (
            <AlertBanner variant="warning" message={rulesError.message} onRetry={loadRules} />
          ) : null}

          <DataTable
            columns={ruleColumns}
            rows={rules}
            rowKey={(row) => row.id}
            loading={loadingRules}
            emptyTitle="Sin reglas preventivas cargadas"
            emptyDescription="Crea reglas por categoría o vehículo para parametrizar umbrales de mantenimiento."
          />
        </div>
      ) : null}

      {activeTab === 'technicians' && isAdmin ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500">
              El correo del técnico debe coincidir con su cuenta corporativa para consultar sus
              órdenes asignadas.
            </p>
            <Button
              size="sm"
              onClick={() => setTechModalOpen(true)}
              icon={<FiUserPlus className="h-3.5 w-3.5" />}
            >
              Registrar técnico
            </Button>
          </div>

          {techsError ? (
            <AlertBanner
              variant="warning"
              message={techsError.message}
              onRetry={loadTechnicians}
            />
          ) : null}

          <DataTable
            columns={techColumns}
            rows={technicians}
            rowKey={(row) => row.id}
            loading={loadingTechs}
            emptyTitle="Sin técnicos registrados"
            emptyDescription="Agrega técnicos para poder asignarles órdenes preventivas y correctivas."
          />
        </div>
      ) : null}

      {/* Modal: Crear orden manual */}
      <Modal
        open={orderModalOpen}
        onClose={() => setOrderModalOpen(false)}
        title="Registrar orden manual de mantenimiento"
        subtitle="El vehículo debe estar en estado Activo y sin otra orden abierta."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setOrderModalOpen(false)}
              disabled={creatingOrder}
            >
              Cancelar
            </Button>
            <Button type="submit" form="create-order-form" loading={creatingOrder}>
              Crear orden
            </Button>
          </>
        }
      >
        <form id="create-order-form" onSubmit={handleCreateOrder} noValidate className="space-y-4">
          <Input
            label="Código del vehículo"
            name="orderVehicleId"
            placeholder="Ej. 3451d013-5675-46ad-b25b-55dd78572976…"
            value={orderForm.vehicle_id}
            onChange={(e) => setOrderForm((p) => ({ ...p, vehicle_id: e.target.value }))}
            error={orderFormErrors.vehicle_id}
            required
          />
          <CustomSelect
            label="Tipo de mantenimiento"
            value={orderForm.maintenance_type}
            options={[
              { value: 'PREVENTIVO', label: 'Preventivo' },
              { value: 'CORRECTIVO', label: 'Correctivo' },
            ]}
            onChange={(v) => setOrderForm((p) => ({ ...p, maintenance_type: v }))}
          />
          <Input
            label="ID de técnico responsable (opcional)"
            name="orderTechId"
            placeholder="Ej. tec-01…"
            value={orderForm.technician_id}
            onChange={(e) => setOrderForm((p) => ({ ...p, technician_id: e.target.value }))}
          />
          <TextArea
            label="Descripción del trabajo"
            name="orderDescription"
            placeholder="Detalla la revisión o reparación requerida…"
            value={orderForm.description}
            onChange={(e) => setOrderForm((p) => ({ ...p, description: e.target.value }))}
            error={orderFormErrors.description}
            required
          />
        </form>
      </Modal>

      {/* Modal: Nueva regla preventiva */}
      <Modal
        open={ruleModalOpen}
        onClose={() => setRuleModalOpen(false)}
        title="Crear regla de inspección preventiva"
        footer={
          <>
            <Button variant="secondary" onClick={() => setRuleModalOpen(false)} disabled={savingRule}>
              Cancelar
            </Button>
            <Button type="submit" form="create-rule-form" loading={savingRule}>
              Guardar regla
            </Button>
          </>
        }
      >
        <form id="create-rule-form" onSubmit={handleCreateRule} noValidate className="space-y-4">
          <CustomSelect
            label="Alcance de la regla"
            value={ruleForm.scope_type}
            options={RULE_SCOPE_OPTIONS}
            onChange={(v) => setRuleForm((p) => ({ ...p, scope_type: v }))}
          />
          {ruleForm.scope_type === 'CATEGORIA' ? (
            <CustomSelect
              label="Categoría de vehículo"
              value={ruleForm.vehicle_category}
              options={VEHICLE_TYPE_OPTIONS}
              onChange={(v) => setRuleForm((p) => ({ ...p, vehicle_category: v }))}
              error={ruleErrors.vehicle_category}
            />
          ) : null}
          {ruleForm.scope_type === 'VEHICULO' ? (
            <Input
              label="Código del vehículo"
              name="ruleVehicleId"
              value={ruleForm.vehicle_id}
              onChange={(e) => setRuleForm((p) => ({ ...p, vehicle_id: e.target.value }))}
              error={ruleErrors.vehicle_id}
            />
          ) : null}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Intervalo kilometraje (km)"
              name="mileageInterval"
              type="number"
              min="1"
              value={ruleForm.mileage_interval_km}
              onChange={(e) => setRuleForm((p) => ({ ...p, mileage_interval_km: e.target.value }))}
              error={ruleErrors.mileage_interval_km}
            />
            <Input
              label="Intervalo de tiempo (días)"
              name="timeInterval"
              type="number"
              min="1"
              value={ruleForm.time_interval_days}
              onChange={(e) => setRuleForm((p) => ({ ...p, time_interval_days: e.target.value }))}
            />
          </div>
        </form>
      </Modal>

      {/* Modal: Registrar técnico */}
      <Modal
        open={techModalOpen}
        onClose={() => setTechModalOpen(false)}
        title="Registrar técnico de mantenimiento"
        footer={
          <>
            <Button variant="secondary" onClick={() => setTechModalOpen(false)} disabled={savingTech}>
              Cancelar
            </Button>
            <Button type="submit" form="create-tech-form" loading={savingTech}>
              Guardar técnico
            </Button>
          </>
        }
      >
        <form id="create-tech-form" onSubmit={handleCreateTechnician} noValidate className="space-y-4">
          <Input
            label="Nombre completo"
            name="techName"
            placeholder="Ej. Ricardo Morales…"
            value={techForm.name}
            onChange={(e) => setTechForm((p) => ({ ...p, name: e.target.value }))}
            error={techErrors.name}
            required
          />
          <Input
            label="Correo electrónico corporativo"
            name="techEmail"
            type="email"
            placeholder="tech1@fleetops.test…"
            value={techForm.email}
            onChange={(e) => setTechForm((p) => ({ ...p, email: e.target.value }))}
            error={techErrors.email}
            required
          />
          <Input
            label="Teléfono (opcional)"
            name="techPhone"
            value={techForm.phone_number}
            onChange={(e) => setTechForm((p) => ({ ...p, phone_number: e.target.value }))}
          />
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmCompleteOpen}
        onClose={() => setConfirmCompleteOpen(false)}
        onConfirm={() => handleAdvanceStatus('COMPLETADO')}
        loading={updatingStatus}
        variant="primary"
        title="Finalizar orden de mantenimiento"
        message="Al marcar esta orden como COMPLETADO se calculará el costo total desde la bitácora y se enviará el evento de liberación del vehículo al inventario."
        confirmLabel="Finalizar y liberar vehículo"
      />
    </div>
  );
}
