import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { FiX } from 'react-icons/fi';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_MAP = {
  sm: 'sm:max-w-md',
  md: 'sm:max-w-lg',
  lg: 'sm:max-w-xl',
};

/**
 * Panel lateral derecho (drawer) con fondo desenfocado sin oscurecimiento,
 * aire superior, cuerpo desplazable y barra inferior responsive para acciones.
 */
export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = 'md',
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-30 flex justify-end bg-white/20 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        className={`fleet-drawer-in flex h-screen w-full flex-col border-l border-slate-200 bg-white shadow-xl overscroll-contain ${SIZE_MAP[size]}`}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-200 px-6 pt-7 pb-5">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900">{title}</h2>
            {subtitle ? (
              <p className="mt-1 text-xs leading-relaxed text-slate-500 break-words">
                {subtitle}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel"
            className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 cursor-pointer"
          >
            <FiX className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 overscroll-contain">{children}</div>

        {footer ? (
          <div className="flex shrink-0 flex-col-reverse gap-2.5 border-t border-slate-200 bg-slate-50/70 px-6 py-4 sm:flex-row [&>button]:w-full sm:[&>button]:flex-1">
            {footer}
          </div>
        ) : null}
      </aside>
    </div>,
    document.body,
  );
}
