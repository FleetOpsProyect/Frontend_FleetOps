import { useRef, type ReactNode } from 'react';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { Button } from './Button';
import { EmptyState } from './EmptyState';
import { LoadingState } from './LoadingState';

export interface TableColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right';
  render: (row: T) => ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  columns: TableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  selectedRowKey?: string | null;
  onRowClick?: (row: T) => void;
  page?: number;
  size?: number;
  total?: number;
  onPageChange?: (nextPage: number) => void;
}

const ACTION_KEYS = new Set(['actions', 'action', 'detalle']);

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading = false,
  emptyTitle = 'No se encontraron registros',
  emptyDescription = 'Ajusta los filtros o crea un nuevo registro para comenzar.',
  selectedRowKey,
  onRowClick,
  page,
  size,
  total,
  onPageChange,
}: DataTableProps<T>) {
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Solo reemplaza la tabla por el skeleton en la carga inicial (sin filas previas).
  // Al paginar con filas existentes, se mantienen visibles atenuadas para no perder el scroll.
  if (loading && rows.length === 0) {
    return <LoadingState rows={5} />;
  }

  if (rows.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  const showPagination =
    typeof page === 'number' &&
    typeof size === 'number' &&
    typeof total === 'number' &&
    typeof onPageChange === 'function';

  const totalPages = showPagination ? Math.max(1, Math.ceil(total / size)) : 1;
  const startIdx = showPagination ? page * size + 1 : 1;
  const endIdx = showPagination ? Math.min(total, (page + 1) * size) : rows.length;

  const dataColumns = columns.filter((c) => !ACTION_KEYS.has(c.key));
  const actionColumn = columns.find((c) => ACTION_KEYS.has(c.key));

  const handlePageChange = (nextPage: number) => {
    if (!onPageChange) return;
    const savedScrollY = window.scrollY;
    onPageChange(nextPage);
    window.requestAnimationFrame(() => {
      if (Math.abs(window.scrollY - savedScrollY) > 4) {
        window.scrollTo({ top: savedScrollY, behavior: 'instant' as ScrollBehavior });
      }
    });
  };

  return (
    <div
      ref={wrapperRef}
      className="overflow-hidden rounded-lg border border-slate-200 bg-white"
      aria-busy={loading}
    >
      {/* Vista móvil en tarjetas apiladas */}
      <div
        className={`divide-y divide-slate-200 transition-opacity duration-150 md:hidden ${
          loading ? 'pointer-events-none opacity-55' : 'opacity-100'
        }`}
      >
        {rows.map((row) => {
          const id = rowKey(row);
          const isSelected = selectedRowKey === id;
          return (
            <div
              key={id}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={`space-y-2.5 p-4 ${onRowClick ? 'cursor-pointer' : ''} ${
                isSelected ? 'bg-slate-50' : 'bg-white'
              }`}
            >
              <dl className="space-y-2">
                {dataColumns.map((col) => (
                  <div
                    key={col.key}
                    className="flex items-start justify-between gap-3 text-xs"
                  >
                    <dt className="shrink-0 font-medium text-slate-500">{col.header}</dt>
                    <dd className="min-w-0 text-right text-slate-800">{col.render(row)}</dd>
                  </div>
                ))}
              </dl>
              {actionColumn ? (
                <div
                  className="flex flex-wrap items-center justify-end gap-1 border-t border-slate-100 pt-2.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  {actionColumn.render(row)}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {/* Vista escritorio y tablet en tabla */}
      <div
        className={`hidden overflow-x-auto transition-opacity duration-150 md:block ${
          loading ? 'pointer-events-none opacity-55' : 'opacity-100'
        }`}
      >
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={`px-4 py-2.5 text-xs font-medium text-slate-500 whitespace-nowrap ${
                    col.align === 'right' ? 'text-right' : 'text-left'
                  } ${col.className ?? ''}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => {
              const id = rowKey(row);
              const isSelected = selectedRowKey === id;
              return (
                <tr
                  key={id}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={`fleet-row-hover ${
                    onRowClick ? 'cursor-pointer' : ''
                  } ${isSelected ? 'bg-slate-50' : ''}`}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-2.5 text-slate-700 align-middle ${
                        col.align === 'right' ? 'text-right' : 'text-left'
                      } ${col.className ?? ''}`}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {showPagination ? (
        <div className="flex flex-col gap-2.5 border-t border-slate-200 bg-slate-50/50 px-4 py-2.5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span className="tabular-nums">
            Mostrando {startIdx}–{endIdx} de {total} registros
            {loading ? <span className="ml-2 text-slate-400">· Actualizando…</span> : null}
          </span>
          <div className="flex items-center justify-between gap-2 sm:justify-end">
            <Button
              variant="secondary"
              size="sm"
              disabled={loading || page <= 0}
              onClick={() => handlePageChange(page - 1)}
              icon={<FiChevronLeft className="h-3.5 w-3.5" />}
            >
              Anterior
            </Button>
            <span className="px-1.5 tabular-nums text-slate-700">
              {page + 1} / {totalPages}
            </span>
            <Button
              variant="secondary"
              size="sm"
              disabled={loading || page + 1 >= totalPages}
              onClick={() => handlePageChange(page + 1)}
            >
              <span>Siguiente</span>
              <FiChevronRight className="ml-1 inline h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
