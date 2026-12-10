import { useState } from 'react';
import { FiAlertTriangle, FiDroplet, FiRefreshCw, FiSearch } from 'react-icons/fi';
import { AlertBanner } from '../../../shared/components/AlertBanner';
import { Button } from '../../../shared/components/Button';
import { ConfirmDialog } from '../../../shared/components/ConfirmDialog';
import { CopyableId } from '../../../shared/components/CopyableId';
import { DataTable, type TableColumn } from '../../../shared/components/DataTable';
import { Input } from '../../../shared/components/Input';
import { Modal } from '../../../shared/components/Modal';
import { PageHeader } from '../../../shared/components/PageHeader';
import { StatusText } from '../../../shared/components/StatusText';
import { TabNav } from '../../../shared/components/TabNav';
import { TextArea } from '../../../shared/components/TextArea';
import type { FuelRecord } from '../../../shared/types/domain';
import {
  formatCurrencyCOP,
  formatDateTime,
  formatNumber,
  formatShortId,
} from '../../../shared/utils/formatters';
import { useDriverFuelIncidents } from '../hooks/useDriverFuelIncidents';
import '../styles/fuelIncidents.css';

export function DriverFuelIncidentsView() {
  const [activeTab, setActiveTab] = useState<'fuel' | 'incident'>('fuel');
  const {
    activeRoute,
    loadingContext,
    fuelForm,
    setFuelForm,
    fuelErrors,
    submittingFuel,
    fuelHistory,
    syncingHistory,
    syncFuelHistory,
    fuelLookupId,
    setFuelLookupId,
    lookingUpFuel,
    handleLookupFuelById,
    selectedFuel,
    setSelectedFuel,
    incidentForm,
    setIncidentForm,
    incidentErrors,
    submittingIncident,
    confirmSevereOpen,
    setConfirmSevereOpen,
    lastIncidentResult,
    loadActiveRoute,
    handleFuelSubmit,
    handleIncidentSubmit,
    executeIncidentSubmit,
  } = useDriverFuelIncidents();

  const fuelColumns: TableColumn<FuelRecord>[] = [
    {
      key: 'date',
      header: 'Fecha',
      render: (row) => (
        <span className="text-xs text-slate-700 tabular-nums">
          {formatDateTime(row.recorded_at)}
        </span>
      ),
    },
    {
      key: 'assignment',
      header: 'Asignación',
      render: (row) => (
        <span className="font-mono text-xs text-slate-600 tabular-nums" title={row.assignment_id}>
          {formatShortId(row.assignment_id)}
        </span>
      ),
    },
    {
      key: 'gallons',
      header: 'Galones',
      align: 'right',
      render: (row) => (
        <div className="text-right tabular-nums">
          <p className="text-xs font-medium text-slate-900">
            {formatNumber(row.gallons_purchased, 'gal')}
          </p>
          <p className="text-[11px] text-slate-400">
            {row.full_tank ? 'Tanque lleno' : 'Parcial'}
          </p>
        </div>
      ),
    },
    {
      key: 'cost',
      header: 'Costo',
      align: 'right',
      render: (row) => (
        <span className="text-xs font-medium text-slate-800 tabular-nums">
          {formatCurrencyCOP(row.total_cost)}
        </span>
      ),
    },
    {
      key: 'odometer',
      header: 'Odómetro',
      align: 'right',
      render: (row) => (
        <span className="text-xs text-slate-600 tabular-nums">
          {formatNumber(row.odometer_km, 'km')}
        </span>
      ),
    },
    {
      key: 'efficiency',
      header: 'Rendimiento',
      align: 'right',
      render: (row) => (
        <span className="text-xs text-slate-700 tabular-nums">
          {row.efficiency_km_per_gallon != null
            ? formatNumber(row.efficiency_km_per_gallon, 'km/gal')
            : 'Pendiente'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Evaluación',
      render: (row) => (
        <StatusText
          label={row.anomalous_consumption ? 'Consumo anómalo' : 'Normal'}
          tone={row.anomalous_consumption ? 'danger' : 'positive'}
        />
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Combustible e incidentes en ruta"
        subtitle="Registra tanqueos vinculados a tu recorrido activo o reporta novedades e incidentes operativos."
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              loadActiveRoute();
              syncFuelHistory();
            }}
            loading={loadingContext || syncingHistory}
            icon={<FiRefreshCw className="h-3.5 w-3.5" />}
          >
            Sincronizar ruta activa
          </Button>
        }
      />

      {activeRoute ? (
        <AlertBanner
          variant="info"
          message={`Ruta en curso detectada (${formatShortId(activeRoute.id)}). La asignación ${activeRoute.asignacion_id} se autocompletó en ambos formularios.`}
          className="mb-5"
        />
      ) : !loadingContext ? (
        <AlertBanner
          variant="warning"
          message="No se detectó una ruta en curso automáticamente. Puedes ingresar el código de una asignación activa si corresponde."
          className="mb-5"
        />
      ) : null}

      <TabNav
        activeTab={activeTab}
        onChange={(id) => setActiveTab(id as 'fuel' | 'incident')}
        tabs={[
          { id: 'fuel', label: 'Registrar combustible', count: fuelHistory.length || undefined },
          { id: 'incident', label: 'Reportar incidente' },
        ]}
      />

      {activeTab === 'fuel' ? (
        <div className="space-y-6">
          <section className="w-full rounded-lg border border-slate-200 bg-white p-5 sm:p-6">
            <div className="mb-5 border-b border-slate-100 pb-3">
              <h2 className="text-sm font-semibold text-slate-900">
                Registrar tanqueo de combustible
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                El cálculo de rendimiento (km/galón) y detección de anomalías se ejecuta al llenar
                el tanque.
              </p>
            </div>

            <form onSubmit={handleFuelSubmit} noValidate className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Input
                  label="ID de asignación en curso"
                  name="fuel_assignment_id"
                  placeholder="Código de la asignación activa…"
                  value={fuelForm.assignment_id}
                  onChange={(e) =>
                    setFuelForm((prev) => ({ ...prev, assignment_id: e.target.value }))
                  }
                  error={fuelErrors.assignment_id}
                  required
                />
                <Input
                  label="Odómetro actual (km)"
                  name="odometer_km"
                  type="number"
                  step="0.1"
                  min="0.1"
                  placeholder="Ej. 50300.0…"
                  hint="Debe ser estrictamente mayor a la última lectura registrada del vehículo."
                  value={fuelForm.odometer_km}
                  onChange={(e) =>
                    setFuelForm((prev) => ({ ...prev, odometer_km: e.target.value }))
                  }
                  error={fuelErrors.odometer_km}
                  required
                />
                <Input
                  label="Galones cargados"
                  name="gallons_purchased"
                  type="number"
                  step="0.001"
                  min="0.001"
                  placeholder="Ej. 10.500…"
                  value={fuelForm.gallons_purchased}
                  onChange={(e) =>
                    setFuelForm((prev) => ({ ...prev, gallons_purchased: e.target.value }))
                  }
                  error={fuelErrors.gallons_purchased}
                  required
                />
                <Input
                  label="Costo total (COP)"
                  name="total_cost"
                  type="number"
                  step="0.01"
                  min="1"
                  placeholder="Ej. 165000…"
                  value={fuelForm.total_cost}
                  onChange={(e) =>
                    setFuelForm((prev) => ({ ...prev, total_cost: e.target.value }))
                  }
                  error={fuelErrors.total_cost}
                  required
                />
              </div>

              <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <label className="flex cursor-pointer items-center gap-2.5 text-xs text-slate-700 select-none">
                  <input
                    type="checkbox"
                    checked={fuelForm.full_tank}
                    onChange={(e) =>
                      setFuelForm((prev) => ({ ...prev, full_tank: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-slate-300 accent-[#15803D]"
                  />
                  <span>Tanque lleno (habilita el cálculo automático de rendimiento km/gal)</span>
                </label>

                <Button
                  type="submit"
                  loading={submittingFuel}
                  className="w-full sm:w-auto sm:shrink-0"
                  icon={<FiDroplet className="h-3.5 w-3.5" />}
                >
                  {submittingFuel ? 'Guardando tanqueo…' : 'Guardar registro de combustible'}
                </Button>
              </div>
            </form>
          </section>

          <hr className="border-slate-200/80" />

          {/* Historial persistente de recargas del conductor */}
          <section className="space-y-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Historial de recargas de combustible
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Tus tanqueos registrados se conservan al recargar la página y se sincronizan con el
                  servidor. Haz clic en una fila para ver los códigos completos.
                </p>
              </div>

              <form
                onSubmit={handleLookupFuelById}
                className="flex w-full items-center gap-2 sm:w-auto"
              >
                <input
                  type="text"
                  value={fuelLookupId}
                  onChange={(e) => setFuelLookupId(e.target.value)}
                  placeholder="Consultar recarga por ID…"
                  aria-label="Consultar recarga por ID"
                  className="h-8 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#15803D] focus:outline-none focus:ring-2 focus:ring-[#15803D]/20 sm:w-56"
                />
                <Button
                  type="submit"
                  variant="secondary"
                  size="sm"
                  disabled={!fuelLookupId.trim()}
                  loading={lookingUpFuel}
                  icon={<FiSearch className="h-3.5 w-3.5" />}
                >
                  Buscar
                </Button>
              </form>
            </div>

            <DataTable
              columns={fuelColumns}
              rows={fuelHistory}
              rowKey={(row) => row.id}
              loading={syncingHistory && fuelHistory.length === 0}
              onRowClick={setSelectedFuel}
              emptyTitle="Sin recargas registradas todavía"
              emptyDescription="Cada tanqueo que guardes arriba aparecerá aquí permanentemente, o puedes consultar uno existente por su ID."
            />
          </section>
        </div>
      ) : (
        <section className="w-full rounded-lg border border-slate-200 bg-white p-5 sm:p-6">
          <div className="mb-5 border-b border-slate-100 pb-3">
            <h2 className="text-sm font-semibold text-slate-900">Reportar incidente en ruta</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Un incidente grave interrumpe la ruta, bloquea el vehículo y genera orden correctiva.
            </p>
          </div>

          <form onSubmit={handleIncidentSubmit} noValidate className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Input
                label="ID de asignación en curso"
                name="incident_assignment_id"
                placeholder="Código de la asignación activa…"
                value={incidentForm.assignment_id}
                onChange={(e) =>
                  setIncidentForm((prev) => ({ ...prev, assignment_id: e.target.value }))
                }
                error={incidentErrors.assignment_id}
                required
              />

              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-slate-700">
                  Severidad del incidente <span className="text-red-700">*</span>
                </span>
                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Severidad">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={incidentForm.severity === 'minor'}
                    onClick={() => setIncidentForm((prev) => ({ ...prev, severity: 'minor' }))}
                    className={`min-h-9 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      incidentForm.severity === 'minor'
                        ? 'border-amber-600 bg-amber-50/70 text-amber-900'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Leve (continúa ruta)
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={incidentForm.severity === 'severe'}
                    onClick={() => setIncidentForm((prev) => ({ ...prev, severity: 'severe' }))}
                    className={`min-h-9 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      incidentForm.severity === 'severe'
                        ? 'border-[#B91C1C] bg-red-50/70 text-[#991B1B]'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Grave (interrumpe ruta)
                  </button>
                </div>
              </div>
            </div>

            <TextArea
              label="Descripción detallada del incidente"
              name="incident_description"
              rows={4}
              maxLength={2000}
              placeholder="Indica ubicación aproximada, tipo de falla o novedad presentada…"
              hint={`${incidentForm.description.length} / 2000 caracteres`}
              value={incidentForm.description}
              onChange={(e) =>
                setIncidentForm((prev) => ({ ...prev, description: e.target.value }))
              }
              error={incidentErrors.description}
              required
            />

            <div className="flex justify-end border-t border-slate-100 pt-4">
              <Button
                type="submit"
                variant={incidentForm.severity === 'severe' ? 'danger' : 'primary'}
                loading={submittingIncident}
                className="w-full sm:w-auto"
                icon={<FiAlertTriangle className="h-3.5 w-3.5" />}
              >
                {submittingIncident
                  ? 'Enviando reporte…'
                  : incidentForm.severity === 'severe'
                    ? 'Reportar incidente grave'
                    : 'Reportar incidente leve'}
              </Button>
            </div>
          </form>

          {lastIncidentResult ? (
            <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
              <p className="font-semibold text-slate-900">Incidente registrado (inmutable)</p>
              <p className="mt-1 tabular-nums">
                ID: {lastIncidentResult.incident_id} / Severidad: {lastIncidentResult.severity}
              </p>
            </div>
          ) : null}
        </section>
      )}

      {/* Modal: Detalle de recarga */}
      <Modal
        open={Boolean(selectedFuel)}
        onClose={() => setSelectedFuel(null)}
        title="Detalle de recarga de combustible"
        subtitle={selectedFuel ? formatDateTime(selectedFuel.recorded_at) : undefined}
        footer={
          <Button variant="secondary" onClick={() => setSelectedFuel(null)}>
            Cerrar
          </Button>
        }
      >
        {selectedFuel ? (
          <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
            <div className="sm:col-span-2">
              <dt className="text-slate-500">Código del registro</dt>
              <dd className="mt-1">
                <CopyableId value={selectedFuel.id} />
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-slate-500">Asignación</dt>
              <dd className="mt-1">
                <CopyableId value={selectedFuel.assignment_id} />
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-slate-500">Vehículo</dt>
              <dd className="mt-1">
                <CopyableId value={selectedFuel.vehicle_id} />
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Galones cargados</dt>
              <dd className="mt-1 font-medium text-slate-900 tabular-nums">
                {formatNumber(selectedFuel.gallons_purchased, 'gal')} (
                {selectedFuel.full_tank ? 'Tanque lleno' : 'Parcial'})
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Costo total</dt>
              <dd className="mt-1 font-medium text-slate-900 tabular-nums">
                {formatCurrencyCOP(selectedFuel.total_cost)}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Odómetro</dt>
              <dd className="mt-1 font-medium text-slate-900 tabular-nums">
                {formatNumber(selectedFuel.odometer_km, 'km')}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Rendimiento</dt>
              <dd className="mt-1 font-medium text-slate-900 tabular-nums">
                {selectedFuel.efficiency_km_per_gallon != null
                  ? formatNumber(selectedFuel.efficiency_km_per_gallon, 'km/gal')
                  : 'Pendiente de tanque lleno'}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-slate-500">Evaluación</dt>
              <dd className="mt-1">
                <StatusText
                  label={selectedFuel.anomalous_consumption ? 'Consumo anómalo' : 'Consumo normal'}
                  tone={selectedFuel.anomalous_consumption ? 'danger' : 'positive'}
                />
              </dd>
            </div>
          </dl>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={confirmSevereOpen}
        onClose={() => setConfirmSevereOpen(false)}
        onConfirm={executeIncidentSubmit}
        loading={submittingIncident}
        title="Confirmar reporte de incidente grave"
        message="Al confirmar este reporte se interrumpirá automáticamente la ruta activa, el vehículo quedará bloqueado, se generará una orden correctiva en taller y tu estado pasará a revisión médica. ¿Deseas continuar?"
        confirmLabel="Confirmar incidente grave"
      />
    </div>
  );
}
