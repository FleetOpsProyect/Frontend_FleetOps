import { useState } from 'react';
import { FiRefreshCw, FiSend, FiXCircle } from 'react-icons/fi';
import { AlertBanner } from '../../../shared/components/AlertBanner';
import { Button } from '../../../shared/components/Button';
import { ConfirmDialog } from '../../../shared/components/ConfirmDialog';
import { CustomSelect } from '../../../shared/components/CustomSelect';
import { DataTable, type TableColumn } from '../../../shared/components/DataTable';
import { Input } from '../../../shared/components/Input';
import { MapPicker } from '../../../shared/components/MapPicker';
import { PageHeader } from '../../../shared/components/PageHeader';
import { StatCard } from '../../../shared/components/StatCard';
import { StatusText } from '../../../shared/components/StatusText';
import type { Assignment } from '../../../shared/types/domain';
import {
  formatDate,
  formatShortId,
  getVehicleTypeLabel,
} from '../../../shared/utils/formatters';
import { useEmployeePortal } from '../hooks/useEmployeePortal';
import { EMPLOYEE_VEHICLE_TYPES } from '../utils/employeeRequestUtils';
import '../styles/employeePortal.css';

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'Todos los estados' },
  { value: 'PENDIENTE', label: 'Pendiente' },
  { value: 'EN_CURSO', label: 'En curso' },
  { value: 'FINALIZADA', label: 'Finalizada' },
  { value: 'INTERRUMPIDA_POR_INCIDENTE', label: 'Interrumpida' },
  { value: 'CANCELADA', label: 'Cancelada' },
];

export function EmployeePortalView() {
  const [plannedDest, setPlannedDest] = useState<{ lat: number; lon: number } | null>(null);
  const {
    assignments,
    metrics,
    loading,
    loadError,
    statusFilter,
    setStatusFilter,
    form,
    setForm,
    formErrors,
    submitting,
    cancelTarget,
    setCancelTarget,
    cancelling,
    loadAssignments,
    handleSubmit,
    confirmCancel,
  } = useEmployeePortal();

  const columns: TableColumn<Assignment>[] = [
    {
      key: 'id',
      header: 'Asignación',
      render: (row) => (
        <span className="font-medium text-slate-900 tabular-nums" title={row.id}>
          {formatShortId(row.id)}
        </span>
      ),
    },
    {
      key: 'vehicle',
      header: 'Tipo / Vehículo',
      render: (row) => (
        <div>
          <p className="text-sm text-slate-800">{getVehicleTypeLabel(row.vehicle_type)}</p>
          <p className="text-xs text-slate-500 tabular-nums">
            {row.vehicle_id ? formatShortId(row.vehicle_id) : 'Por confirmar'}
          </p>
        </div>
      ),
    },
    {
      key: 'driver',
      header: 'Conductor',
      render: (row) => (
        <span className="text-xs text-slate-600 tabular-nums">
          {row.driver_id ? formatShortId(row.driver_id) : 'Sin asignar'}
        </span>
      ),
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
      header: 'Acción',
      align: 'right',
      render: (row) => {
        const isPending = row.status.toUpperCase() === 'PENDIENTE';
        if (!isPending) return <span className="text-xs text-slate-400">—</span>;
        return (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCancelTarget(row)}
            icon={<FiXCircle className="h-3.5 w-3.5 text-red-700" />}
            className="text-red-700 hover:bg-red-50 hover:text-red-800"
          >
            Cancelar
          </Button>
        );
      },
    },
  ];

  return (
    <div>
      <PageHeader
        title="Solicitudes de vehículo"
        subtitle="Registra nuevas solicitudes corporativas y haz seguimiento a tus asignaciones."
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={loadAssignments}
            icon={<FiRefreshCw className="h-3.5 w-3.5" />}
          >
            Actualizar
          </Button>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard label="Asignaciones en curso" value={metrics.active} tone="positive" />
        <StatCard label="Pendientes de inicio" value={metrics.pending} tone="warning" />
        <StatCard label="Completadas" value={metrics.completed} />
      </div>

      {loadError ? (
        <AlertBanner
          variant="warning"
          title="Servicio de asignaciones no disponible"
          message={loadError.message}
          onRetry={loadAssignments}
          className="mb-5"
        />
      ) : null}

      <div className="employee-portal-grid">
        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900">Solicitar vehículo corporativo</h2>
          <p className="mt-1 text-xs text-slate-500">
            El sistema valida disponibilidad de vehículos y conductores con documentos vigentes.
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
            <Input
              label="Identificador de empleado"
              name="employee_id"
              value={form.employee_id}
              onChange={(e) => setForm((prev) => ({ ...prev, employee_id: e.target.value }))}
              error={formErrors.employee_id}
              placeholder="Ej. employee1…"
              required
            />

            <CustomSelect
              label="Tipo de vehículo"
              value={form.vehicle_type}
              options={EMPLOYEE_VEHICLE_TYPES}
              onChange={(value) => setForm((prev) => ({ ...prev, vehicle_type: value }))}
              error={formErrors.vehicle_type}
              required
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Fecha de inicio"
                name="start_date"
                type="date"
                value={form.start_date}
                onChange={(e) => setForm((prev) => ({ ...prev, start_date: e.target.value }))}
                error={formErrors.start_date}
                required
              />
              <Input
                label="Fecha de fin"
                name="end_date"
                type="date"
                value={form.end_date}
                onChange={(e) => setForm((prev) => ({ ...prev, end_date: e.target.value }))}
                error={formErrors.end_date}
                required
              />
            </div>

            <MapPicker
              label="Ubicación de destino en el mapa (opcional)"
              hint="Selecciona en el mapa el punto aproximado donde requieres el traslado."
              lat={plannedDest?.lat ?? null}
              lon={plannedDest?.lon ?? null}
              onChange={setPlannedDest}
              heightClass="h-44"
            />

            <Button
              type="submit"
              loading={submitting}
              className="w-full"
              icon={<FiSend className="h-3.5 w-3.5" />}
            >
              {submitting ? 'Enviando solicitud…' : 'Enviar solicitud'}
            </Button>
          </form>
        </section>

        <section className="space-y-3 min-w-0">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Mis asignaciones</h2>
            <div className="w-full sm:w-52">
              <CustomSelect
                value={statusFilter}
                options={STATUS_OPTIONS}
                onChange={setStatusFilter}
              />
            </div>
          </div>

          <DataTable
            columns={columns}
            rows={assignments}
            rowKey={(row) => row.id}
            loading={loading}
            emptyTitle="Sin asignaciones registradas"
            emptyDescription="Crea una solicitud en el formulario lateral para reservar un vehículo corporativo."
          />
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={confirmCancel}
        loading={cancelling}
        title="Cancelar asignación pendiente"
        message={
          cancelTarget
            ? `La asignación ${cancelTarget.id} pasará a estado CANCELADA y liberará el vehículo y conductor reservados. ¿Deseas continuar?`
            : ''
        }
        confirmLabel="Sí, cancelar asignación"
      />
    </div>
  );
}
