export const INCIDENT_SEVERITY_OPTIONS = [
  { value: 'ALL', label: 'Todas las severidades' },
  { value: 'severe', label: 'Graves' },
  { value: 'minor', label: 'Leves' },
];

export const NOTIFICATION_SEVERITY_OPTIONS = [
  { value: 'ALL', label: 'Todas' },
  { value: 'CRITICAL', label: 'Críticas' },
  { value: 'WARNING', label: 'Advertencia' },
  { value: 'INFO', label: 'Informativas' },
];

export const NOTIFICATION_ACK_OPTIONS = [
  { value: 'ALL', label: 'Todas' },
  { value: 'PENDING', label: 'Pendientes de lectura' },
  { value: 'ACKNOWLEDGED', label: 'Confirmadas' },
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
  { value: 'MAINTENANCE_TECHNICIAN', label: 'Técnico de mantenimiento' },
  { value: 'MANAGEMENT', label: 'Gerencia' },
];

export function validateManualNotification(form: { message: string }): Record<string, string> {
  const errors: Record<string, string> = {};
  const msg = form.message.trim();
  if (!msg) errors.message = 'Escribe el mensaje de la notificación.';
  else if (msg.length > 500) errors.message = 'El mensaje no puede superar 500 caracteres.';
  return errors;
}
