import { FiEye, FiPlus, FiRefreshCw, FiRotateCcw } from 'react-icons/fi';
import { AlertBanner } from '../../../shared/components/AlertBanner';
import { Button } from '../../../shared/components/Button';
import { CopyableId } from '../../../shared/components/CopyableId';
import { CustomSelect } from '../../../shared/components/CustomSelect';
import { DataTable, type TableColumn } from '../../../shared/components/DataTable';
import { Input } from '../../../shared/components/Input';
import { Modal } from '../../../shared/components/Modal';
import { PageHeader } from '../../../shared/components/PageHeader';
import { RowActionMenu, type RowActionItem } from '../../../shared/components/RowActionMenu';
import { StatCard } from '../../../shared/components/StatCard';
import { StatusText } from '../../../shared/components/StatusText';
import type { Assignment } from '../../../shared/types/domain';
import {
  formatDate,
  formatDateTime,
  formatShortId,
  getVehicleTypeLabel,
} from '../../../shared/utils/formatters';
import { useAssignments } from '../hooks/useAssignments';
import {
  ASSIGNMENT_STATUS_OPTIONS,
  ASSIGNMENT_VEHICLE_TYPE_OPTIONS,
} from '../utils/assignmentsUtils';
import '../styles/assignments.css';

export function AssignmentsView() {
  const {
    assignments,
    vehiclesById,
    driversById,
    counters,
    loading,
    loadError,
    activeOnly,
    setActiveOnly,
    statusFilter,
    setStatusFilter,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    search,
    setSearch,
    resetFilters,
    loadData,
    createOpen,
    setCreateOpen,
    form,
    setForm,
    formErrors,
    creating,
    handleCreate,
    detail,
    setDetail,
    openDetail,
  } = useAssignments();

  const columns: TableColumn<Assignment>[] = [
    {
      key: 'id',
      header: 'ID Asignación',
      render: (row) => (
        <span className="font-medium text-slate-900 tabular-nums" title={row.id}>
          {formatShortId(row.id)}
        </span>
      ),
    },
    {
      key: 'employee',
      header: 'Solicitante',
      render: (row) => <span className="text-sm text-slate-800">{row.employee_id}</span>,
    },
    {
      key: 'driver',
      header: 'Conductor',
      render: (row) => {
        if (!row.driver_id) return <span className="text-xs text-slate-400">Sin asignar</span>;
        const drv = driversById[row.driver_id];
        if (!drv) {
          return (
            <span className="text-xs text-slate-600 tabular-nums" title={row.driver_id}>
              {formatShortId(row.driver_id)}
            </span>
          );
        }
        return (
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-slate-900">{drv.full_name}</p>
            <p className="truncate text-[11px] text-slate-400 tabular-nums">
              {drv.document_number}
            </p>
          </div>
        );
      },
    },
    {
      key: 'vehicle',
      header: 'Vehículo',
      render: (row) => {
        const veh = row.vehicle_id ? vehiclesById[row.vehicle_id] : undefined;
        if (veh) {
          return (
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-900 tabular-nums" translate="no">
                {veh.plate}
                <span className="font-normal text-slate-600">
                  {' '}· {veh.brand} {veh.model}
                </span>
              </p>
              <p className="truncate text-[11px] text-slate-400">
                {getVehicleTypeLabel(veh.vehicle_type || row.vehicle_type)}
              </p>
            </div>
          );
        }
        return (
          <div>
            <p className="text-xs font-medium text-slate-800">
              {getVehicleTypeLabel(row.vehicle_type)}
            </p>
            <p className="text-[11px] text-slate-400 tabular-nums">
              {row.vehicle_id ? formatShortId(row.vehicle_id) : 'Por confirmar'}
            </p>
          </div>
        );
      },
    },
    {
      key: 'dates',
      header: 'Vigencia',
      render: (row) => (
        <span className="text-xs text-slate-600 tabular-nums">
          {formatDate(row.start_date)} — {formatDate(row.end_date)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Estado',
      render: (row) => <StatusText status={row.status} />,
    },
    {
      key: 'actions',
      header: 'Acciones',
      align: 'right',
      render: (row) => {
        const actions: RowActionItem[] = [
          {
            label: 'Ver detalle',
            icon: <FiEye className="h-3.5 w-3.5" />,
            onClick: () => openDetail(row),
          },
        ];
        return <RowActionMenu actions={actions} ariaLabel={`Acciones para asignación ${row.id}`} />;
      },
    },
  ];

  return (
    <div>
      <PageHeader
        title="Gestión de asignaciones"
        subtitle="Control operativo de asignaciones vehículo-conductor, vigencia y trazabilidad de rutas."
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={loadData}
              icon={<FiRefreshCw className="h-3.5 w-3.5" />}
            >
              Actualizar
            </Button>
            <Button
              size="sm"
              onClick={() => setCreateOpen(true)}
              icon={<FiPlus className="h-3.5 w-3.5" />}
            >
              Crear asignación
            </Button>
          </>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Pendientes" value={counters.pending} tone="warning" />
        <StatCard label="En curso" value={counters.inProgress} tone="positive" />
        <StatCard label="Finalizadas" value={counters.finished} />
        <StatCard
          label="Interrumpidas por incidente"
          value={counters.interrupted}
          tone={counters.interrupted > 0 ? 'danger' : 'default'}
        />
      </div>

      <section className="mb-4 space-y-3 rounded-lg border border-slate-200 bg-white p-4">
        <div className="assignments-filters">
          <Input
            label="Buscar por empleado, conductor, vehículo o ID"
            name="assignmentSearch"
            placeholder="Filtrar resultados cargados…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <CustomSelect
            label="Estado"
            value={statusFilter}
            options={ASSIGNMENT_STATUS_OPTIONS}
            onChange={setStatusFilter}
          />
          <Input
            label="Fecha inicio desde"
            name="startDate"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <Input
            label="Fecha fin hasta"
            name="endDate"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
          <Button
            variant="secondary"
            onClick={resetFilters}
            icon={<FiRotateCcw className="h-3.5 w-3.5" />}
          >
            Limpiar
          </Button>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-700 select-none">
          <input
            type="checkbox"
            checked={activeOnly}
            onChange={(e) => setActiveOnly(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 accent-[#15803D]"
          />
          <span>Consultar únicamente asignaciones activas (pendientes y en curso)</span>
        </label>
      </section>

      {loadError ? (
        <AlertBanner
          variant="warning"
          title="Servicio de asignaciones no disponible"
          message={loadError.message}
          onRetry={loadData}
          className="mb-4"
        />
      ) : null}

      <DataTable
        columns={columns}
        rows={assignments}
        rowKey={(row) => row.id}
        loading={loading}
        emptyTitle="No se encontraron asignaciones"
        emptyDescription="Crea una nueva asignación o ajusta los filtros de consulta."
      />

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Crear asignación de vehículo"
        subtitle="El servicio verifica automáticamente vehículos y conductores aptos hasta la fecha fin."
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateOpen(false)} disabled={creating}>
              Cancelar
            </Button>
            <Button type="submit" form="create-assignment-form" loading={creating}>
              {creating ? 'Creando…' : 'Confirmar asignación'}
            </Button>
          </>
        }
      >
        <form id="create-assignment-form" onSubmit={handleCreate} noValidate className="space-y-4">
          <Input
            label="Identificador de empleado solicitante"
            name="employee_id"
            placeholder="Ej. employee1…"
            value={form.employee_id}
            onChange={(e) => setForm((p) => ({ ...p, employee_id: e.target.value }))}
            error={formErrors.employee_id}
            required
          />
          <CustomSelect
            label="Tipo de vehículo"
            value={form.vehicle_type}
            options={ASSIGNMENT_VEHICLE_TYPE_OPTIONS}
            onChange={(v) => setForm((p) => ({ ...p, vehicle_type: v }))}
            error={formErrors.vehicle_type}
            required
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Fecha de inicio"
              name="start_date"
              type="date"
              value={form.start_date}
              onChange={(e) => setForm((p) => ({ ...p, start_date: e.target.value }))}
              error={formErrors.start_date}
              required
            />
            <Input
              label="Fecha de fin"
              name="end_date"
              type="date"
              value={form.end_date}
              onChange={(e) => setForm((p) => ({ ...p, end_date: e.target.value }))}
              error={formErrors.end_date}
              required
            />
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title="Detalle de asignación"
        subtitle={detail?.id}
      >
        {detail ? (
          <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
            <div className="sm:col-span-2">
              <dt className="text-slate-500">Código de asignación</dt>
              <dd className="mt-1">
                <CopyableId value={detail.id} />
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Estado</dt>
              <dd className="mt-1">
                <StatusText status={detail.status} />
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Empleado solicitante</dt>
              <dd className="mt-1 font-medium text-slate-900">{detail.employee_id}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-slate-500">Vehículo asignado</dt>
              <dd className="mt-1 space-y-1">
                {detail.vehicle_id ? (
                  <>
                    {vehiclesById[detail.vehicle_id] ? (
                      <p className="text-xs font-semibold text-slate-900">
                        {vehiclesById[detail.vehicle_id].plate} ·{' '}
                        {vehiclesById[detail.vehicle_id].brand}{' '}
                        {vehiclesById[detail.vehicle_id].model} (
                        {vehiclesById[detail.vehicle_id].year})
                      </p>
                    ) : null}
                    <CopyableId value={detail.vehicle_id} />
                  </>
                ) : (
                  <span className="text-slate-500">Por confirmar</span>
                )}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-slate-500">Conductor asignado</dt>
              <dd className="mt-1 space-y-1">
                {detail.driver_id ? (
                  <>
                    {driversById[detail.driver_id] ? (
                      <p className="text-xs font-semibold text-slate-900">
                        {driversById[detail.driver_id].full_name} · C.C.{' '}
                        {driversById[detail.driver_id].document_number}
                      </p>
                    ) : null}
                    <CopyableId value={detail.driver_id} />
                  </>
                ) : (
                  <span className="text-slate-500">Por confirmar</span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Rango de fechas</dt>
              <dd className="mt-1 font-medium text-slate-900 tabular-nums">
                {formatDate(detail.start_date)} — {formatDate(detail.end_date)}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Creada el</dt>
              <dd className="mt-1 font-medium text-slate-900 tabular-nums">
                {formatDateTime(detail.created_at)}
              </dd>
            </div>
          </dl>
        ) : null}
      </Modal>
    </div>
  );
}
