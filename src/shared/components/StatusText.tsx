import { getStatusLabel } from '../utils/formatters';

type StatusTone = 'positive' | 'warning' | 'danger' | 'info' | 'neutral';

interface StatusTextProps {
  status?: string | null;
  label?: string;
  tone?: StatusTone;
}

const TONE_CLASSES: Record<StatusTone, string> = {
  positive: 'text-[#15803D] border-l-[#15803D]',
  warning: 'text-[#B45309] border-l-[#D97706]',
  danger: 'text-[#B91C1C] border-l-[#B91C1C]',
  info: 'text-[#1D4ED8] border-l-[#2563EB]',
  neutral: 'text-slate-600 border-l-slate-300',
};

function inferTone(status?: string | null): StatusTone {
  const key = (status ?? '').toUpperCase();
  if (
    ['ACTIVE', 'ACTIVO', 'VALID', 'FINALIZADA', 'COMPLETED', 'COMPLETADO', 'SENT', 'ACKNOWLEDGED'].includes(key)
  ) {
    return 'positive';
  }
  if (
    [
      'PENDIENTE',
      'PENDING',
      'EXPIRING_SOON',
      'IN_MAINTENANCE',
      'EN_MANTENIMIENTO',
      'PROGRAMADO_PENDIENTE',
      'EN_PROCESO',
      'WARNING',
      'MINOR',
      'MEDICAL_HOLD_INCIDENT',
    ].includes(key)
  ) {
    return 'warning';
  }
  if (
    [
      'BLOCKED',
      'BLOQUEADO',
      'EXPIRED',
      'INACTIVE_EXPIRED_DOCUMENTS',
      'INTERRUMPIDA',
      'INTERRUPTED',
      'INTERRUMPIDA_POR_INCIDENTE',
      'SEVERE',
      'CRITICAL',
      'FAILED',
      'CORRECTIVO',
    ].includes(key)
  ) {
    return 'danger';
  }
  if (['ON_ROUTE', 'EN_CURSO', 'IN_PROGRESS', 'PREVENTIVO', 'INFO'].includes(key)) {
    return 'info';
  }
  return 'neutral';
}

/**
 * Representación textual sobria de estado sin badges ni puntos decorativos.
 */
export function StatusText({ status, label, tone }: StatusTextProps) {
  const resolvedTone = tone ?? inferTone(status);
  const text = label ?? getStatusLabel(status);

  return (
    <span
      className={`inline-block border-l-2 pl-2 text-xs font-medium leading-tight whitespace-nowrap ${TONE_CLASSES[resolvedTone]}`}
    >
      {text}
    </span>
  );
}
