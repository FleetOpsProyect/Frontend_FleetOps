import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useToast } from '../../../shared/context/ToastContext';
import type { FuelRecord, Incident, RouteRecord } from '../../../shared/types/domain';
import { normalizeApiError } from '../../../shared/utils/errorHandler';
import { fetchMyRoutes } from '../../ManageDriverRoutes/services/driverRoutesService';
import {
  registerFuelRecord,
  registerRouteIncident,
} from '../services/fuelIncidentsService';
import {
  validateFuelForm,
  validateIncidentForm,
  type FuelFormState,
  type IncidentFormState,
} from '../utils/fuelIncidentsValidation';

export function useDriverFuelIncidents() {
  const toast = useToast();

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
  const [lastFuelResult, setLastFuelResult] = useState<FuelRecord | null>(null);

  const [incidentForm, setIncidentForm] = useState<IncidentFormState>({
    assignment_id: '',
    severity: 'minor',
    description: '',
  });
  const [incidentErrors, setIncidentErrors] = useState<Record<string, string>>({});
  const [submittingIncident, setSubmittingIncident] = useState(false);
  const [confirmSevereOpen, setConfirmSevereOpen] = useState(false);
  const [lastIncidentResult, setLastIncidentResult] = useState<Incident | null>(null);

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
  }, [loadActiveRoute]);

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
      setLastFuelResult(created);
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
    lastFuelResult,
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
