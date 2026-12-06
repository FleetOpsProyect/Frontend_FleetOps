const dateTimeFormatter = new Intl.DateTimeFormat('es-CO', {
  year: 'numeric',
  month: 'short',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

const dateOnlyFormatter = new Intl.DateTimeFormat('es-CO', {
  year: 'numeric',
  month: 'short',
  day: '2-digit',
});

const numberFormatter = new Intl.NumberFormat('es-CO', {
  maximumFractionDigits: 2,
});

const integerFormatter = new Intl.NumberFormat('es-CO', {
  maximumFractionDigits: 0,
});

const currencyFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

export function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : dateTimeFormatter.format(parsed);
}

export function formatDate(value?: string | null): string {
  if (!value) return '—';
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00-05:00` : value;
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? value : dateOnlyFormatter.format(parsed);
}

export function formatNumber(value?: number | null, suffix = ''): string {
  if (value == null || Number.isNaN(value)) return '—';
  return suffix ? `${numberFormatter.format(value)}\u00A0${suffix}` : numberFormatter.format(value);
}

export function formatInteger(value?: number | null): string {
  if (value == null || Number.isNaN(value)) return '—';
  return integerFormatter.format(value);
}

export function formatCurrencyCOP(value?: number | null): string {
  if (value == null || Number.isNaN(value)) return '—';
  return currencyFormatter.format(value);
}

export function formatShortId(id?: string | null, length = 8): string {
  if (!id) return '—';
  if (id.length <= length + 4) return id;
  return `${id.slice(0, length)}…`;
}

export function formatDuration(startIso?: string | null, endIso?: string | null): string {
  if (!startIso) return '—';
  const start = new Date(startIso).getTime();
  const end = endIso ? new Date(endIso).getTime() : Date.now();
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return '—';
  const totalMinutes = Math.floor((end - start) / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} min`;
  return `${hours} h ${minutes} min`;
}

export function getBogotaIsoNow(): string {
  const now = new Date();
  const bogotaOffsetMs = -5 * 60 * 60 * 1000;
  const local = new Date(now.getTime() + bogotaOffsetMs);
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${local.getUTCFullYear()}-${pad(local.getUTCMonth() + 1)}-${pad(local.getUTCDate())}` +
    `T${pad(local.getUTCHours())}:${pad(local.getUTCMinutes())}:${pad(local.getUTCSeconds())}-05:00`
  );
}

export function getTodayDateInput(offsetDays = 0): string {
  const date = new Date(Date.now() + offsetDays * 86400000);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getVehicleTypeLabel(type?: string | null): string {
  switch ((type ?? '').toUpperCase()) {
    case 'CAR':
      return 'Automóvil';
    case 'PICKUP_TRUCK':
    case 'CAMIONETA':
      return 'Camioneta';
    case 'SPECIALIZED_VEHICLE':
    case 'UTILITARIO':
      return 'Vehículo especializado';
    default:
      return type || '—';
  }
}

export function getDocumentTypeLabel(type?: string | null): string {
  switch ((type ?? '').toUpperCase()) {
    case 'SOAT':
      return 'SOAT';
    case 'TECHNICAL_INSPECTION':
      return 'Revisión tecnomecánica';
    case 'PROPERTY_CARD':
      return 'Tarjeta de propiedad';
    case 'DRIVER_LICENSE':
      return 'Licencia de conducción';
    default:
      return type || '—';
  }
}

export function getStatusLabel(status?: string | null): string {
  const key = (status ?? '').toUpperCase();
  const map: Record<string, string> = {
    ACTIVE: 'Activo',
    ACTIVO: 'Activo',
    ON_ROUTE: 'En ruta',
    EN_CURSO: 'En curso',
    IN_PROGRESS: 'En curso',
    IN_MAINTENANCE: 'En mantenimiento',
    EN_MANTENIMIENTO: 'En mantenimiento',
    BLOCKED: 'Bloqueado',
    BLOQUEADO: 'Bloqueado',
    INACTIVE_EXPIRED_DOCUMENTS: 'Inactivo por documentos',
    MEDICAL_HOLD_INCIDENT: 'Incapacidad médica',
    DELETED: 'Dado de baja',
    PENDIENTE: 'Pendiente',
    PENDING: 'Pendiente',
    FINALIZADA: 'Finalizada',
    COMPLETED: 'Completada',
    COMPLETADO: 'Completada',
    INTERRUMPIDA: 'Interrumpida',
    INTERRUPTED: 'Interrumpida',
    INTERRUMPIDA_POR_INCIDENTE: 'Interrumpida por incidente',
    CANCELADA: 'Cancelada',
    CANCELLED: 'Anulado',
    VALID: 'Vigente',
    EXPIRING_SOON: 'Por vencer',
    EXPIRED: 'Vencido',
    REPLACED: 'Reemplazado',
    PROGRAMADO_PENDIENTE: 'Programada',
    EN_PROCESO: 'En reparación',
    PREVENTIVO: 'Preventivo',
    CORRECTIVO: 'Correctivo',
    MINOR: 'Leve',
    SEVERE: 'Grave',
    REPORTED: 'Reportado',
    INFO: 'Informativa',
    WARNING: 'Advertencia',
    CRITICAL: 'Crítica',
    SENT: 'Enviada',
    FAILED: 'Fallida',
    ACKNOWLEDGED: 'Confirmada',
  };
  return map[key] ?? status ?? '—';
}
