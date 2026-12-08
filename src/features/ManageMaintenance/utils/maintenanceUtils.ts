import type { MaintenanceOrder } from '../../../shared/types/domain';
import { isValidEmail, isValidUuid } from '../../../shared/utils/validators';

export const MAINTENANCE_STATUS_OPTIONS = [
  { value: 'ALL', label: 'Todos los estados' },
  { value: 'PROGRAMADO_PENDIENTE', label: 'Programada' },
  { value: 'EN_PROCESO', label: 'En reparación' },
  { value: 'COMPLETADO', label: 'Completada' },
];

/** GET /maintenance/my_orders only filters open orders; COMPLETADO answers 400 there. */
export const TECHNICIAN_STATUS_OPTIONS = [
  { value: 'ALL', label: 'Todas mis órdenes' },
  { value: 'PROGRAMADO_PENDIENTE', label: 'Programada' },
  { value: 'EN_PROCESO', label: 'En reparación' },
];

/** Logs can be added while the order is still open. */
export const OPEN_ORDER_STATUSES = ['PROGRAMADO_PENDIENTE', 'EN_PROCESO'];

export const ORDER_STEPS = [
  { value: 'PROGRAMADO_PENDIENTE', label: 'Programada' },
  { value: 'EN_PROCESO', label: 'En reparación' },
  { value: 'COMPLETADO', label: 'Completada' },
];

export function isValidHttpUrl(value: string): boolean {
  return /^https?:\/\/\S+$/.test(value.trim());
}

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

/** Rule categories use the maintenance contract values, not the vehicle service types. */
export const RULE_CATEGORY_OPTIONS = [
  { value: 'AUTOMOVIL', label: 'Automóvil (CAR)' },
  { value: 'CAMIONETA', label: 'Camioneta (PICKUP_TRUCK)' },
  { value: 'CARGA_PESADA', label: 'Especializado (SPECIALIZED_VEHICLE)' },
];

export const RULE_LIMITS = {
  minKm: 1000,
  maxKm: 50000,
  minDays: 30,
  maxDays: 365,
  maxDescription: 500,
};

export const ORDER_LIMITS = { minDescription: 10, maxDescription: 300, maxWorkshop: 100 };
export const LOG_MIN_NOTES = 10;

const STATUS_TO_CONTRACT: Record<string, string> = {
  SCHEDULED_PENDING: 'PROGRAMADO_PENDIENTE',
  IN_PROGRESS: 'EN_PROCESO',
  COMPLETED: 'COMPLETADO',
  CANCELLED: 'CANCELADO',
};

const TYPE_TO_CONTRACT: Record<string, string> = {
  PREVENTIVE: 'PREVENTIVO',
  CORRECTIVE: 'CORRECTIVO',
};

/** The API answers with English enum names; the UI works with the Spanish contract values. */
export function normalizeOrder(order: MaintenanceOrder): MaintenanceOrder {
  if (!order) return order;
  const status = String(order.status ?? '').toUpperCase();
  const type = String(order.maintenance_type ?? '').toUpperCase();
  return {
    ...order,
    status: STATUS_TO_CONTRACT[status] ?? order.status,
    maintenance_type: TYPE_TO_CONTRACT[type] ?? order.maintenance_type,
  };
}

export function ruleCategoryLabel(value?: string | null): string {
  return RULE_CATEGORY_OPTIONS.find((o) => o.value === value)?.label ?? value ?? '';
}

export function validateNewOrder(form: {
  vehicle_id: string;
  maintenance_type: string;
  description: string;
  assigned_workshop: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!isValidUuid(form.vehicle_id.trim())) errors.vehicle_id = 'Selecciona o indica el UUID del vehículo.';
  if (!form.maintenance_type) errors.maintenance_type = 'Selecciona el tipo de mantenimiento.';
  const description = form.description.trim();
  if (description.length < ORDER_LIMITS.minDescription || description.length > ORDER_LIMITS.maxDescription) {
    errors.description = `Describe la intervención (entre ${ORDER_LIMITS.minDescription} y ${ORDER_LIMITS.maxDescription} caracteres).`;
  }
  const workshop = form.assigned_workshop.trim();
  if (!workshop) errors.assigned_workshop = 'Indica el taller asignado.';
  else if (workshop.length > ORDER_LIMITS.maxWorkshop) {
    errors.assigned_workshop = `Máximo ${ORDER_LIMITS.maxWorkshop} caracteres.`;
  }
  return errors;
}

export function validateRuleThresholds(form: {
  mileage_interval_km: string;
  time_interval_days: string;
  routine_description: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const km = Number(form.mileage_interval_km);
  const days = Number(form.time_interval_days);
  if (!Number.isInteger(km) || km < RULE_LIMITS.minKm || km > RULE_LIMITS.maxKm) {
    errors.mileage_interval_km = `Entre ${RULE_LIMITS.minKm} y ${RULE_LIMITS.maxKm} km.`;
  }
  if (!Number.isInteger(days) || days < RULE_LIMITS.minDays || days > RULE_LIMITS.maxDays) {
    errors.time_interval_days = `Entre ${RULE_LIMITS.minDays} y ${RULE_LIMITS.maxDays} días.`;
  }
  if (form.routine_description.trim().length > RULE_LIMITS.maxDescription) {
    errors.routine_description = `Máximo ${RULE_LIMITS.maxDescription} caracteres.`;
  }
  return errors;
}

export function validateNewRule(form: {
  scope_type: string;
  vehicle_category: string;
  vehicle_id: string;
  mileage_interval_km: string;
  time_interval_days: string;
  routine_description: string;
}): Record<string, string> {
  const errors = validateRuleThresholds(form);
  if (form.scope_type === 'CATEGORIA' && !form.vehicle_category) {
    errors.vehicle_category = 'Selecciona una categoría.';
  }
  if (form.scope_type === 'VEHICULO' && !isValidUuid(form.vehicle_id.trim())) {
    errors.vehicle_id = 'Selecciona o indica el UUID del vehículo.';
  }
  return errors;
}

export function validateTechnician(form: { name: string; email: string }): Record<string, string> {
  const errors: Record<string, string> = {};
  if (form.name.trim().length < 2) errors.name = 'Ingresa el nombre del técnico.';
  if (!isValidEmail(form.email)) errors.email = 'Ingresa un correo electrónico válido.';
  return errors;
}
