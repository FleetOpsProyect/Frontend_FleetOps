import { useState, type ReactNode } from 'react';
import {
  FiActivity,
  FiAlertOctagon,
  FiAlertTriangle,
  FiBell,
  FiCalendar,
  FiCheckCircle,
  FiClock,
  FiDroplet,
  FiFileText,
  FiGrid,
  FiMap,
  FiNavigation,
  FiRefreshCw,
  FiSend,
  FiTool,
  FiTruck,
} from 'react-icons/fi';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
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
import type { ReportRange } from '../../../shared/types/domain';
import {
  formatCurrencyCOP,
  formatDate,
  formatDateTime,
  formatInteger,
  formatNumber,
  getStatusLabel,
} from '../../../shared/utils/formatters';
import { useExecutiveReports } from '../hooks/useExecutiveReports';
import {
  DELIVERY_COLORS,
  DELIVERY_LABELS,
  RANGE_LABELS,
  REPORT_RANGE_OPTIONS,
  SEVERITY_COLORS,
  SEVERITY_LABELS,
  parsePercent,
  toSegments,
  validDuration,
} from '../utils/executiveReportsUtils';
import {
  BreakdownBar,
  KpiTile,
  MiniStat,
  RadialGauge,
  RankingList,
  SectionCard,
} from './ReportWidgets';
import '../styles/executiveReports.css';

const TOOLTIP_STYLE = {
  borderRadius: 8,
  border: '1px solid #E2E8F0',
  fontSize: 12,
  boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
};

type Seccion =
  | 'todos'
  | 'flota'
  | 'mantenimiento'
  | 'combustible'
  | 'telemetria'
  | 'incidentes'
  | 'alertas'
  | 'documentos';

const SECCIONES: Array<{ id: Seccion; label: string; icon: ReactNode }> = [
  { id: 'todos', label: 'Resumen general', icon: <FiGrid className="h-3.5 w-3.5" /> },
  { id: 'flota', label: 'Flota', icon: <FiTruck className="h-3.5 w-3.5" /> },
  { id: 'mantenimiento', label: 'Mantenimiento', icon: <FiTool className="h-3.5 w-3.5" /> },
  { id: 'combustible', label: 'Combustible', icon: <FiDroplet className="h-3.5 w-3.5" /> },
  { id: 'telemetria', label: 'Telemetría y rutas', icon: <FiMap className="h-3.5 w-3.5" /> },
  { id: 'incidentes', label: 'Incidentes', icon: <FiAlertTriangle className="h-3.5 w-3.5" /> },
  { id: 'alertas', label: 'Alertas', icon: <FiBell className="h-3.5 w-3.5" /> },
  { id: 'documentos', label: 'Documentos', icon: <FiFileText className="h-3.5 w-3.5" /> },
];

