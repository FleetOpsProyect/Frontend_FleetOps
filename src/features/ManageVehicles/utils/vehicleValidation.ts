import { isValidPlate, normalizePlate } from '../../../shared/utils/validators';

export interface VehicleCreateForm {
  plate: string;
  vehicle_type: string;
  brand: string;
  model: string;
  year: string;
  color: string;
  notes: string;
  odometer_km: string;
}

export interface VehicleEditForm {
  brand: string;
  model: string;
  year: string;
  color: string;
  notes: string;
}

export const VEHICLE_TYPE_OPTIONS = [
  { value: 'CAR', label: 'Automóvil (CAR)' },
  { value: 'PICKUP_TRUCK', label: 'Camioneta (PICKUP_TRUCK)' },
  { value: 'SPECIALIZED_VEHICLE', label: 'Especializado (SPECIALIZED_VEHICLE)' },
];

export const VEHICLE_STATUS_FILTER_OPTIONS = [
  { value: 'ALL', label: 'Todos los estados' },
  { value: 'ACTIVE', label: 'Activo' },
  { value: 'ON_ROUTE', label: 'En ruta' },
  { value: 'IN_MAINTENANCE', label: 'En mantenimiento' },
  { value: 'BLOCKED', label: 'Bloqueado' },
  { value: 'INACTIVE_EXPIRED_DOCUMENTS', label: 'Inactivo por documentos' },
];

export const VEHICLE_TYPE_FILTER_OPTIONS = [
  { value: 'ALL', label: 'Todos los tipos' },
  ...VEHICLE_TYPE_OPTIONS,
];

const MAX_YEAR = new Date().getFullYear() + 1;

export function validateCreateVehicle(form: VehicleCreateForm): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!isValidPlate(form.plate)) {
    errors.plate = 'La placa debe tener exactamente 6 caracteres alfanuméricos (ej. ABC123).';
  }
  if (!form.vehicle_type) {
    errors.vehicle_type = 'Selecciona el tipo de vehículo.';
  }
  if (form.brand.trim().length < 2 || form.brand.trim().length > 50) {
    errors.brand = 'La marca debe tener entre 2 y 50 caracteres.';
  }
  if (form.model.trim().length < 1 || form.model.trim().length > 50) {
    errors.model = 'El modelo es obligatorio (máximo 50 caracteres).';
  }
  const year = Number(form.year);
  if (!form.year || Number.isNaN(year) || year < 1980 || year > MAX_YEAR) {
    errors.year = `El año debe estar entre 1980 y ${MAX_YEAR}.`;
  }
  const odo = Number(form.odometer_km);
  if (form.odometer_km === '' || Number.isNaN(odo) || odo < 0 || odo > 2_000_000) {
    errors.odometer_km = 'El odómetro debe estar entre 0 y 2.000.000 km.';
  }
  if (form.color.length > 30) {
    errors.color = 'El color no puede superar 30 caracteres.';
  }
  if (form.notes.length > 500) {
    errors.notes = 'Las observaciones no pueden superar 500 caracteres.';
  }
  return errors;
}

export function validateEditVehicle(form: VehicleEditForm): Record<string, string> {
  const errors: Record<string, string> = {};
  if (form.brand.trim().length < 2 || form.brand.trim().length > 50) {
    errors.brand = 'La marca debe tener entre 2 y 50 caracteres.';
  }
  if (form.model.trim().length < 1 || form.model.trim().length > 50) {
    errors.model = 'El modelo es obligatorio (máximo 50 caracteres).';
  }
  const year = Number(form.year);
  if (!form.year || Number.isNaN(year) || year < 1980 || year > MAX_YEAR) {
    errors.year = `El año debe estar entre 1980 y ${MAX_YEAR}.`;
  }
  if (form.color.length > 30) {
    errors.color = 'Máximo 30 caracteres.';
  }
  if (form.notes.length > 500) {
    errors.notes = 'Máximo 500 caracteres.';
  }
  return errors;
}

export function formatPlateForSubmit(plate: string): string {
  return normalizePlate(plate);
}
