import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../shared/context/AuthContext';
import { useToast } from '../../../shared/context/ToastContext';
import type { FuelRecord, Incident, RouteRecord } from '../../../shared/types/domain';
import { normalizeApiError } from '../../../shared/utils/errorHandler';
import { fetchMyRoutes } from '../../ManageDriverRoutes/services/driverRoutesService';
import {
  getFuelRecordById,
  registerFuelRecord,
  registerRouteIncident,
} from '../services/fuelIncidentsService';
import {
  validateFuelForm,
  validateIncidentForm,
  type FuelFormState,
  type IncidentFormState,
} from '../utils/fuelIncidentsValidation';

const FUEL_HISTORY_PREFIX = 'fleetops_driver_fuel_history_v1:';

function getHistoryStorageKey(driverKey: string): string {
  return `${FUEL_HISTORY_PREFIX}${driverKey}`;
}

function readStoredFuelHistory(storageKey: string): FuelRecord[] {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as FuelRecord[]) : [];
  } catch {
    return [];
  }
}

function writeStoredFuelHistory(storageKey: string, records: FuelRecord[]): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(records));
  } catch {
    // Silencioso si localStorage está restringido
  }
}

function mergeFuelRecords(incoming: FuelRecord[], existing: FuelRecord[]): FuelRecord[] {
  const byId = new Map<string, FuelRecord>();
  for (const item of existing) {
    if (item?.id) byId.set(item.id, item);
  }
  for (const item of incoming) {
    if (item?.id) byId.set(item.id, item);
  }
  return Array.from(byId.values()).sort((a, b) => {
    const ta = new Date(a.recorded_at || 0).getTime();
    const tb = new Date(b.recorded_at || 0).getTime();
    return tb - ta;
  });
}

