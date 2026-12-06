import { isValidDateRange } from '../../../shared/utils/validators';

export const ASSIGNMENT_STATUS_OPTIONS = [
  { value: 'ALL', label: 'Todos los estados' },
  { value: 'PENDIENTE', label: 'Pendiente' },
  { value: 'EN_CURSO', label: 'En curso' },
  { value: 'FINALIZADA', label: 'Finalizada' },
  { value: 'INTERRUMPIDA_POR_INCIDENTE', label: 'Interrumpida por incidente' },
  { value: 'CANCELADA', label: 'Cancelada' },
];

export const ASSIGNMENT_VEHICLE_TYPE_OPTIONS = [
  { value: 'CAR', label: 'Automóvil (CAR)' },
  { value: 'PICKUP_TRUCK', label: 'Camioneta (PICKUP_TRUCK)' },
  { value: 'SPECIALIZED_VEHICLE', label: 'Especializado (SPECIALIZED_VEHICLE)' },
];

export function validateAdminAssignment(form: {
  employee_id: string;
  vehicle_type: string;
  start_date: string;
  end_date: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!form.employee_id.trim()) errors.employee_id = 'Ingresa el identificador del empleado.';
  if (!form.vehicle_type) errors.vehicle_type = 'Selecciona un tipo de vehículo.';
  if (!form.start_date) errors.start_date = 'Indica la fecha de inicio.';
  if (!form.end_date) {
    errors.end_date = 'Indica la fecha de fin.';
  } else if (form.start_date && !isValidDateRange(form.start_date, form.end_date, false)) {
    errors.end_date = 'La fecha de fin debe ser posterior a la fecha de inicio.';
  }
  return errors;
}
