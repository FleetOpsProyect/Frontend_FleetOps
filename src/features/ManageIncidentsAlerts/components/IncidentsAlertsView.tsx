import { FiAlertTriangle, FiRefreshCw, FiSearch } from 'react-icons/fi';
import { AlertBanner } from '../../../shared/components/AlertBanner';
import { Button } from '../../../shared/components/Button';
import { CopyableId } from '../../../shared/components/CopyableId';
import { CustomSelect } from '../../../shared/components/CustomSelect';
import { DataTable, type TableColumn } from '../../../shared/components/DataTable';
import { EmptyState } from '../../../shared/components/EmptyState';
import { LoadingState } from '../../../shared/components/LoadingState';
import { Modal } from '../../../shared/components/Modal';
import { PageHeader } from '../../../shared/components/PageHeader';
import { StatCard } from '../../../shared/components/StatCard';
import { StatusText } from '../../../shared/components/StatusText';
import type { Incident } from '../../../shared/types/domain';
import { formatDateTime, formatShortId } from '../../../shared/utils/formatters';
import { useIncidentsAlerts } from '../hooks/useIncidentsAlerts';
import { INCIDENT_SEVERITY_OPTIONS } from '../utils/incidentsAlertsUtils';
import '../styles/incidentsAlerts.css';

export function IncidentsAlertsView() {
  const {
    incidents,
    incidentsTotal,
    incidentsPage,
    setIncidentsPage,
    bySeverity,
    incidentSeverity,
    setIncidentSeverity,
    assignmentFilter,
    setAssignmentFilter,
    loadingIncidents,
    incidentsError,
    loadIncidents,
    selectedIncident,
    setSelectedIncident,
    inspectIncident,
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
      key: 'status',
      header: 'Estado',
      render: (row) => <StatusText status={row.status || 'REPORTADO'} />,
    },
    {
      key: 'desc',
      header: 'Descripción',
      render: (row) => (
        <p className="max-w-md truncate text-xs text-slate-700" title={row.description}>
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
        title="Gestión de incidentes en ruta"
        subtitle="Historial completo de novedades reportadas durante recorridos activos y su nivel de severidad."
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={loadIncidents}
            icon={<FiRefreshCw className="h-3.5 w-3.5" />}
          >
            Actualizar
          </Button>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          label="Incidentes registrados"
          value={incidentsTotal}
          helper="Total según filtros activos"
        />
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
      </div>

      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <FiSearch
            className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={assignmentFilter}
            onChange={(e) => setAssignmentFilter(e.target.value)}
            placeholder="Filtrar por ID de asignación…"
            aria-label="Filtrar por ID de asignación"
            className="w-full rounded-md border border-slate-300 bg-white py-1.5 pr-3 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20"
          />
        </div>
        <div className="w-full sm:w-52">
          <CustomSelect
            value={incidentSeverity}
            options={INCIDENT_SEVERITY_OPTIONS}
            onChange={setIncidentSeverity}
          />
        </div>
      </div>

      {incidentsError ? (
        <div className="mb-4">
          <AlertBanner
            variant={incidentsError.isServiceUnavailable ? 'warning' : 'error'}
            title="No se pudo cargar el historial de incidentes"
            message={incidentsError.message}
            onRetry={loadIncidents}
          />
        </div>
      ) : null}

      {loadingIncidents ? (
        <LoadingState rows={6} />
      ) : incidents.length === 0 ? (
        <EmptyState
          icon={<FiAlertTriangle className="h-5 w-5" />}
          title="Sin incidentes registrados"
          description="No se encontraron incidentes con los filtros seleccionados."
        />
      ) : (
        <DataTable
          columns={incidentColumns}
          rows={incidents}
          rowKey={(row) => row.incident_id}
          onRowClick={inspectIncident}
          page={incidentsPage}
          size={15}
          total={incidentsTotal}
          onPageChange={setIncidentsPage}
        />
      )}

      <Modal
        open={Boolean(selectedIncident)}
        onClose={() => setSelectedIncident(null)}
        title="Detalle del incidente"
        subtitle={
          selectedIncident ? `Registro ${formatShortId(selectedIncident.incident_id)}` : undefined
        }
        footer={
          <Button variant="secondary" onClick={() => setSelectedIncident(null)}>
            Cerrar
          </Button>
        }
      >
        {selectedIncident ? (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <StatusText status={selectedIncident.severity} />
              <span className="text-slate-500 tabular-nums">
                {formatDateTime(selectedIncident.reported_at)}
              </span>
            </div>

            <div className="rounded-md border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-800">
              {selectedIncident.description}
            </div>

            <dl className="grid grid-cols-1 gap-3 border-t border-slate-200 pt-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <dt className="text-[11px] uppercase tracking-wider text-slate-400">
                  Código del incidente
                </dt>
                <dd className="mt-0.5">
                  <CopyableId value={selectedIncident.incident_id} />
                </dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-wider text-slate-400">Estado</dt>
                <dd className="mt-0.5">
                  <StatusText status={selectedIncident.status || 'REPORTADO'} />
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-[11px] uppercase tracking-wider text-slate-400">
                  Asignación asociada
                </dt>
                <dd className="mt-0.5">
                  <CopyableId value={selectedIncident.assignment_id} />
                </dd>
              </div>
            </dl>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
