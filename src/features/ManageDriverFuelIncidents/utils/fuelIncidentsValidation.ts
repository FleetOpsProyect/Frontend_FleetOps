import type { IncidentSeverity } from '../../../shared/types/domain';
import { isValidUuid } from '../../../shared/utils/validators';

export interface FuelFormState {
  assignment_id: string;
  gallons_purchased: string;
  total_cost: string;
  odometer_km: string;
  full_tank: boolean;
}

export interface IncidentFormState {
  assignment_id: string;
  severity: IncidentSeverity;
  description: string;
}

export function validateFuelForm(form: FuelFormState): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!form.assignment_id.trim()) {
    errors.assignment_id = 'Indica el UUID de la asignación en curso.';
  } else if (!isValidUuid(form.assignment_id)) {
    errors.assignment_id = 'El identificador debe tener formato UUID válido.';
  }
  const gallons = Number(form.gallons_purchased);
  if (!form.gallons_purchased || Number.isNaN(gallons) || gallons <= 0) {
    errors.gallons_purchased = 'Ingresa una cantidad de galones mayor a 0.';
  }
  const cost = Number(form.total_cost);
  if (!form.total_cost || Number.isNaN(cost) || cost <= 0) {
    errors.total_cost = 'Ingresa el costo total en COP mayor a 0.';
  }
  const odo = Number(form.odometer_km);
  if (!form.odometer_km || Number.isNaN(odo) || odo <= 0) {
    errors.odometer_km = 'Ingresa el odómetro actual mayor a 0.';
  }
  return errors;
}

export function validateIncidentForm(form: IncidentFormState): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!form.assignment_id.trim()) {
    errors.assignment_id = 'Indica el UUID de la asignación en curso.';
  } else if (!isValidUuid(form.assignment_id)) {
    errors.assignment_id = 'El identificador debe tener formato UUID válido.';
  }
  const desc = form.description.trim();
  if (!desc) {
    errors.description = 'Describe el incidente ocurrido en ruta.';
  } else if (desc.length > 2000) {
    errors.description = 'La descripción no puede superar 2000 caracteres.';
  }
  return errors;
}
