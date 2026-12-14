import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export type AlertTone = 'info' | 'success' | 'danger';

export interface AlertBannerProps {
  tone?: AlertTone;
  title?: string;
  children: ReactNode;
  onDismiss?: () => void;
  className?: string;
}

const TONE_MAP: Record<AlertTone, { classes: string; icon: typeof Info; role: 'status' | 'alert' }> = {
  info: {
    classes: 'border-brand bg-surface-300 text-ink',
    icon: Info,
    role: 'status',
  },
  success: {
    classes: 'border-success bg-success-soft text-ink',
    icon: CheckCircle2,
    role: 'status',
  },
  danger: {
    classes: 'border-danger bg-danger-soft text-ink',
    icon: AlertCircle,
    role: 'alert',
  },
};

export function AlertBanner({
  tone = 'info',
  title,
  children,
  onDismiss,
  className = '',
}: AlertBannerProps) {
  const meta = TONE_MAP[tone];
  const Icon = meta.icon;

  return (
    <div
      role={meta.role}
      className={[
        'flex items-start justify-between gap-3 rounded-md border p-4 text-sm',
        meta.classes,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="flex items-start gap-2.5">
        <Icon size={18} strokeWidth={1.75} aria-hidden="true" className="mt-0.5 shrink-0" />
        <div className="space-y-0.5">
          {title && <strong className="font-semibold">{title} : </strong>}
          <span>{children}</span>
        </div>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Fermer"
          className="inline-flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-sm text-ink-muted transition-colors duration-[var(--transition-duration)] hover:bg-surface-200 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
        >
          <X size={16} strokeWidth={1.75} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
