import { useCallback, useEffect, useMemo, useState } from 'react';
import { useToast } from '../../../shared/context/ToastContext';
import type {
  ExecutiveReport,
  NormalizedApiError,
  ReportRange,
} from '../../../shared/types/domain';
import { normalizeApiError } from '../../../shared/utils/errorHandler';
import { getTodayDateInput } from '../../../shared/utils/formatters';
import { isValidDateRange } from '../../../shared/utils/validators';
import {
  fetchExecutiveReport,
  fetchLiveFleetSummaryFallback,
} from '../services/executiveReportsService';
import {
  buildFleetDistributionChart,
  buildMaintenanceComparisonChart,
} from '../utils/executiveReportsUtils';

export function useExecutiveReports() {
  const toast = useToast();

  const [rango, setRango] = useState<ReportRange>('ALL');
  const [fechaDesde, setFechaDesde] = useState(getTodayDateInput(-30));
  const [fechaHasta, setFechaHasta] = useState(getTodayDateInput(0));

  const [report, setReport] = useState<ExecutiveReport | null>(null);
  const [fleetFallback, setFleetFallback] = useState<{
    total: number;
    summary: Record<string, number>;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<NormalizedApiError | null>(null);

  const loadReport = useCallback(async () => {
    if (rango === 'PERSONALIZADO' && !isValidDateRange(fechaDesde, fechaHasta, true)) {
      toast.warning(
        'Rango de fechas inválido',
        'La fecha inicial debe ser anterior o igual a la fecha final.',
      );
      return;
    }

    setLoading(true);
    setError(null);
    const [reportRes, fallbackRes] = await Promise.allSettled([
      fetchExecutiveReport({
        rango,
        fecha_desde: rango === 'PERSONALIZADO' ? fechaDesde : undefined,
        fecha_hasta: rango === 'PERSONALIZADO' ? fechaHasta : undefined,
      }),
      fetchLiveFleetSummaryFallback(),
    ]);

    if (reportRes.status === 'fulfilled') {
      setReport(reportRes.value);
    } else {
      setReport(null);
      setError(normalizeApiError(reportRes.reason));
    }

    if (fallbackRes.status === 'fulfilled') {
      setFleetFallback(fallbackRes.value);
    }
    setLoading(false);
  }, [rango, fechaDesde, fechaHasta, toast]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const fleetDistribution = useMemo(
    () => buildFleetDistributionChart(report, fleetFallback?.summary),
    [report, fleetFallback],
  );

  const maintenanceComparison = useMemo(() => buildMaintenanceComparisonChart(report), [report]);

  const resolvedTotalFleet = report?.total_flota ?? fleetFallback?.total ?? null;
  const resolvedAvailable =
    report?.vehiculos_disponibles ?? fleetFallback?.summary?.ACTIVE ?? null;

  const availabilityPct = useMemo(() => {
    if (report?.porcentaje_disponibilidad_flota) return report.porcentaje_disponibilidad_flota;
    if (resolvedTotalFleet && resolvedTotalFleet > 0 && resolvedAvailable != null) {
      return `${((resolvedAvailable / resolvedTotalFleet) * 100).toFixed(1)}%`;
    }
    return '—';
  }, [report?.porcentaje_disponibilidad_flota, resolvedTotalFleet, resolvedAvailable]);

  return {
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
  };
}
