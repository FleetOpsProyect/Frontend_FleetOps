import type { UserRole } from '../../../shared/types/domain';
import { isValidDriverDocNumber, isValidEmail } from '../../../shared/utils/validators';

export interface ManagedUserRecord {
  id: string;
  full_name: string;
  email: string;
  phone?: string;
  document_number?: string;
  role: UserRole;
  username: string;
  password: string;
  entity_id?: string | null;
  persisted_in_db: boolean;
  created_at: string;
}

export const USER_ROLE_OPTIONS: Array<{ value: UserRole; label: string; description: string }> = [
  {
    value: 'EMPLOYEE',
    label: 'Empleado solicitante',
    description: 'Solo cuenta en Cognito (solicita vehículos)',
  },
  {
    value: 'MANAGEMENT',
    label: 'Gerencia de operaciones',
    description: 'Solo cuenta en Cognito (reportes y alertas)',
  },
  {
    value: 'FLEET_ADMIN',
    label: 'Administrador de flota',
    description: 'Solo cuenta en Cognito (acceso completo)',
  },
  {
    value: 'MAINTENANCE_TECHNICIAN',
    label: 'Técnico de mantenimiento',
    description: 'Se registra en BD de Mantenimiento + Cognito',
  },
  {
    value: 'DRIVER',
    label: 'Conductor',
    description: 'Se registra en BD de Conductores + Cognito (custom:driver_id)',
  },
];

export const USER_ROLE_FILTER_OPTIONS = [
  { value: 'ALL', label: 'Todos los roles' },
  { value: 'EMPLOYEE', label: 'Empleado' },
  { value: 'MANAGEMENT', label: 'Gerencia' },
  { value: 'FLEET_ADMIN', label: 'Administrador de flota' },
  { value: 'MAINTENANCE_TECHNICIAN', label: 'Técnico de mantenimiento' },
  { value: 'DRIVER', label: 'Conductor' },
];

export function validateCreateUserForm(form: {
  role: UserRole;
  full_name: string;
  email: string;
  username: string;
  phone: string;
  document_number: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (form.full_name.trim().length < 2) {
    errors.full_name = 'Ingresa el nombre completo.';
  }
  if (!isValidEmail(form.email)) {
    errors.email = 'Ingresa un correo electrónico válido.';
  }
  if (form.username.trim() && form.username.trim().length < 3) {
    errors.username = 'El usuario debe tener al menos 3 caracteres.';
  }
  if (form.role === 'DRIVER' && !isValidDriverDocNumber(form.document_number)) {
    errors.document_number = 'La cédula del conductor debe tener entre 6 y 10 dígitos.';
  }
  return errors;
}