export function useDriverFuelIncidents() {
  const { session } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const driverKey = session?.driverId || session?.username || 'default';
  const storageKey = getHistoryStorageKey(driverKey);

  const [activeRoute, setActiveRoute] = useState<RouteRecord | null>(null);
  const [loadingContext, setLoadingContext] = useState(true);

  const [fuelForm, setFuelForm] = useState<FuelFormState>({
    assignment_id: '',
    gallons_purchased: '',
    total_cost: '',
    odometer_km: '',
    full_tank: true,
  });
  const [fuelErrors, setFuelErrors] = useState<Record<string, string>>({});
  const [submittingFuel, setSubmittingFuel] = useState(false);

  const [fuelHistory, setFuelHistory] = useState<FuelRecord[]>(() =>
    readStoredFuelHistory(storageKey),
  );
  const [syncingHistory, setSyncingHistory] = useState(false);
  const [fuelLookupId, setFuelLookupId] = useState('');
  const [lookingUpFuel, setLookingUpFuel] = useState(false);
  const [selectedFuel, setSelectedFuel] = useState<FuelRecord | null>(null);

  const [incidentForm, setIncidentForm] = useState<IncidentFormState>({
    assignment_id: '',
    severity: 'minor',
    description: '',
  });
  const [incidentErrors, setIncidentErrors] = useState<Record<string, string>>({});
  const [submittingIncident, setSubmittingIncident] = useState(false);
  const [confirmSevereOpen, setConfirmSevereOpen] = useState(false);
  const [lastIncidentResult, setLastIncidentResult] = useState<Incident | null>(null);

  // Sincroniza los tanqueos guardados del conductor con GET /fuel_records/{id} (permitido para DRIVER)
  const syncFuelHistory = useCallback(async () => {
    const stored = readStoredFuelHistory(storageKey);
    setFuelHistory(stored);
    if (stored.length === 0) return;

    setSyncingHistory(true);
    try {
      const settled = await Promise.allSettled(
        stored.slice(0, 30).map((item) => getFuelRecordById(item.id)),
      );
      const refreshed: FuelRecord[] = [];
      for (const res of settled) {
        if (res.status === 'fulfilled' && res.value?.id) {
          refreshed.push(res.value);
        }
      }
      if (refreshed.length > 0) {
        const merged = mergeFuelRecords(refreshed, stored);
        setFuelHistory(merged);
        writeStoredFuelHistory(storageKey, merged);
      }
    } finally {
      setSyncingHistory(false);
    }
  }, [storageKey]);

  const loadActiveRoute = useCallback(async () => {
    setLoadingContext(true);
    try {
      const list = await fetchMyRoutes('EN_CURSO');
      const current = list.find((r) => r.estado === 'EN_CURSO') ?? null;
      setActiveRoute(current);
      if (current?.asignacion_id) {
        setFuelForm((prev) =>
          prev.assignment_id ? prev : { ...prev, assignment_id: current.asignacion_id },
        );
        setIncidentForm((prev) =>
          prev.assignment_id ? prev : { ...prev, assignment_id: current.asignacion_id },
        );
      }
    } catch {
      setActiveRoute(null);
    } finally {
      setLoadingContext(false);
    }
  }, []);

  useEffect(() => {
    loadActiveRoute();
    syncFuelHistory();
  }, [loadActiveRoute, syncFuelHistory]);

  const handleFuelSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const errors = validateFuelForm(fuelForm);
    setFuelErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmittingFuel(true);
    try {
      const created = await registerFuelRecord({
        assignment_id: fuelForm.assignment_id.trim(),
        gallons_purchased: Number(fuelForm.gallons_purchased),
        total_cost: Number(fuelForm.total_cost),
        odometer_km: Number(fuelForm.odometer_km),
        full_tank: fuelForm.full_tank,
      });

      setFuelHistory((prev) => {
        const next = mergeFuelRecords([created], prev);
        writeStoredFuelHistory(storageKey, next);
        return next;
      });

      setFuelForm((prev) => ({
        ...prev,
        gallons_purchased: '',
        total_cost: '',
        odometer_km: '',
      }));

      if (created.anomalous_consumption) {
        toast.warning(
          'Tanqueo registrado con consumo anómalo',
          `Rendimiento calculado: ${created.efficiency_km_per_gallon ?? '—'} km/gal. Se notificó a administración.`,
        );
      } else {
        toast.success(
          'Tanqueo registrado correctamente',
          created.efficiency_km_per_gallon != null
            ? `Rendimiento estimado: ${created.efficiency_km_per_gallon} km/gal.`
            : 'Consumo vinculado a la ruta en curso.',
        );
      }
    } catch (err) {
      const normalized = normalizeApiError(err);
      setFuelErrors((prev) => ({ ...prev, ...normalized.fields }));
      toast.error('No se pudo registrar el tanqueo', normalized.message);
    } finally {
      setSubmittingFuel(false);
    }
  };

  const handleLookupFuelById = async (event: FormEvent) => {
    event.preventDefault();
    const cleanId = fuelLookupId.trim();
    if (!cleanId) return;

    setLookingUpFuel(true);
    try {
      const record = await getFuelRecordById(cleanId);
      setFuelHistory((prev) => {
        const next = mergeFuelRecords([record], prev);
        writeStoredFuelHistory(storageKey, next);
        return next;
      });
      setSelectedFuel(record);
      setFuelLookupId('');
      toast.success('Recarga encontrada', 'Se agregó a tu historial persistente.');
    } catch (err) {
      toast.error('No se encontró la recarga', normalizeApiError(err).message);
    } finally {
      setLookingUpFuel(false);
    }
  };

  const executeIncidentSubmit = async () => {
    setSubmittingIncident(true);
    try {
      const created = await registerRouteIncident({
        assignment_id: incidentForm.assignment_id.trim(),
        severity: incidentForm.severity,
        description: incidentForm.description.trim(),
      });
      setLastIncidentResult(created);
      setIncidentForm((prev) => ({ ...prev, description: '' }));
      setConfirmSevereOpen(false);

      if (incidentForm.severity === 'severe') {
        toast.warning(
          'Incidente grave reportado',
          'Se activó el protocolo automático: interrupción de ruta, bloqueo del vehículo y orden correctiva.',
        );
        navigate('/conductor/rutas?tab=assignments', { replace: true });
      } else {
        toast.success('Incidente leve registrado', 'Se notificó al área administrativa.');
      }
    } catch (err) {
      const normalized = normalizeApiError(err);
      setIncidentErrors((prev) => ({ ...prev, ...normalized.fields }));
      toast.error('No se pudo reportar el incidente', normalized.message);
    } finally {
      setSubmittingIncident(false);
    }
  };

  const handleIncidentSubmit = (event: FormEvent) => {
    event.preventDefault();
    const errors = validateIncidentForm(incidentForm);
    setIncidentErrors(errors);
    if (Object.keys(errors).length > 0) return;

    if (incidentForm.severity === 'severe') {
      setConfirmSevereOpen(true);
    } else {
      executeIncidentSubmit();
    }
  };

  return {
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
  };
}
