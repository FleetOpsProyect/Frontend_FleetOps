import { FiAlertCircle, FiAlertTriangle, FiCheckCircle, FiInfo, FiRefreshCw } from 'react-icons/fi';
import { Button } from './Button';

type BannerVariant = 'info' | 'warning' | 'error' | 'success';

interface AlertBannerProps {
  variant?: BannerVariant;
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

const STYLES: Record<BannerVariant, string> = {
  info: 'border-slate-200 border-l-slate-500 bg-slate-50 text-slate-800',
  warning: 'border-amber-200 border-l-amber-600 bg-amber-50/70 text-amber-950',
  error: 'border-red-200 border-l-red-700 bg-red-50/70 text-red-950',
  success: 'border-emerald-200 border-l-emerald-700 bg-emerald-50/70 text-emerald-950',
};

const ICONS: Record<BannerVariant, typeof FiInfo> = {
  info: FiInfo,
  warning: FiAlertTriangle,
  error: FiAlertCircle,
  success: FiCheckCircle,
};

export function AlertBanner({
  variant = 'info',
  title,
  message,
  onRetry,
  retryLabel = 'Reintentar',
  className = '',
}: AlertBannerProps) {
  const Icon = ICONS[variant];

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`flex flex-col gap-2 rounded-md border border-l-[3px] px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between ${STYLES[variant]} ${className}`}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <div className="min-w-0 text-xs leading-relaxed">
          {title ? <p className="font-semibold">{title}</p> : null}
          <p className="opacity-90">{message}</p>
        </div>
      </div>
      {onRetry ? (
        <Button
          variant="secondary"
          size="sm"
          onClick={onRetry}
          icon={<FiRefreshCw className="h-3.5 w-3.5" />}
          className="shrink-0 self-start sm:self-center"
        >
          {retryLabel}
        </Button>
      ) : null}
    </div>
  );
}
