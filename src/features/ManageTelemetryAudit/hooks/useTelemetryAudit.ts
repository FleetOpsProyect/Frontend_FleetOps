import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  FuelRecord,
  FuelSummary,
  NormalizedApiError,
  RouteRecord,
} from '../../../shared/types/domain';
import { normalizeApiError } from '../../../shared/utils/errorHandler';
import {
  getAuditRouteDetail,
  listAuditRoutes,
  listFuelRecords,
} from '../services/telemetryAuditService';
import { buildEfficiencyChartData, sumRoutesDistance } from '../utils/telemetryAuditUtils';

export function useTelemetryAudit() {
  const [routes, setRoutes] = useState<RouteRecord[]>([]);
  const [routesPage, setRoutesPage] = useState(0);
  const [routesTotal, setRoutesTotal] = useState(0);
  const [routeStatus, setRouteStatus] = useState('ALL');
  const [vehicleFilter, setVehicleFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [loadingRoutes, setLoadingRoutes] = useState(true);
  const [routesError, setRoutesError] = useState<NormalizedApiError | null>(null);

  const [selectedRoute, setSelectedRoute] = useState<RouteRecord | null>(null);
  const [loadingRouteDetail, setLoadingRouteDetail] = useState(false);

  const [fuelRecords, setFuelRecords] = useState<FuelRecord[]>([]);
  const [fuelSummary, setFuelSummary] = useState<FuelSummary | null>(null);
  const [fuelAnomalyFilter, setFuelAnomalyFilter] = useState('ALL');
  const [loadingFuel, setLoadingFuel] = useState(true);
  const [fuelError, setFuelError] = useState<NormalizedApiError | null>(null);

  const loadRoutes = useCallback(async () => {
    setLoadingRoutes(true);
    setRoutesError(null);
    try {
      const res = await listAuditRoutes({
        estado: routeStatus,
        vehiculo_id: vehicleFilter,
        fecha_desde: dateFrom || undefined,
        fecha_hasta: dateTo || undefined,
        page: routesPage,
        size: 12,
      });
      setRoutes(res.items);
      setRoutesTotal(res.total);
      if (res.items.length > 0) {
        const first = res.items[0];
        setSelectedRoute((prev) => prev ?? first);
      }
    } catch (err) {
      setRoutesError(normalizeApiError(err));
    } finally {
      setLoadingRoutes(false);
    }
  }, [routeStatus, vehicleFilter, dateFrom, dateTo, routesPage]);

  const loadFuel = useCallback(async () => {
    setLoadingFuel(true);
    setFuelError(null);
    try {
      const res = await listFuelRecords({
        anomalous: fuelAnomalyFilter,
        vehicle_id: vehicleFilter,
        page: 0,
        size: 12,
      });
      setFuelRecords(res.items);
      setFuelSummary(res.fuelSummary);
    } catch (err) {
      setFuelError(normalizeApiError(err));
    } finally {
      setLoadingFuel(false);
    }
  }, [fuelAnomalyFilter, vehicleFilter]);

  useEffect(() => {
    loadRoutes();
  }, [loadRoutes]);

  useEffect(() => {
    loadFuel();
  }, [loadFuel]);

  const selectRoute = async (route: RouteRecord) => {
    setSelectedRoute(route);
    setLoadingRouteDetail(true);
    try {
      const full = await getAuditRouteDetail(route.id);
      setSelectedRoute(full);
    } catch {
      // Mantiene datos existentes
    } finally {
      setLoadingRouteDetail(false);
    }
  };

  const pageDistanceKm = useMemo(() => sumRoutesDistance(routes), [routes]);
  const efficiencyChartData = useMemo(() => buildEfficiencyChartData(fuelRecords), [fuelRecords]);

  return {
    routes,
    routesPage,
    setRoutesPage,
    routesTotal,
    routeStatus,
    setRouteStatus: (v: string) => {
      setRouteStatus(v);
      setRoutesPage(0);
    },
    vehicleFilter,
    setVehicleFilter: (v: string) => {
      setVehicleFilter(v);
      setRoutesPage(0);
    },
    dateFrom,
    setDateFrom: (v: string) => {
      setDateFrom(v);
      setRoutesPage(0);
    },
    dateTo,
    setDateTo: (v: string) => {
      setDateTo(v);
      setRoutesPage(0);
    },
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
  };
}
