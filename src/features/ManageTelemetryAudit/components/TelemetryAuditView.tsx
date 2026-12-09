import { FiMapPin, FiRefreshCw } from 'react-icons/fi';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertBanner } from '../../../shared/components/AlertBanner';
import { Button } from '../../../shared/components/Button';
import { CopyableId } from '../../../shared/components/CopyableId';
import { CustomSelect } from '../../../shared/components/CustomSelect';
import { DataTable, type TableColumn } from '../../../shared/components/DataTable';
import { EmptyState } from '../../../shared/components/EmptyState';
import { Input } from '../../../shared/components/Input';
import { LoadingState } from '../../../shared/components/LoadingState';
import { PageHeader } from '../../../shared/components/PageHeader';
import { RouteMapPreview } from '../../../shared/components/RouteMapPreview';
import { StatCard } from '../../../shared/components/StatCard';
import { StatusText } from '../../../shared/components/StatusText';
import type { FuelRecord, RouteRecord } from '../../../shared/types/domain';
import {
  formatCurrencyCOP,
  formatDateTime,
  formatDuration,
  formatNumber,
  formatShortId,
} from '../../../shared/utils/formatters';
import { extractCoords } from '../../ManageDriverRoutes/utils/driverRoutesUtils';
import { useTelemetryAudit } from '../hooks/useTelemetryAudit';
import {
  FUEL_ANOMALY_OPTIONS,
  ROUTE_STATUS_FILTER_OPTIONS,
} from '../utils/telemetryAuditUtils';
import '../styles/telemetryAudit.css';

