import type { HTMLAttributes, ReactNode } from 'react';

export type CardSurface = '100' | '200' | '300' | 'brand-soft';
export type CardPadding = 'none' | 'sm' | 'md' | 'lg';

export interface CardProps extends HTMLAttributes<HTMLElement> {
  as?: 'div' | 'article' | 'section';
  surface?: CardSurface;
  padding?: CardPadding;
  children: ReactNode;
}

const SURFACE_CLASSES: Record<CardSurface, string> = {
  '100': 'border-transparent bg-surface-100 shadow-soft',
  '200': 'border-border bg-surface-200 shadow-soft',
  '300': 'border-border bg-surface-300',
  'brand-soft': 'border-brand/25 bg-brand-soft',
};

const PADDING_CLASSES: Record<CardPadding, string> = {
  none: 'p-0',
  sm: 'p-3.5',
  md: 'p-[var(--card-padding)]',
  lg: 'p-6',
};

/**
 * Elevated container primitive anchored to surface, radius, and soft-shadow tokens.
 */
export function Card({
  as = 'div',
  surface = '100',
  padding = 'md',
  className = '',
  children,
  ...rest
}: CardProps) {
  const Component = as;
  return (
    <Component
      className={[
        'rounded-[var(--card-radius)] border',
        SURFACE_CLASSES[surface],
        PADDING_CLASSES[padding],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {children}
    </Component>
  );
}

export function CardHeader({ className = '', children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`space-y-1 ${className}`.trim()} {...rest}>
      {children}
    </div>
  );
}

export function CardTitle({ className = '', children, ...rest }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3 className={`typo-h3 text-ink ${className}`.trim()} {...rest}>
      {children}
    </h3>
  );
}

export function CardDescription({
  className = '',
  children,
  ...rest
}: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={`typo-body-small text-ink-muted ${className}`.trim()} {...rest}>
      {children}
    </p>
  );
}

export function CardContent({ className = '', children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`mt-3 ${className}`.trim()} {...rest}>
      {children}
    </div>
  );
}

export function CardFooter({ className = '', children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`mt-4 flex flex-wrap items-center gap-2 ${className}`.trim()} {...rest}>
      {children}
    </div>
  );
}
