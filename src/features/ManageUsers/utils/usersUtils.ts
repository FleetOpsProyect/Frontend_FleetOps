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
  password?: string | null;
  entity_id?: string | null;
  persisted_in_db: boolean;
  enabled?: boolean;
  status?: string;
  created_at: string;
}

const PASSWORD_CACHE_KEY = 'fleetops_cognito_passwords_v1';

export function readPasswordLocalCache(): Record<string, string> {
  try {
    const raw = localStorage.getItem(PASSWORD_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function savePasswordToLocalCache(username: string, password: string): void {
  if (!username || !password) return;
  try {
    const current = readPasswordLocalCache();
    current[username] = password;
    localStorage.setItem(PASSWORD_CACHE_KEY, JSON.stringify(current));
  } catch {
    // Silencioso si localStorage está restringido
  }
}

export const USER_ROLE_OPTIONS: Array<{ value: UserRole; label: string }> = [
  { value: 'EMPLOYEE', label: 'Empleado solicitante' },
  { value: 'MANAGEMENT', label: 'Gerencia de operaciones' },
  { value: 'FLEET_ADMIN', label: 'Administrador de flota' },
  { value: 'MAINTENANCE_TECHNICIAN', label: 'Técnico de mantenimiento' },
  { value: 'DRIVER', label: 'Conductor' },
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
  if (form.role === 'DRIVER' && !isValidDriverDocNumber(form.document_number)) {
    errors.document_number = 'El documento debe tener entre 6 y 10 dígitos numéricos.';
  }
  if (form.username.trim() && form.username.trim().length < 3) {
    errors.username = 'El usuario debe tener al menos 3 caracteres.';
  }
  return errors;
}