export function TelemetryAuditView() {
  const {
    routes,
    routesPage,
    setRoutesPage,
    routesTotal,
    routeStatus,
    setRouteStatus,
    vehicleFilter,
    setVehicleFilter,
    dateFrom,
    setDateFrom,
    dateTo,
    setDateTo,
    loadingRoutes,
    routesError,
    loadRoutes,
    selectedRoute,
    loadingRouteDetail,
    selectRoute,
    pageDistanceKm,
    fuelRecords,
    fuelSummary,
    fuelAnomalyFilter,
    setFuelAnomalyFilter,
    loadingFuel,
    fuelError,
    loadFuel,
    efficiencyChartData,
  } = useTelemetryAudit();

  const selectedCoords = extractCoords(selectedRoute);

  const routeColumns: TableColumn<RouteRecord>[] = [
    {
      key: 'id',
      header: 'Ruta',
      render: (row) => (
        <span className="font-medium text-slate-900 tabular-nums" title={row.id}>
          {formatShortId(row.id)}
        </span>
      ),
    },
    {
      key: 'vehicle',
      header: 'Vehículo',
      render: (row) => (
        <span className="text-xs text-slate-700 tabular-nums" title={row.vehiculo_id}>
          {formatShortId(row.vehiculo_id)}
        </span>
      ),
    },
    {
      key: 'start',
      header: 'Inicio',
      render: (row) => (
        <span className="text-xs text-slate-600 tabular-nums">{formatDateTime(row.hora_inicio)}</span>
      ),
    },
    {
      key: 'distance',
      header: 'Distancia',
      align: 'right',
      render: (row) => (
        <span className="text-xs font-medium text-slate-800 tabular-nums">
          {formatNumber(row.distancia_recorrida_km, 'km')}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Estado',
      render: (row) => <StatusText status={row.estado} />,
    },
  ];

  const fuelColumns: TableColumn<FuelRecord>[] = [
    {
      key: 'date',
      header: 'Fecha',
      render: (row) => (
        <span className="text-xs text-slate-600 tabular-nums">{formatDateTime(row.recorded_at)}</span>
      ),
    },
    {
      key: 'vehicle',
      header: 'Vehículo',
      render: (row) => (
        <span className="text-xs text-slate-800 tabular-nums">{formatShortId(row.vehicle_id)}</span>
      ),
    },
    {
      key: 'gal',
      header: 'Galones',
      align: 'right',
      render: (row) => (
        <span className="text-xs text-slate-700 tabular-nums">
          {formatNumber(row.gallons_purchased, 'gal')}
        </span>
      ),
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
    {
      key: 'eff',
      header: 'Rendimiento',
      align: 'right',
      render: (row) => (
        <span className="text-xs font-medium text-slate-800 tabular-nums">
          {row.efficiency_km_per_gallon != null
            ? formatNumber(row.efficiency_km_per_gallon, 'km/gal')
            : 'Parcial'}
        </span>
      ),
    },
    {
      key: 'anomaly',
      header: 'Consumo',
      render: (row) => (
        <StatusText
          label={row.anomalous_consumption ? 'Anómalo' : 'Normal'}
          tone={row.anomalous_consumption ? 'danger' : 'positive'}
        />
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Auditoría de telemetría y combustible"
        subtitle="Historial geoespacial de recorridos y control de eficiencia de combustible."
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              loadRoutes();
              loadFuel();
            }}
            icon={<FiRefreshCw className="h-3.5 w-3.5" />}
          >
            Actualizar
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Rutas registradas"
          value={routesTotal}
          helper="Según filtros activos"
        />
        <StatCard
          label="Distancia en vista"
          value={formatNumber(pageDistanceKm, 'km')}
          helper="Distancia registrada"
          tone="positive"
        />
        <StatCard
          label="Gasto combustible filtrado"
          value={fuelSummary ? formatCurrencyCOP(fuelSummary.total_cost) : '—'}
          helper={fuelSummary ? `${formatNumber(fuelSummary.total_gallons, 'gal')} cargados` : undefined}
        />
        <StatCard
          label="Consumos anómalos"
          value={fuelSummary?.anomalous_records ?? 0}
          helper="Desviación > 30% vs promedio"
          tone={(fuelSummary?.anomalous_records ?? 0) > 0 ? 'danger' : 'default'}
        />
      </div>

      {/* Filtros de telemetría */}
      <section className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <CustomSelect
          label="Estado de ruta"
          value={routeStatus}
          options={ROUTE_STATUS_FILTER_OPTIONS}
          onChange={setRouteStatus}
        />
        <Input
          label="Filtrar por código de vehículo"
          name="auditVehicle"
          placeholder="Opcional…"
          value={vehicleFilter}
          onChange={(e) => setVehicleFilter(e.target.value)}
        />
        <Input
          label="Desde"
          name="auditFrom"
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
        />
        <Input
          label="Hasta"
          name="auditTo"
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
        />
      </section>

      {routesError ? (
        <AlertBanner
          variant="error"
          title="No fue posible cargar las rutas"
          message={routesError.message}
          onRetry={loadRoutes}
        />
      ) : null}

      <div className="telemetry-split">
        <DataTable
          columns={routeColumns}
          rows={routes}
          rowKey={(row) => row.id}
          loading={loadingRoutes}
          selectedRowKey={selectedRoute?.id}
          onRowClick={selectRoute}
          page={routesPage}
          size={12}
          total={routesTotal}
          onPageChange={setRoutesPage}
          emptyTitle="Sin rutas para los filtros aplicados"
          emptyDescription="Ajusta el rango de fechas o el estado para consultar el historial de telemetría."
        />

        <aside className="rounded-lg border border-slate-200 bg-white p-5">
          {!selectedRoute ? (
            <EmptyState
              title="Detalle geoespacial"
              description="Selecciona una ruta de la tabla para ver origen, destino y distancia recorrida."
              icon={<FiMapPin className="h-5 w-5" />}
            />
          ) : loadingRouteDetail ? (
            <LoadingState variant="spinner" label="Consultando coordenadas de la ruta…" />
          ) : (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                    <span>Ruta</span>
                    <CopyableId value={selectedRoute.id} short />
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <span>Asignación</span>
                    <CopyableId value={selectedRoute.asignacion_id} short />
                  </div>
                </div>
                <StatusText status={selectedRoute.estado} />
              </div>

              <RouteMapPreview
                originLat={selectedCoords.originLat}
                originLon={selectedCoords.originLon}
                destLat={selectedCoords.destLat}
                destLon={selectedCoords.destLon}
                status={selectedRoute.estado}
              />

              <dl className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="text-slate-500">Vehículo</dt>
                  <dd className="mt-0.5">
                    <CopyableId value={selectedRoute.vehiculo_id} short />
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Conductor</dt>
                  <dd className="mt-0.5">
                    {selectedRoute.conductor_id ? (
                      <CopyableId value={selectedRoute.conductor_id} short />
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Distancia recorrida</dt>
                  <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                    {formatNumber(selectedRoute.distancia_recorrida_km, 'km')}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Duración</dt>
                  <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                    {formatDuration(selectedRoute.hora_inicio, selectedRoute.hora_fin)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Inicio</dt>
                  <dd className="mt-0.5 text-slate-700 tabular-nums">
                    {formatDateTime(selectedRoute.hora_inicio)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Cierre</dt>
                  <dd className="mt-0.5 text-slate-700 tabular-nums">
                    {formatDateTime(selectedRoute.hora_fin)}
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </aside>
      </div>

      {/* Sección Combustible G8 */}
      <section className="space-y-4 border-t border-slate-200 pt-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Registros y eficiencia de combustible
            </h2>
            <p className="text-xs text-slate-500">
              Auditoría de tanqueos por vehículo y detección automática de anomalías.
            </p>
          </div>
          <div className="w-full sm:w-56">
            <CustomSelect
              value={fuelAnomalyFilter}
              options={FUEL_ANOMALY_OPTIONS}
              onChange={setFuelAnomalyFilter}
            />
          </div>
        </div>

        {fuelError ? (
          <AlertBanner
            variant="warning"
            title="Servicio de combustible no disponible"
            message={fuelError.message}
            onRetry={loadFuel}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <DataTable
                columns={fuelColumns}
                rows={fuelRecords}
                rowKey={(row) => row.id}
                loading={loadingFuel}
                emptyTitle="Sin registros de combustible"
                emptyDescription="Cuando los conductores registren tanqueos en ruta se mostrarán aquí."
              />
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-4 lg:col-span-5">
              <h3 className="text-xs font-semibold text-slate-900">
                Rendimiento reciente (km/galón)
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Verde indica rendimiento normal; rojo señala desviación anómala.
              </p>

              {efficiencyChartData.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500">
                  Sin tanqueos con rendimiento calculado todavía.
                </div>
              ) : (
                <div className="mt-4 h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={efficiencyChartData}
                      margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                    >
                      <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: 6,
                          border: '1px solid #E2E8F0',
                          fontSize: 12,
                        }}
                      />
                      <Bar dataKey="efficiency" name="km/gal" radius={[4, 4, 0, 0]} maxBarSize={36}>
                        {efficiencyChartData.map((entry, idx) => (
                          <Cell
                            key={idx}
                            fill={entry.anomalous ? '#B91C1C' : '#15803D'}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
