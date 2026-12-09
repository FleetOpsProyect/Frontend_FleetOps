import { useEffect, useRef, useState } from 'react';
import { FiCheck, FiCopy } from 'react-icons/fi';
import { formatShortId } from '../utils/formatters';

interface CopyableIdProps {
  value?: string | null;
  short?: boolean;
  labelPrefix?: string;
  className?: string;
}

export function CopyableId({
  value,
  short = false,
  labelPrefix = 'ID',
  className = '',
}: CopyableIdProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  if (!value) {
    return <span className={`text-slate-400 ${className}`}>—</span>;
  }

  const displayText = short ? formatShortId(value) : value;
  const shortLabel = formatShortId(value);

  const handleCopy = async (event: React.MouseEvent) => {
    event.stopPropagation();
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
      } else {
        const ta = document.createElement('textarea');
        ta.value = value;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopied(true);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Silencioso si el navegador bloquea el portapapeles
    }
  };

  return (
    <span className={`inline-flex max-w-full items-center gap-1.5 align-middle ${className}`}>
      <span className="font-mono text-[11px] tabular-nums break-all" title={value}>
        {displayText}
      </span>
      <span className="relative inline-flex shrink-0">
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Copiar ${labelPrefix} ${value}`}
          title="Copiar código"
          className={`inline-flex h-6 w-6 items-center justify-center rounded border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 cursor-pointer ${
            copied
              ? 'border-emerald-200 bg-emerald-50 text-[#15803D]'
              : 'border-slate-200 bg-white text-slate-400 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-700'
          }`}
        >
          {copied ? (
            <FiCheck className="h-3 w-3" aria-hidden="true" />
          ) : (
            <FiCopy className="h-3 w-3" aria-hidden="true" />
          )}
        </button>

        {copied ? (
          <span
            role="status"
            aria-live="polite"
            className="fleet-fade-in pointer-events-none absolute right-0 bottom-full z-50 mb-1.5 inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-900 shadow-md"
          >
            <FiCheck className="h-3 w-3 text-[#15803D]" aria-hidden="true" />
            <span>
              {labelPrefix} {shortLabel} copiado
            </span>
          </span>
        ) : null}
      </span>
    </span>
  );
}
