import type { HTMLAttributes, ReactNode } from 'react';
import type { BadgeTone } from '../../utils/mobilite';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  shape?: 'pill' | 'rounded';
  children: ReactNode;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'border-border bg-surface-300 text-ink',
  brand: 'border-brand bg-brand-soft text-ink',
  accent: 'border-accent-deep bg-accent text-accent-ink',
  success: 'border-success bg-success-soft text-ink',
  danger: 'border-danger bg-danger-soft text-ink',
};

/**
 * Flat semantic badge without shadows or gradients.
 */
export function Badge({
  tone = 'neutral',
  shape = 'pill',
  className = '',
  children,
  ...rest
}: BadgeProps) {
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 border px-2.5 py-0.5 text-xs font-semibold leading-4',
        shape === 'pill' ? 'rounded-[var(--badge-radius)]' : 'rounded-sm',
        TONE_CLASSES[tone],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {children}
    </span>
  );
}
