import logoUrl from '../../assets/logo.jpg';

export interface LogoProps {
  compact?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<LogoProps['size']>, string> = {
  sm: 'h-7 w-auto',
  md: 'h-9 w-auto',
  lg: 'h-16 w-auto',
};

/**
 * Official Ingeco Territoires logo rendered inside a neutral contrast-safe surface frame.
 */
export function Logo({ compact = false, size, className = '' }: LogoProps) {
  const resolvedSize = size ?? (compact ? 'sm' : 'md');

  return (
    <span
      className={[
        'inline-flex items-center justify-center rounded-sm border border-border bg-[#FBFBFA] px-2 py-1',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <img
        src={logoUrl}
        alt=""
        decoding="async"
        className={`${SIZE_CLASSES[resolvedSize]} object-contain select-none`}
      />
      <span className="sr-only">Ingeco Territoires</span>
    </span>
  );
}
