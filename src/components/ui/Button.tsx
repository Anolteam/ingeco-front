import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'cta' | 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  cta: 'border border-transparent bg-brand text-brand-ink hover:bg-brand-hover active:bg-brand-hover',
  primary: 'border border-transparent bg-brand text-brand-ink hover:bg-brand-hover active:bg-brand-hover',
  secondary: 'border border-border bg-surface-100 text-ink hover:bg-surface-200 active:bg-surface-200',
  ghost: 'border border-transparent bg-transparent text-ink hover:bg-surface-200 active:bg-surface-300',
  danger: 'border border-transparent bg-danger text-danger-ink hover:opacity-90 active:opacity-85',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[var(--btn-height-sm)] px-4 text-sm',
  md: 'min-h-[var(--btn-height-md)] px-5 text-[15px]',
  lg: 'min-h-[var(--btn-height-lg)] px-6 text-[15px]',
  icon: 'h-[var(--btn-height-md)] w-[var(--btn-height-md)] p-0',
};

/**
 * Primary interactive button primitive using Figma pill radius and brand palette tokens.
 */
export function Button({
  variant = 'secondary',
  size = 'md',
  loading = false,
  fullWidth = false,
  disabled = false,
  type = 'button',
  className = '',
  children,
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={[
        'inline-flex items-center justify-center gap-2 rounded-[var(--btn-radius)] font-semibold leading-5',
        'transition-[background-color,border-color,color,opacity,transform] duration-[var(--transition-duration)] ease-[var(--transition-easing)]',
        'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]',
        'active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-[var(--disabled-opacity)] disabled:active:scale-100',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {loading && <Loader2 size={16} strokeWidth={1.75} aria-hidden="true" className="animate-spin shrink-0" />}
      {children}
    </button>
  );
}
