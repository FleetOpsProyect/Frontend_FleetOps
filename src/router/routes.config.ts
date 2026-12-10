import type { IconType } from 'react-icons';
import {
  FiActivity,
  FiAlertTriangle,
  FiBarChart2,
  FiBell,
  FiClipboard,
  FiDroplet,
  FiFileText,
  FiNavigation,
  FiShield,
  FiTool,
  FiTruck,
  FiUserCheck,
  FiUsers,
} from 'react-icons/fi';
import type { UserRole } from '../shared/types/domain';

export interface NavRouteItem {
  path: string;
  label: string;
  section: string;
  icon: IconType;
  allowedRoles: UserRole[];
}

export const APP_NAVIGATION: NavRouteItem[] = [
  {
    path: '/empleado/solicitudes',
    label: 'Solicitudes de vehículo',
    section: 'Portal empleado',
    icon: FiClipboard,
    allowedRoles: ['EMPLOYEE', 'FLEET_ADMIN'],
  },
  {
    path: '/conductor/rutas',
    label: 'Mis rutas y asignaciones',
    section: 'Operación en ruta',
    icon: FiNavigation,
    allowedRoles: ['DRIVER'],
  },
  {
    path: '/conductor/combustible-incidentes',
    label: 'Combustible e incidentes',
    section: 'Operación en ruta',
    icon: FiDroplet,
    allowedRoles: ['DRIVER'],
  },
  {
    path: '/vehiculos',
    label: 'Inventario de vehículos',
    section: 'Administración de flota',
    icon: FiTruck,
    allowedRoles: ['FLEET_ADMIN'],
  },
  {
    path: '/conductores',
    label: 'Conductores',
    section: 'Administración de flota',
    icon: FiUsers,
    allowedRoles: ['FLEET_ADMIN'],
  },
  {
    path: '/documentacion',
    label: 'Documentación legal',
    section: 'Administración de flota',
    icon: FiShield,
    allowedRoles: ['FLEET_ADMIN'],
  },
  {
    path: '/asignaciones',
    label: 'Gestión de asignaciones',
    section: 'Administración de flota',
    icon: FiFileText,
    allowedRoles: ['FLEET_ADMIN'],
  },
  {
    path: '/mantenimiento',
    label: 'Mantenimiento',
    section: 'Taller e incidentes',
    icon: FiTool,
    allowedRoles: ['MAINTENANCE_TECHNICIAN', 'FLEET_ADMIN'],
  },
  {
    path: '/incidentes',
    label: 'Incidentes en ruta',
    section: 'Taller e incidentes',
    icon: FiAlertTriangle,
    allowedRoles: ['FLEET_ADMIN', 'MAINTENANCE_TECHNICIAN', 'MANAGEMENT'],
  },
  {
    path: '/notificaciones',
    label: 'Bandeja de alertas',
    section: 'Taller e incidentes',
    icon: FiBell,
    allowedRoles: ['FLEET_ADMIN', 'MANAGEMENT'],
  },
  {
    path: '/telemetria-combustible',
    label: 'Telemetría y combustible',
    section: 'Analítica y gerencia',
    icon: FiActivity,
    allowedRoles: ['FLEET_ADMIN', 'MANAGEMENT'],
  },
  {
    path: '/gerencia/reportes',
    label: 'Reportes ejecutivos',
    section: 'Analítica y gerencia',
    icon: FiBarChart2,
    allowedRoles: ['MANAGEMENT', 'FLEET_ADMIN'],
  },
  {
    path: '/usuarios',
    label: 'Usuarios y accesos',
    section: 'Configuración',
    icon: FiUserCheck,
    allowedRoles: ['FLEET_ADMIN'],
  },
];

export function getNavigationForRole(role: UserRole): NavRouteItem[] {
  return APP_NAVIGATION.filter((item) => item.allowedRoles.includes(role));
}
