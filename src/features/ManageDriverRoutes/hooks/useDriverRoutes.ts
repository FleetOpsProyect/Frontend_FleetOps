import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useAuth } from '../../../shared/context/AuthContext';
import { useToast } from '../../../shared/context/ToastContext';
import type {
  Assignment,
  Driver,
  NormalizedApiError,
  RouteRecord,
  Vehicle,
} from '../../../shared/types/domain';
import { normalizeApiError } from '../../../shared/utils/errorHandler';
import {
  fetchDriverAssignments,
  fetchMyRoutes,
  fetchOwnDriverProfile,
  fetchRouteByAssignment,
  fetchRouteById,
  fetchVehicleById,
  finishRouteOrder,
  startRouteOrder,
} from '../services/driverRoutesService';
import { validateCloseRouteCoords } from '../utils/driverRoutesUtils';

export type DriverRoutesTab = 'active' | 'assignments' | 'history' | 'profile';

export function useDriverRoutes() {
  const { session } = useAuth();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState<DriverRoutesTab>('active');
  const [routes, setRoutes] = useState<RouteRecord[]>([]);
  const [activeRoute, setActiveRoute] = useState<RouteRecord | null>(null);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [profile, setProfile] = useState<Driver | null>(null);
  const [vehiclesById, setVehiclesById] = useState<Record<string, Vehicle>>({});

  const [loading, setLoading] = useState(true);
  const [routesError, setRoutesError] = useState<NormalizedApiError | null>(null);
  const [assignmentsError, setAssignmentsError] = useState<NormalizedApiError | null>(null);
  const [profileError, setProfileError] = useState<NormalizedApiError | null>(null);

  const [destLat, setDestLat] = useState('');
  const [destLon, setDestLon] = useState('');
  const [closeErrors, setCloseErrors] = useState<Record<string, string>>({});
  const [closingRoute, setClosingRoute] = useState(false);

  const [manualAssignmentId, setManualAssignmentId] = useState('');
  const [startingId, setStartingId] = useState<string | null>(null);

  const [historyStatusFilter, setHistoryStatusFilter] = useState('ALL');
  const [lookupQuery, setLookupQuery] = useState('');
  const [selectedRoute, setSelectedRoute] = useState<RouteRecord | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const refreshAll = useCallback(async () => {
    setLoading(true);
    setRoutesError(null);
    setAssignmentsError(null);
    setProfileError(null);

    const [routesRes, assignRes, profileRes] = await Promise.allSettled([
      fetchMyRoutes(),
      fetchDriverAssignments(session?.driverId),
      session?.driverId ? fetchOwnDriverProfile(session.driverId) : Promise.resolve(null),
    ]);

    if (routesRes.status === 'fulfilled') {
      const list = routesRes.value;
      setRoutes(list);
      const running = list.find((r) => r.estado === 'EN_CURSO');
      if (running) {
        try {
          const full = await fetchRouteById(running.id);
          setActiveRoute(full);
        } catch {
          setActiveRoute(running);
        }
      } else {
        setActiveRoute(null);
      }
    } else {
      setRoutes([]);
      setActiveRoute(null);
      setRoutesError(normalizeApiError(routesRes.reason));
    }

    if (assignRes.status === 'fulfilled') {
      setAssignments(assignRes.value);
    } else {
      setAssignments([]);
      setAssignmentsError(normalizeApiError(assignRes.reason));
    }

    if (profileRes.status === 'fulfilled') {
      setProfile(profileRes.value);
    } else {
      setProfile(null);
      setProfileError(normalizeApiError(profileRes.reason));
    }

    setLoading(false);

    // Resuelve placa y marca por vehículo de forma silenciosa (si el rol tiene permiso en GET /vehicles/{id})
    const ids = new Set<string>();
    if (routesRes.status === 'fulfilled') {
      routesRes.value.forEach((r) => {
        if (r.vehiculo_id) ids.add(r.vehiculo_id);
      });
    }
    if (assignRes.status === 'fulfilled') {
      assignRes.value.forEach((a) => {
        if (a.vehicle_id) ids.add(a.vehicle_id);
      });
    }
    if (ids.size > 0) {
      const settled = await Promise.allSettled(
        Array.from(ids).map(async (id) => ({ id, vehicle: await fetchVehicleById(id) })),
      );
      const map: Record<string, Vehicle> = {};
      settled.forEach((entry) => {
        if (entry.status === 'fulfilled') {
          map[entry.value.id] = entry.value.vehicle;
        }
      });
      if (Object.keys(map).length > 0) {
        setVehiclesById((prev) => ({ ...prev, ...map }));
      }
    }
  }, [session?.driverId]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const handleStartRoute = async (asignacionId: string) => {
    const cleanId = asignacionId.trim();
    if (!cleanId) return;
    setStartingId(cleanId);
    try {
      const started = await startRouteOrder(cleanId);
      setActiveRoute(started);
      setManualAssignmentId('');
      setActiveTab('active');
      toast.success('Ruta iniciada', `Se fijó el origen en Centro de Operaciones Cali para ${cleanId}.`);
      await refreshAll();
    } catch (err) {
      const normalized = normalizeApiError(err);
      toast.error('No se pudo iniciar la ruta', normalized.message);
    } finally {
      setStartingId(null);
    }
  };

  const handleCloseRoute = async (event: FormEvent) => {
    event.preventDefault();
    if (!activeRoute) return;

    const errors = validateCloseRouteCoords(destLat, destLon);
    setCloseErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const payload: { asignacion_id: string; destino_latitud?: number; destino_longitud?: number } = {
      asignacion_id: activeRoute.asignacion_id,
    };
    if (destLat.trim() !== '' && destLon.trim() !== '') {
      payload.destino_latitud = Number(destLat);
      payload.destino_longitud = Number(destLon);
    }

    setClosingRoute(true);
    try {
      const finished = await finishRouteOrder(payload);
      setDestLat('');
      setDestLon('');
      setSelectedRoute(finished);
      setActiveTab('history');
      toast.success(
        'Recorrido finalizado',
        `Distancia calculada (Haversine): ${finished.distancia_recorrida_km ?? 0} km.`,
      );
      await refreshAll();
    } catch (err) {
      const normalized = normalizeApiError(err);
      toast.error('No se pudo finalizar la ruta', normalized.message);
    } finally {
      setClosingRoute(false);
    }
  };

  const handleInspectRoute = async (routeId: string) => {
    setLoadingDetail(true);
    try {
      const detail = await fetchRouteById(routeId);
      setSelectedRoute(detail);
    } catch (err) {
      toast.error('No se pudo consultar la ruta', normalizeApiError(err).message);
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleLookupByAssignment = async () => {
    const q = lookupQuery.trim();
    if (!q) return;
    setLoadingDetail(true);
    try {
      const detail = await fetchRouteByAssignment(q);
      setSelectedRoute(detail);
    } catch (err) {
      toast.error('Sin coincidencias para esa asignación', normalizeApiError(err).message);
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleLookupByRouteId = async () => {
    const q = lookupQuery.trim();
    if (!q) return;
    await handleInspectRoute(q);
  };

  const closedRoutes = useMemo(() => {
    return routes.filter((r) => {
      if (historyStatusFilter === 'ALL') return true;
      return r.estado.toUpperCase() === historyStatusFilter;
    });
  }, [routes, historyStatusFilter]);

  const pendingAssignments = useMemo(
    () => assignments.filter((a) => a.status.toUpperCase() === 'PENDIENTE'),
    [assignments],
  );

  return {
    session,
    activeTab,
    setActiveTab,
    routes,
    closedRoutes,
    activeRoute,
    assignments,
    pendingAssignments,
    profile,
    vehiclesById,
    loading,
    routesError,
    assignmentsError,
    profileError,
    destLat,
    setDestLat,
    destLon,
    setDestLon,
    closeErrors,
    closingRoute,
    manualAssignmentId,
    setManualAssignmentId,
    startingId,
    historyStatusFilter,
    setHistoryStatusFilter,
    lookupQuery,
    setLookupQuery,
    selectedRoute,
    setSelectedRoute,
    loadingDetail,
    refreshAll,
    handleStartRoute,
    handleCloseRoute,
    handleInspectRoute,
    handleLookupByAssignment,
    handleLookupByRouteId,
  };
}
