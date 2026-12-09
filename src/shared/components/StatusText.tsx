import { getStatusLabel } from '../utils/formatters';

type StatusTone = 'positive' | 'warning' | 'danger' | 'info' | 'neutral';

interface StatusTextProps {
  status?: string | null;
  label?: string;
  tone?: StatusTone;
}

const TONE_CLASSES: Record<StatusTone, string> = {
  positive: 'text-[#1E6F43] border-l-[#2E7D52]/70',
  warning: 'text-[#8A6234] border-l-[#B0834F]/70',
  danger: 'text-[#8F3A3A] border-l-[#A85454]/75',
  info: 'text-[#3B5B7C] border-l-[#547599]/70',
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
