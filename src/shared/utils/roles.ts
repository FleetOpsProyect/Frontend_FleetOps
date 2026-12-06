import type { UserRole } from '../types/domain';

export const ROLE_LABELS: Record<UserRole, string> = {
  FLEET_ADMIN: 'Administrador de flota',
  DRIVER: 'Conductor',
  MAINTENANCE_TECHNICIAN: 'Técnico de mantenimiento',
  MANAGEMENT: 'Gerencia de operaciones',
  EMPLOYEE: 'Empleado solicitante',
};

export const ROLE_HOME_ROUTES: Record<UserRole, string> = {
  FLEET_ADMIN: '/vehiculos',
  DRIVER: '/conductor/rutas',
  MAINTENANCE_TECHNICIAN: '/mantenimiento',
  MANAGEMENT: '/gerencia/reportes',
  EMPLOYEE: '/empleado/solicitudes',
};

export function resolveRoleFromGroups(groups: string[] | undefined): UserRole {
  const normalized = (groups ?? []).map((g) => g.toUpperCase());
  if (normalized.includes('FLEET_ADMIN') || normalized.includes('ADMIN')) return 'FLEET_ADMIN';
  if (normalized.includes('DRIVER') || normalized.includes('CONDUCTOR')) return 'DRIVER';
  if (normalized.includes('MAINTENANCE_TECHNICIAN') || normalized.includes('TECNICO')) {
    return 'MAINTENANCE_TECHNICIAN';
  }
  if (normalized.includes('MANAGEMENT') || normalized.includes('GERENCIA')) return 'MANAGEMENT';
  return 'EMPLOYEE';
}

export function getRoleLabel(role: UserRole): string {
  return ROLE_LABELS[role] ?? role;
}

export function getHomeRouteForRole(role: UserRole): string {
  return ROLE_HOME_ROUTES[role] ?? '/login';
}
