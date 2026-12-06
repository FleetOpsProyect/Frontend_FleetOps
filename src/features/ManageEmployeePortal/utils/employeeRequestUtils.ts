import { isValidDateRange } from '../../../shared/utils/validators';

export interface EmployeeRequestFormState {
  employee_id: string;
  vehicle_type: string;
  start_date: string;
  end_date: string;
}

export function validateEmployeeRequest(form: EmployeeRequestFormState): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!form.employee_id.trim()) {
    errors.employee_id = 'El identificador del empleado es obligatorio.';
  }
  if (!form.vehicle_type) {
    errors.vehicle_type = 'Selecciona un tipo de vehículo.';
  }
  if (!form.start_date) {
    errors.start_date = 'Indica la fecha de inicio.';
  }
  if (!form.end_date) {
    errors.end_date = 'Indica la fecha de finalización.';
  } else if (form.start_date && !isValidDateRange(form.start_date, form.end_date, false)) {
    errors.end_date = 'La fecha de fin debe ser posterior a la fecha de inicio.';
  }
  return errors;
}

export const EMPLOYEE_VEHICLE_TYPES = [
  { value: 'CAR', label: 'Automóvil (CAR)' },
  { value: 'PICKUP_TRUCK', label: 'Camioneta (PICKUP_TRUCK)' },
  { value: 'SPECIALIZED_VEHICLE', label: 'Vehículo especializado (SPECIALIZED_VEHICLE)' },
];
