import { FiLoader } from 'react-icons/fi';

interface LoadingStateProps {
  label?: string;
  rows?: number;
  variant?: 'spinner' | 'skeleton';
}

export function LoadingState({
  label = 'Cargando información…',
  rows = 4,
  variant = 'skeleton',
}: LoadingStateProps) {
  if (variant === 'spinner') {
    return (
      <div className="flex items-center justify-center gap-2 py-10 text-xs text-slate-500" role="status">
        <FiLoader className="h-4 w-4 fleet-spin text-[#15803D]" aria-hidden="true" />
        <span>{label}</span>
      </div>
    );
  }

  return (
    <div className="space-y-2.5 rounded-lg border border-slate-200 bg-white p-4" role="status" aria-label={label}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="fleet-skeleton h-4 rounded" />
          <div className="fleet-skeleton h-4 rounded" />
          <div className="fleet-skeleton hidden h-4 rounded sm:block" />
          <div className="fleet-skeleton hidden h-4 rounded sm:block" />
        </div>
      ))}
    </div>
  );
}
