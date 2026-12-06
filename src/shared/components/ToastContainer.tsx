import { FiAlertCircle, FiAlertTriangle, FiCheckCircle, FiInfo, FiX } from 'react-icons/fi';
import { useToast, type ToastVariant } from '../context/ToastContext';

const BORDER_MAP: Record<ToastVariant, string> = {
  success: 'border-l-[#15803D]',
  error: 'border-l-[#B91C1C]',
  warning: 'border-l-[#D97706]',
  info: 'border-l-[#1D4ED8]',
};

const ICON_COLOR: Record<ToastVariant, string> = {
  success: 'text-[#15803D]',
  error: 'text-[#B91C1C]',
  warning: 'text-[#B45309]',
  info: 'text-[#1D4ED8]',
};

const ICON_MAP: Record<ToastVariant, typeof FiInfo> = {
  success: FiCheckCircle,
  error: FiAlertCircle,
  warning: FiAlertTriangle,
  info: FiInfo,
};

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed inset-x-3 bottom-3 z-50 flex flex-col gap-2 sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-full sm:max-w-sm"
    >
      {toasts.map((toast) => {
        const Icon = ICON_MAP[toast.variant];
        return (
          <div
            key={toast.id}
            role="status"
            className={`fleet-toast-in pointer-events-auto flex items-start gap-2.5 rounded-md border border-slate-200 border-l-[3px] bg-white px-3.5 py-3 shadow-sm ${BORDER_MAP[toast.variant]}`}
          >
            <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${ICON_COLOR[toast.variant]}`} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-900">{toast.title}</p>
              {toast.description ? (
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{toast.description}</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Descartar notificación"
              className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 cursor-pointer"
            >
              <FiX className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
