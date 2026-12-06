import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { FiArrowRight, FiBell, FiInbox, FiX } from 'react-icons/fi';
import {
  listNotifications,
  NOTIFICATIONS_UPDATED_EVENT,
} from '../../features/ManageNotifications/services/notificationsService';
import { formatNotificationType } from '../../features/ManageNotifications/utils/notificationsUtils';
import type { FleetNotification } from '../types/domain';
import { formatDateTime } from '../utils/formatters';
import { StatusText } from './StatusText';

interface SidebarNotificationsBellProps {
  onNavigate?: () => void;
}

export function SidebarNotificationsBell({ onNavigate }: SidebarNotificationsBellProps) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<FleetNotification[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const fetchPreview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listNotifications({ page: 0, size: 8 });
      const sorted = [...res.items].sort((a, b) => {
        const aPending = (a.acknowledgement_status ?? '').toUpperCase() === 'PENDING' ? 0 : 1;
        const bPending = (b.acknowledgement_status ?? '').toUpperCase() === 'PENDING' ? 0 : 1;
        return aPending - bPending;
      });
      setItems(sorted.slice(0, 6));
      const pendingFromSummary = res.breakdown?.by_acknowledgement_status?.PENDING;
      if (typeof pendingFromSummary === 'number') {
        setPendingCount(pendingFromSummary);
      } else {
        setPendingCount(
          res.items.filter((i) => (i.acknowledgement_status ?? '').toUpperCase() === 'PENDING')
            .length,
        );
      }
    } catch {
      // Silencioso en el preview del sidebar para no interrumpir otras vistas
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPreview();
    const onUpdated = () => fetchPreview();
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, onUpdated);
    return () => window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, onUpdated);
  }, [fetchPreview]);

  useEffect(() => {
    if (!open) return;
    fetchPreview();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        panelRef.current &&
        !panelRef.current.contains(target) &&
        triggerRef.current &&
        !triggerRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, [open, fetchPreview]);

  const goToInbox = (notificationId?: string) => {
    setOpen(false);
    onNavigate?.();
    navigate(
      notificationId
        ? `/notificaciones?id=${encodeURIComponent(notificationId)}`
        : '/notificaciones',
    );
  };

  return (
    <div className="border-t border-slate-800 px-3 py-2.5">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={
          pendingCount > 0
            ? `Notificaciones, ${pendingCount} sin leer`
            : 'Notificaciones'
        }
        className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 cursor-pointer ${
          open
            ? 'bg-slate-800 text-white'
            : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
        }`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <span className="relative inline-flex shrink-0">
            <FiBell className="h-4 w-4" aria-hidden="true" />
            {pendingCount > 0 ? (
              <span
                aria-hidden="true"
                className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-[#0F172A]"
              />
            ) : null}
          </span>
          <span className="truncate">Notificaciones</span>
        </span>

        {pendingCount > 0 ? (
          <span className="text-[11px] font-medium text-emerald-400 tabular-nums">
            {pendingCount}
          </span>
        ) : null}
      </button>

      {open
        ? createPortal(
            <div
              ref={panelRef}
              role="dialog"
              aria-label="Resumen de notificaciones"
              className="fleet-fade-in fixed right-3 bottom-16 left-3 z-50 flex max-h-[75vh] flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl lg:right-auto lg:bottom-4 lg:left-[248px] lg:w-96"
            >
              <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                <div>
                  <h3 className="text-xs font-semibold text-slate-900">Notificaciones</h3>
                  <p className="text-[11px] text-slate-500">
                    {pendingCount > 0
                      ? `${pendingCount} pendiente${pendingCount === 1 ? '' : 's'} por confirmar`
                      : 'Todo al día'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Cerrar notificaciones"
                  className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                >
                  <FiX className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto">
                {loading && items.length === 0 ? (
                  <div className="px-4 py-8 text-center text-xs text-slate-400">
                    Cargando notificaciones…
                  </div>
                ) : items.length === 0 ? (
                  <div className="flex flex-col items-center gap-1.5 px-4 py-8 text-center">
                    <FiInbox className="h-5 w-5 text-slate-300" aria-hidden="true" />
                    <p className="text-xs font-medium text-slate-700">Sin notificaciones</p>
                    <p className="text-[11px] text-slate-400">
                      Las alertas operativas aparecerán aquí.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {items.map((item) => {
                      const isPending =
                        (item.acknowledgement_status ?? '').toUpperCase() === 'PENDING';
                      const subject =
                        item.subject?.replace(/^\[FleetOps\]\s*/i, '') ||
                        `${formatNotificationType(item.type)} — Alerta`;

                      return (
                        <li key={item.notification_id}>
                          <button
                            type="button"
                            onClick={() => goToInbox(item.notification_id)}
                            className={`flex w-full flex-col gap-1 px-4 py-3 text-left transition-colors hover:bg-slate-50 cursor-pointer ${
                              isPending ? 'bg-white' : 'bg-slate-50/50'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="flex items-center gap-2 min-w-0">
                                {isPending ? (
                                  <span
                                    aria-hidden="true"
                                    className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#15803D]"
                                  />
                                ) : null}
                                <span
                                  className={`truncate text-xs ${
                                    isPending
                                      ? 'font-semibold text-slate-900'
                                      : 'font-normal text-slate-600'
                                  }`}
                                >
                                  {subject}
                                </span>
                              </span>
                              <StatusText status={item.severity} />
                            </div>
                            <p className="line-clamp-1 text-[11px] text-slate-500">
                              {item.message}
                            </p>
                            <div className="flex items-center justify-between text-[10px] text-slate-400">
                              <span>{formatNotificationType(item.type)}</span>
                              <span className="tabular-nums">
                                {formatDateTime(item.created_at)}
                              </span>
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div className="border-t border-slate-200 bg-slate-50/70 px-4 py-2.5">
                <button
                  type="button"
                  onClick={() => goToInbox()}
                  className="flex w-full items-center justify-center gap-1.5 text-xs font-medium text-[#15803D] transition-colors hover:text-[#166534] cursor-pointer"
                >
                  <span>Abrir bandeja completa</span>
                  <FiArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
