export const NOTIFICATION_SEVERITY_OPTIONS = [
  { value: 'ALL', label: 'Todas las severidades' },
  { value: 'CRITICAL', label: 'Crítica' },
  { value: 'WARNING', label: 'Advertencia' },
  { value: 'INFO', label: 'Informativa' },
];

export const NOTIFICATION_TYPE_OPTIONS = [
  { value: 'ALL', label: 'Todos los módulos' },
  { value: 'FUEL', label: 'Combustible' },
  { value: 'DOCUMENT', label: 'Documentación' },
  { value: 'MAINTENANCE', label: 'Mantenimiento' },
  { value: 'INCIDENT', label: 'Incidentes' },
  { value: 'ASSIGNMENT', label: 'Asignaciones' },
  { value: 'GENERAL', label: 'General' },
];

export const MANUAL_NOTIFICATION_TYPES = [
  { value: 'GENERAL', label: 'General' },
  { value: 'INCIDENT', label: 'Incidente' },
  { value: 'MAINTENANCE', label: 'Mantenimiento' },
  { value: 'DOCUMENT', label: 'Documentación' },
  { value: 'FUEL', label: 'Combustible' },
  { value: 'ASSIGNMENT', label: 'Asignación' },
];

export const MANUAL_RECIPIENT_ROLES = [
  { value: 'FLEET_ADMINISTRATOR', label: 'Administrador de flota' },
  { value: 'MANAGEMENT', label: 'Gerencia' },
  { value: 'DRIVER', label: 'Conductor' },
  { value: 'MAINTENANCE_TECHNICIAN', label: 'Técnico de mantenimiento' },
];

const TYPE_LABELS: Record<string, string> = {
  FUEL: 'Combustible',
  DOCUMENT: 'Documentación',
  MAINTENANCE: 'Mantenimiento',
  INCIDENT: 'Incidente',
  ASSIGNMENT: 'Asignación',
  GENERAL: 'General',
};

const ROLE_LABELS: Record<string, string> = {
  FLEET_ADMINISTRATOR: 'Administrador de flota',
  FLEET_ADMIN: 'Administrador de flota',
  MANAGEMENT: 'Gerencia',
  DRIVER: 'Conductor',
  MAINTENANCE_TECHNICIAN: 'Técnico de mantenimiento',
  EMPLOYEE: 'Empleado',
};

const DELIVERY_LABELS: Record<string, string> = {
  SENT: 'Enviado',
  PENDING: 'En cola',
  FAILED: 'Fallido',
};

export function formatNotificationType(type?: string | null): string {
  if (!type) return 'General';
  return TYPE_LABELS[type.toUpperCase()] ?? type;
}

export function formatRecipientRole(role?: string | null): string {
  if (!role) return '—';
  return ROLE_LABELS[role.toUpperCase()] ?? role;
}

export function formatDeliveryStatus(status?: string | null): string {
  if (!status) return '—';
  return DELIVERY_LABELS[status.toUpperCase()] ?? status;
}

export function validateManualNotification(form: {
  type: string;
  severity: string;
  recipient_role: string;
  message: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!form.type.trim()) errors.type = 'Selecciona el tipo de alerta.';
  if (!form.severity.trim()) errors.severity = 'Selecciona la severidad.';
  if (!form.recipient_role.trim()) errors.recipient_role = 'Selecciona el destinatario.';
  if (form.message.trim().length < 8) {
    errors.message = 'Escribe un mensaje de al menos 8 caracteres.';
  }
  return errors;
}
