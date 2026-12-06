import { isValidEmail } from '../../../shared/utils/validators';

export const MAINTENANCE_STATUS_OPTIONS = [
  { value: 'ALL', label: 'Todos los estados' },
  { value: 'PROGRAMADO_PENDIENTE', label: 'Programada' },
  { value: 'EN_PROCESO', label: 'En reparación' },
  { value: 'COMPLETADO', label: 'Completada' },
];

export const MAINTENANCE_TYPE_OPTIONS = [
  { value: 'ALL', label: 'Preventivo y correctivo' },
  { value: 'PREVENTIVO', label: 'Preventivo' },
  { value: 'CORRECTIVO', label: 'Correctivo' },
];

export const MAINTENANCE_LOG_TYPES = [
  { value: 'REVISION', label: 'Revisión técnica' },
  { value: 'AVANCE', label: 'Avance de reparación' },
  { value: 'NOVEDAD', label: 'Novedad en taller' },
];

export const RULE_SCOPE_OPTIONS = [
  { value: 'GLOBAL', label: 'Global (toda la flota)' },
  { value: 'CATEGORIA', label: 'Por categoría de vehículo' },
  { value: 'VEHICULO', label: 'Vehículo específico' },
];

export function validateNewOrder(form: {
  vehicle_id: string;
  maintenance_type: string;
  description: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!form.vehicle_id.trim()) errors.vehicle_id = 'Indica el identificador del vehículo.';
  if (!form.maintenance_type) errors.maintenance_type = 'Selecciona el tipo de mantenimiento.';
  if (form.description.trim().length < 5) {
    errors.description = 'Describe la intervención a realizar (mínimo 5 caracteres).';
  }
  return errors;
}

export function validateNewRule(form: {
  scope_type: string;
  vehicle_category: string;
  vehicle_id: string;
  mileage_interval_km: string;
  time_interval_days: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (form.scope_type === 'CATEGORIA' && !form.vehicle_category) {
    errors.vehicle_category = 'Selecciona una categoría.';
  }
  if (form.scope_type === 'VEHICULO' && !form.vehicle_id.trim()) {
    errors.vehicle_id = 'Indica el UUID del vehículo.';
  }
  const hasKm = form.mileage_interval_km !== '' && Number(form.mileage_interval_km) > 0;
  const hasDays = form.time_interval_days !== '' && Number(form.time_interval_days) > 0;
  if (!hasKm && !hasDays) {
    errors.mileage_interval_km = 'Define al menos un umbral positivo (kilómetros o días).';
  }
  return errors;
}

export function validateTechnician(form: { name: string; email: string }): Record<string, string> {
  const errors: Record<string, string> = {};
  if (form.name.trim().length < 2) errors.name = 'Ingresa el nombre del técnico.';
  if (!isValidEmail(form.email)) errors.email = 'Ingresa un correo electrónico válido.';
  return errors;
}