export function ExecutiveReportsView() {
  const [seccion, setSeccion] = useState<Seccion>('todos');
  const ver = (id: Seccion) => seccion === 'todos' || seccion === id;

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
  const periodo = report?.periodo;
  const periodoLabel = periodo?.rango
    ? `${RANGE_LABELS[periodo.rango] ?? periodo.rango}${
        periodo.fecha_desde ? ` · ${formatDate(periodo.fecha_desde)} – ${formatDate(periodo.fecha_hasta)}` : ''
      }`
    : 'Todo el histórico';

  const availabilityValue = parsePercent(availabilityPct);
  const operativa = parsePercent(report?.porcentaje_flota_operativa);
  const tiempoDisponible = parsePercent(report?.porcentaje_tiempo_disponible_periodo);
  const preventivoPct = parsePercent(report?.porcentaje_mantenimiento_preventivo);
  const mttr = validDuration(report?.tiempo_medio_reparacion_horas);
  const completados = report?.mantenimientos_completados_periodo;
  const rutas = report?.rutas_periodo;
  const atencion = report?.tiempo_promedio_atencion_minutos;
  const fleetTotalChart = fleetDistribution.reduce((s, d) => s + d.value, 0);

  const alertasPeriodo = toSegments(
    report?.alertas_periodo_por_severidad ?? report?.alertas_por_severidad,
    ['CRITICAL', 'WARNING', 'INFO'],
    SEVERITY_COLORS,
    SEVERITY_LABELS,
  );
  const enviosPeriodo = toSegments(
    report?.envios_periodo ?? report?.envios,
    ['sent', 'pending', 'failed'],
    DELIVERY_COLORS,
    DELIVERY_LABELS,
  );
  const enviosTotal = enviosPeriodo.reduce((s, x) => s + x.value, 0);
  const enviosOk = enviosPeriodo.find((s) => s.label === DELIVERY_LABELS.sent)?.value ?? 0;
  const tasaEntrega = enviosTotal > 0 ? (enviosOk / enviosTotal) * 100 : null;

  return (
    <div className="report-page space-y-6">
      {/* Encabezado con indicador principal */}
      <section className="report-hero relative overflow-hidden rounded-2xl px-6 py-6 text-white">
        <div className="report-hero-glow" aria-hidden />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-300">Reportes operativos</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">Panel ejecutivo de gerencia</h1>
            <p className="mt-1.5 text-sm text-slate-300">
              Disponibilidad, mantenimiento, combustible, rutas, incidentes, alertas y cumplimiento documental
              de toda la flota en un solo lugar.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              <span className="report-chip">
                <FiCalendar className="h-3.5 w-3.5" /> {periodoLabel}
              </span>
              {report?.fecha_generacion ? (
                <span className="report-chip">
                  <FiClock className="h-3.5 w-3.5" /> Generado {formatDateTime(report.fecha_generacion)}
                </span>
              ) : null}
              {periodo?.cubierto_por_eventos ? (
                <span className="report-chip report-chip-ok">
                  <FiActivity className="h-3.5 w-3.5" /> Periodo cubierto por eventos
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-5">
            <RadialGauge value={availabilityValue} label="Disponibilidad" />
            <div className="space-y-2 text-sm">
              <p className="text-slate-300">
                <span className="text-xl font-semibold tabular-nums text-white">{formatInteger(resolvedAvailable)}</span>{' '}
                de {formatInteger(resolvedTotalFleet)} vehículos disponibles
              </p>
              <Button
                variant="secondary"
                size="sm"
                onClick={loadReport}
                loading={loading}
                icon={<FiRefreshCw className="h-3.5 w-3.5" />}
              >
                Actualizar
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Controles de periodo */}
      <section className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-4 sm:items-end">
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

      {/* Selector de reporte específico */}
      <nav
        className="flex gap-1.5 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1.5"
        aria-label="Tipo de reporte"
      >
        {SECCIONES.map((s) => {
          const activa = seccion === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setSeccion(s.id)}
              aria-pressed={activa}
              className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                activa ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {s.icon}
              {s.label}
            </button>
          );
        })}
      </nav>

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
          title="Reporte parcial: algunas fuentes no respondieron"
          message={`Microservicios no disponibles en este momento: ${unavailableSources.join(', ')}. Sus indicadores aparecen sin dato.${
            fleetFallback ? ' Los conteos de inventario se respaldaron desde el servicio de Vehículos.' : ''
          }`}
        />
      ) : null}

      {loading && !report ? (
        <LoadingState rows={6} />
      ) : (
        <>
          {/* KPIs principales */}
          {seccion === 'todos' ? (
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <KpiTile
              icon={<FiCheckCircle className="h-4.5 w-4.5" />}
              label="Tiempo disponible en el periodo"
              value={report?.porcentaje_tiempo_disponible_periodo ?? '—'}
              helper={tiempoDisponible == null ? 'Necesita eventos de estado de Vehículos' : 'Horas disponibles sobre horas totales'}
              accent="green"
              progress={tiempoDisponible ?? operativa}
            />
            <KpiTile
              icon={<FiTool className="h-4.5 w-4.5" />}
              label="Órdenes de mantenimiento abiertas"
              value={formatInteger(report?.ordenes_abiertas)}
              helper={`Preventivo: ${report?.porcentaje_mantenimiento_preventivo ?? '—'} del total`}
              accent="amber"
              progress={preventivoPct}
            />
            <KpiTile
              icon={<FiDroplet className="h-4.5 w-4.5" />}
              label="Costo de combustible"
              value={formatCurrencyCOP(report?.costo_total_combustible)}
              helper={
                report?.galones_totales != null ? `${formatNumber(report.galones_totales, 'gal')} cargados` : undefined
              }
              accent="cyan"
            />
            <KpiTile
              icon={<FiAlertOctagon className="h-4.5 w-4.5" />}
              label="Alertas críticas pendientes"
              value={formatInteger(report?.alertas_criticas_pendientes)}
              helper="Sin atender al momento de la consulta"
              accent={(report?.alertas_criticas_pendientes ?? 0) > 0 ? 'red' : 'slate'}
              highlight={(report?.alertas_criticas_pendientes ?? 0) > 0}
            />
          </section>
          ) : null}

          {/* Flota */}
          {ver('flota') ? (
          <section className="reports-analytics-grid">
            <SectionCard
              icon={<FiTruck className="h-4 w-4" />}
              title="Distribución actual de la flota"
              subtitle="Vehículos por estado operativo al momento de la consulta."
              accent="green"
            >
              <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-[220px_1fr]">
                <div className="relative h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={fleetDistribution.filter((d) => d.value > 0)}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={62}
                        outerRadius={90}
                        paddingAngle={2}
                        stroke="none"
                      >
                        {fleetDistribution
                          .filter((d) => d.value > 0)
                          .map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                      </Pie>
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-semibold tabular-nums text-slate-900">
                      {formatInteger(resolvedTotalFleet ?? fleetTotalChart)}
                    </span>
                    <span className="text-[11px] text-slate-500">vehículos</span>
                  </div>
                </div>
                <ul className="space-y-2 text-sm">
                  {fleetDistribution.map((d) => (
                    <li key={d.name} className="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 hover:bg-slate-50">
                      <span className="flex items-center gap-2 text-slate-600">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                        {d.name}
                      </span>
                      <span className="font-semibold tabular-nums text-slate-900">{formatInteger(d.value)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </SectionCard>

            <SectionCard
              icon={<FiClock className="h-4 w-4" />}
              title="Más tiempo fuera de servicio"
              subtitle="Horas en mantenimiento, bloqueo o inactividad dentro del periodo."
              accent="red"
            >
              <RankingList
                accent="red"
                empty="Sin vehículos fuera de servicio en el periodo, o aún no llegan eventos de estado."
                items={(report?.top_vehiculos_fuera_de_servicio ?? []).map((v) => ({
                  id: v.vehicle_id,
                  value: v.horas,
                  label: formatNumber(v.horas, 'h'),
                  detail: getStatusLabel(v.estado),
                }))}
              />
            </SectionCard>
          </section>
          ) : null}

          {/* Mantenimiento */}
          {ver('mantenimiento') ? (
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <SectionCard
              icon={<FiTool className="h-4 w-4" />}
              title="Mantenimiento"
              subtitle="Estado actual del taller y trabajos completados en el periodo."
              accent="amber"
              className="lg:col-span-2"
            >
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <MiniStat label="Preventivas" value={formatInteger(report?.ordenes_preventivas)} tone="text-emerald-700" />
                <MiniStat label="Correctivas" value={formatInteger(report?.ordenes_correctivas)} tone="text-orange-600" />
                <MiniStat label="Tiempo medio de reparación" value={mttr == null ? '—' : formatNumber(mttr, 'h')} />
                <MiniStat label="Completados en el periodo" value={formatInteger(completados?.total)} />
              </div>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={maintenanceComparison} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                      <CartesianGrid stroke="#EEF2F7" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} allowDecimals={false} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: '#F1F5F9' }} />
                      <Bar dataKey="cantidad" name="Registros" radius={[6, 6, 0, 0]} maxBarSize={38}>
                        {maintenanceComparison.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div>
                  <p className="mb-2 text-xs font-medium text-slate-500">Completados por tipo en el periodo</p>
                  <BreakdownBar
                    empty="Ningún mantenimiento completado en el periodo."
                    segments={[
                      { label: 'Preventivos', value: completados?.PREVENTIVE ?? 0, color: '#22C55E' },
                      { label: 'Correctivos', value: completados?.CORRECTIVE ?? 0, color: '#F97316' },
                    ]}
                  />
                </div>
              </div>
            </SectionCard>

            <SectionCard
              icon={<FiTruck className="h-4 w-4" />}
              title="Vehículos con más mantenimientos"
              subtitle="Órdenes completadas en el periodo."
              accent="amber"
            >
              <RankingList
                accent="amber"
                empty="Sin mantenimientos completados en el periodo."
                items={(report?.top_vehiculos_mantenimiento ?? []).map((v) => ({
                  id: v.vehicle_id,
                  value: v.ordenes,
                  label: `${v.ordenes} ${v.ordenes === 1 ? 'orden' : 'órdenes'}`,
                }))}
              />
            </SectionCard>
          </section>
          ) : null}

          {/* Combustible */}
          {ver('combustible') ? (
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <SectionCard
              icon={<FiDroplet className="h-4 w-4" />}
              title="Combustible"
              subtitle="Consumo, rendimiento y registros fuera de lo normal."
              accent="cyan"
            >
              <div className="grid grid-cols-2 gap-2">
                <MiniStat label="Galones" value={formatNumber(report?.galones_totales, 'gal')} />
                <MiniStat
                  label="Rendimiento promedio"
                  value={report?.rendimiento_promedio_flota_km_gal == null ? '—' : formatNumber(report.rendimiento_promedio_flota_km_gal, 'km/gal')}
                />
                <MiniStat label="Costo total" value={formatCurrencyCOP(report?.costo_total_combustible)} />
                <MiniStat
                  label="Consumos anómalos"
                  value={formatInteger(report?.registros_consumo_anomalo)}
                  tone={(report?.registros_consumo_anomalo ?? 0) > 0 ? 'text-red-600' : 'text-slate-900'}
                />
              </div>
            </SectionCard>
            <SectionCard
              icon={<FiDroplet className="h-4 w-4" />}
              title="Mayor gasto de combustible"
              subtitle="Top 5 por costo en el periodo."
              accent="cyan"
            >
              <RankingList
                accent="cyan"
                empty="Sin tanqueos registrados en el periodo."
                items={(report?.top_vehiculos_costo ?? []).map((v) => ({
                  id: v.vehicle_id,
                  value: v.costo,
                  label: formatCurrencyCOP(v.costo),
                }))}
              />
            </SectionCard>
            <SectionCard
              icon={<FiAlertTriangle className="h-4 w-4" />}
              title="Más consumos anómalos"
              subtitle="Tanqueos con rendimiento muy por debajo de lo esperado."
              accent="red"
            >
              <RankingList
                accent="red"
                empty="Ningún consumo anómalo en el periodo."
                items={(report?.top_vehiculos_anomalias ?? []).map((v) => ({
                  id: v.vehicle_id,
                  value: v.registros,
                  label: `${v.registros} ${v.registros === 1 ? 'registro' : 'registros'}`,
                }))}
              />
            </SectionCard>
          </section>
          ) : null}

          {/* Rutas e incidentes */}
          {ver('telemetria') || ver('incidentes') ? (
          <section className={`grid grid-cols-1 gap-4 ${seccion === 'todos' ? 'lg:grid-cols-2' : ''}`}>
            {ver('telemetria') ? (
            <SectionCard
              icon={<FiMap className="h-4 w-4" />}
              title="Telemetría y rutas"
              subtitle="Recorridos reportados por Telemetría, rutas del periodo y asignaciones por atender."
              accent="blue"
            >
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <MiniStat label="Rutas en curso" value={formatInteger(report?.rutas_en_curso)} tone="text-blue-700" />
                <MiniStat label="Asignaciones pendientes" value={formatInteger(report?.asignaciones_pendientes)} />
                <MiniStat
                  label="Distancia recorrida"
                  value={formatNumber(report?.km_recorridos_periodo ?? report?.distancia_total_recorrida_km, 'km')}
                />
                <MiniStat
                  label="Duración promedio"
                  value={report?.duracion_promedio_ruta_minutos == null ? '—' : formatNumber(report.duracion_promedio_ruta_minutos, 'min')}
                />
              </div>
              <p className="mb-2 mt-4 text-xs font-medium text-slate-500">Rutas del periodo</p>
              <BreakdownBar
                empty="Sin rutas registradas en el periodo."
                segments={[
                  { label: 'Finalizadas', value: rutas?.finalizadas ?? 0, color: '#22C55E' },
                  {
                    label: 'En curso',
                    value: Math.max(0, (rutas?.iniciadas ?? 0) - (rutas?.finalizadas ?? 0) - (rutas?.interrumpidas ?? 0)),
                    color: '#3B82F6',
                  },
                  { label: 'Interrumpidas', value: rutas?.interrumpidas ?? 0, color: '#EF4444' },
                ]}
              />
              {seccion === 'telemetria' ? (
                <div className="mt-5 h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={[
                        { name: 'Iniciadas', valor: rutas?.iniciadas ?? 0, color: '#3B82F6' },
                        { name: 'Finalizadas', valor: rutas?.finalizadas ?? 0, color: '#22C55E' },
                        { name: 'Interrumpidas', valor: rutas?.interrumpidas ?? 0, color: '#EF4444' },
                        { name: 'En curso ahora', valor: report?.rutas_en_curso ?? 0, color: '#06B6D4' },
                        { name: 'Asig. pendientes', valor: report?.asignaciones_pendientes ?? 0, color: '#F59E0B' },
                      ]}
                      margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
                    >
                      <CartesianGrid stroke="#EEF2F7" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} allowDecimals={false} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: '#F1F5F9' }} />
                      <Bar dataKey="valor" name="Rutas" radius={[6, 6, 0, 0]} maxBarSize={48}>
                        {['#3B82F6', '#22C55E', '#EF4444', '#06B6D4', '#F59E0B'].map((c) => (
                          <Cell key={c} fill={c} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : null}
            </SectionCard>
            ) : null}

            {ver('incidentes') ? (
            <SectionCard
              icon={<FiAlertTriangle className="h-4 w-4" />}
              title="Incidentes"
              subtitle="Incidentes reportados en el periodo y vehículos más afectados."
              accent="red"
              aside={
                <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold tabular-nums text-red-700">
                  {formatInteger(report?.incidentes_total)} en total
                </span>
              }
            >
              <BreakdownBar
                empty="Sin incidentes en el periodo."
                segments={[
                  { label: 'Leves', value: report?.incidentes_leves ?? 0, color: '#F59E0B' },
                  { label: 'Graves', value: report?.incidentes_graves ?? 0, color: '#EF4444' },
                ]}
              />
              <div className="mt-4">
                <RankingList
                  accent="red"
                  empty="Aún no hay vehículos con incidentes registrados por eventos."
                  items={(report?.top_vehiculos_incidentes ?? []).map((v) => ({
                    id: v.vehicle_id,
                    value: v.leves + v.graves,
                    label: `${v.leves + v.graves}`,
                    detail: `${v.leves} leves · ${v.graves} graves`,
                  }))}
                />
              </div>
            </SectionCard>
            ) : null}
          </section>
          ) : null}

          {/* Alertas y notificaciones */}
          {ver('alertas') ? (
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <SectionCard
              icon={<FiBell className="h-4 w-4" />}
              title="Alertas por severidad"
              subtitle="Alertas generadas en el periodo."
              accent="violet"
            >
              <BreakdownBar segments={alertasPeriodo} empty="Sin alertas en el periodo." />
            </SectionCard>
            <SectionCard
              icon={<FiSend className="h-4 w-4" />}
              title="Envío de notificaciones"
              subtitle="Estado de entrega de las notificaciones."
              accent="violet"
              aside={
                tasaEntrega != null ? (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold tabular-nums text-emerald-700">
                    {tasaEntrega.toFixed(0)}% entregadas
                  </span>
                ) : null
              }
            >
              <BreakdownBar segments={enviosPeriodo} empty="Sin notificaciones enviadas en el periodo." />
            </SectionCard>
            <SectionCard
              icon={<FiNavigation className="h-4 w-4" />}
              title="Tiempo de atención"
              subtitle="Minutos promedio desde que se crea una alerta hasta que se atiende."
              accent="violet"
            >
              <div className="grid grid-cols-2 gap-2">
                <MiniStat label="General" value={atencion?.general == null ? '—' : formatNumber(atencion.general, 'min')} />
                <MiniStat
                  label="Críticas"
                  value={atencion?.CRITICAL == null ? '—' : formatNumber(atencion.CRITICAL, 'min')}
                  tone="text-red-600"
                />
                <MiniStat
                  label="Advertencia"
                  value={atencion?.WARNING == null ? '—' : formatNumber(atencion.WARNING, 'min')}
                  tone="text-amber-600"
                />
                <MiniStat
                  label="Informativas"
                  value={atencion?.INFO == null ? '—' : formatNumber(atencion.INFO, 'min')}
                  tone="text-blue-600"
                />
              </div>
            </SectionCard>
          </section>
          ) : null}

          {/* Cumplimiento documental */}
          {ver('documentos') ? (
          <SectionCard
            icon={<FiFileText className="h-4 w-4" />}
            title="Cumplimiento documental"
            subtitle="SOAT, revisión técnico-mecánica y licencias de conducción."
            accent="slate"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                { label: 'Vehículos', key: 'VEHICLE' as const },
                { label: 'Conductores', key: 'DRIVER' as const },
                { label: 'Total', key: 'total' as const },
              ].map((row) => (
                <div key={row.key} className="rounded-xl border border-slate-100 bg-slate-50/60 p-4">
                  <p className="text-xs font-semibold text-slate-700">{row.label}</p>
                  <div className="mt-2 flex items-end justify-between gap-4">
                    <div>
                      <p className="text-[11px] text-slate-500">Por vencer (30 días)</p>
                      <p className="text-xl font-semibold tabular-nums text-amber-600">
                        {formatInteger(report?.documentos_por_vencer_30d?.[row.key])}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-slate-500">Vencidos</p>
                      <p className="text-xl font-semibold tabular-nums text-red-600">
                        {formatInteger(report?.documentos_vencidos?.[row.key])}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
          ) : null}
        </>
      )}
    </div>
  );
}
