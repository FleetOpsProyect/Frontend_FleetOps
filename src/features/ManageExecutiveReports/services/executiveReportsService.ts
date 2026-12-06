import { apiClient } from '../../../shared/services/apiClient';
import type { ExecutiveReport, ReportRange } from '../../../shared/types/domain';

export async function fetchExecutiveReport(params: {
  rango: ReportRange;
  fecha_desde?: string;
  fecha_hasta?: string;
}): Promise<ExecutiveReport> {
  const query: Record<string, string> = {};
  if (params.rango !== 'ALL') {
    query.rango = params.rango;
    if (params.rango === 'PERSONALIZADO') {
      if (params.fecha_desde) query.fecha_desde = params.fecha_desde;
      if (params.fecha_hasta) query.fecha_hasta = params.fecha_hasta;
    }
  }
  const { data } = await apiClient.get<ExecutiveReport>('/reportes/disponibilidad', {
    params: query,
  });
  return data;
}

export async function fetchLiveFleetSummaryFallback(): Promise<{
  total: number;
  summary: Record<string, number>;
} | null> {
  try {
    const { data } = await apiClient.get<Record<string, unknown>>('/vehicles', {
      params: { page: 0, size: 1 },
    });
    const summary = (data?.summary as Record<string, number> | undefined) ?? {};
    const total = typeof data?.total === 'number' ? data.total : 0;
    return { total, summary };
  } catch {
    return null;
  }
}
