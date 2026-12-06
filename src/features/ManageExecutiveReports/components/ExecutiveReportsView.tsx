import { FiRefreshCw } from 'react-icons/fi';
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
import { CustomSelect } from '../../../shared/components/CustomSelect';
import { Input } from '../../../shared/components/Input';
import { LoadingState } from '../../../shared/components/LoadingState';
import { PageHeader } from '../../../shared/components/PageHeader';
import { StatCard } from '../../../shared/components/StatCard';
import type { ReportRange } from '../../../shared/types/domain';
import {
  formatCurrencyCOP,
  formatDateTime,
  formatInteger,
  formatNumber,
  formatShortId,
} from '../../../shared/utils/formatters';
import { useExecutiveReports } from '../hooks/useExecutiveReports';
import { REPORT_RANGE_OPTIONS } from '../utils/executiveReportsUtils';
import '../styles/executiveReports.css';

export function ExecutiveReportsView() {
  const {
    rango,
    setRango,
    fechaDesde,
    setFechaDesde,
    fechaHasta,
    setFechaHasta,
    report,
    fleetFallback,
    resolvedTotalFleet,
    resolvedAvailable,
    availabilityPct,
    fleetDistribution,
    maintenanceComparison,
    loading,
    error,
    loadReport,
  } = useExecutiveReports();

  const unavailableSources = report?.fuentes_no_disponibles ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Panel ejecutivo de gerencia"
        subtitle={
          report?.fecha_generacion
            ? `Consolidado operativo de flota — Generado el ${formatDateTime(report.fecha_generacion)}`
            : 'Consolidado operativo de disponibilidad, mantenimiento, combustible, incidentes y cumplimiento documental.'
        }
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={loadReport}
            loading={loading}
            icon={<FiRefreshCw className="h-3.5 w-3.5" />}
          >
            Actualizar reporte
          </Button>
        }
      />

      {/* Controles de periodo */}
      <section className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-4 sm:items-end">
        <CustomSelect
          label="Periodo del reporte"
          value={rango}
          options={REPORT_RANGE_OPTIONS}
          onChange={(v) => setRango(v as ReportRange)}
        />
        {rango === 'PERSONALIZADO' ? (
          <>
            <Input
              label="Fecha desde"
              name="reportFrom"
              type="date"
              value={fechaDesde}
              onChange={(e) => setFechaDesde(e.target.value)}
            />
            <Input
              label="Fecha hasta"
              name="reportTo"
              type="date"
              value={fechaHasta}
              onChange={(e) => setFechaHasta(e.target.value)}
            />
          </>
        ) : null}
        <div>
          <Button variant="secondary" onClick={loadReport}>
            Aplicar periodo
          </Button>
        </div>
      </section>

      {error ? (
        <AlertBanner
          variant="error"
          title="No se pudo obtener el reporte ejecutivo"
          message={error.message}
          onRetry={loadReport}
        />
      ) : null}

      {unavailableSources.length > 0 ? (
        <AlertBanner
          variant="warning"
          title="Reporte parcial — algunas fuentes no respondieron"
          message={`Microservicios temporalmente no disponibles en el consolidado: ${unavailableSources.join(', ')}.${
            fleetFallback
              ? ' Los conteos base de inventario se respaldaron desde el servicio de Vehículos (G7).'
              : ''
          }`}
        />
      ) : null}

      {loading && !report ? (
        <LoadingState rows={5} />
      ) : (
        <>
          {/* KPIs principales */}
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Disponibilidad operativa"
              value={availabilityPct}
              helper={
                resolvedTotalFleet != null
                  ? `${formatInteger(resolvedAvailable)} de ${formatInteger(resolvedTotalFleet)} vehículos`
                  : 'Sin datos de inventario'
              }
              tone="positive"
            />
            <StatCard
              label="Órdenes de mantenimiento"
              value={formatInteger(report?.ordenes_abiertas)}
              helper={
                report?.ordenes_preventivas != null || report?.ordenes_correctivas != null
                  ? `Preventivas: ${report?.ordenes_preventivas ?? 0} / Correctivas: ${report?.ordenes_correctivas ?? 0}`
                  : 'Fuente de taller pendiente'
              }
              tone="warning"
            />
            <StatCard
              label="Tiempo medio reparación"
              value={
                report?.tiempo_medio_reparacion_horas != null
                  ? formatNumber(report.tiempo_medio_reparacion_horas, 'h')
                  : '—'
              }
              helper="Promedio de órdenes completadas"
            />
            <StatCard
              label="Distancia total registrada"
              value={
                report?.distancia_total_recorrida_km != null
                  ? formatNumber(report.distancia_total_recorrida_km, 'km')
                  : '—'
              }
              helper={
                report?.rutas_en_curso != null
                  ? `${report.rutas_en_curso} rutas en curso actualmente`
                  : undefined
              }
            />
          </section>

          {/* Segunda fila de métricas financieras y alertas */}
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Costo combustible"
              value={formatCurrencyCOP(report?.costo_total_combustible)}
              helper={
                report?.galones_totales != null
                  ? `${formatNumber(report.galones_totales, 'gal')} / ${formatNumber(report.rendimiento_promedio_flota_km_gal, 'km/gal')}`
                  : undefined
              }
            />
            <StatCard
              label="Consumos anómalos"
              value={formatInteger(report?.registros_consumo_anomalo)}
              tone={(report?.registros_consumo_anomalo ?? 0) > 0 ? 'danger' : 'default'}
            />
            <StatCard
              label="Incidentes del periodo"
              value={formatInteger(report?.incidentes_total)}
              helper={
                report?.incidentes_graves != null
                  ? `Leves: ${report.incidentes_leves ?? 0} / Graves: ${report.incidentes_graves ?? 0}`
                  : undefined
              }
              tone={(report?.incidentes_graves ?? 0) > 0 ? 'danger' : 'default'}
            />
            <StatCard
              label="Alertas críticas pendientes"
              value={formatInteger(report?.alertas_criticas_pendientes)}
              tone={(report?.alertas_criticas_pendientes ?? 0) > 0 ? 'danger' : 'default'}
            />
          </section>

          {/* Gráficas sobrias */}
          <section className="reports-analytics-grid">
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-900">
                Distribución actual de la flota
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Cantidad de vehículos por estado operativo al momento de la consulta.
              </p>

              <div className="mt-4 h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={fleetDistribution}
                    margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 6,
                        border: '1px solid #E2E8F0',
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="value" name="Vehículos" radius={[4, 4, 0, 0]} maxBarSize={44}>
                      {fleetDistribution.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-900">
                Mantenimiento e incidentes
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Comparativa entre intervenciones preventivas, correctivas e incidentes reportados.
              </p>

              <div className="mt-4 h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={maintenanceComparison}
                    layout="vertical"
                    margin={{ top: 8, right: 16, left: 12, bottom: 0 }}
                  >
                    <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11, fill: '#64748B' }} allowDecimals={false} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={130}
                      tick={{ fontSize: 11, fill: '#475569' }}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 6,
                        border: '1px solid #E2E8F0',
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="cantidad" name="Registros" radius={[0, 4, 4, 0]} maxBarSize={24}>
                      {maintenanceComparison.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* Cumplimiento legal y rankings */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-900">
                Cumplimiento documental (SOAT, Tecnomecánica y Licencias)
              </h2>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 font-medium">Categoría</th>
                      <th className="py-2 text-right font-medium">Por vencer (30d)</th>
                      <th className="py-2 text-right font-medium">Vencidos</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    <tr>
                      <td className="py-2.5 text-slate-800">Vehículos</td>
                      <td className="py-2.5 text-right font-medium text-[#B45309]">
                        {formatInteger(report?.documentos_por_vencer_30d?.VEHICLE)}
                      </td>
                      <td className="py-2.5 text-right font-medium text-[#B91C1C]">
                        {formatInteger(report?.documentos_vencidos?.VEHICLE)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 text-slate-800">Conductores</td>
                      <td className="py-2.5 text-right font-medium text-[#B45309]">
                        {formatInteger(report?.documentos_por_vencer_30d?.DRIVER)}
                      </td>
                      <td className="py-2.5 text-right font-medium text-[#B91C1C]">
                        {formatInteger(report?.documentos_vencidos?.DRIVER)}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 font-medium text-slate-900">Total consolidado</td>
                      <td className="py-2.5 text-right font-semibold text-[#B45309]">
                        {formatInteger(report?.documentos_por_vencer_30d?.total)}
                      </td>
                      <td className="py-2.5 text-right font-semibold text-[#B91C1C]">
                        {formatInteger(report?.documentos_vencidos?.total)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-900">
                Vehículos con mayor gasto de combustible
              </h2>
              {!report?.top_vehiculos_costo || report.top_vehiculos_costo.length === 0 ? (
                <p className="mt-4 text-xs text-slate-500">
                  Sin datos de ranking de combustible registrados para el periodo consultado.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-slate-100 text-xs">
                  {report.top_vehiculos_costo.map((item) => (
                    <li
                      key={item.vehicle_id}
                      className="flex items-center justify-between py-2.5 tabular-nums"
                    >
                      <span className="font-medium text-slate-800">
                        {formatShortId(item.vehicle_id, 12)}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {formatCurrencyCOP(item.costo)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
