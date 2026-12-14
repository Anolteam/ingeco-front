import type { LucideIcon } from 'lucide-react';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: LucideIcon;
  count?: number;
}

export interface SegmentedControlProps<T extends string> {
  ariaLabel: string;
  value: T;
  onChange: (value: T) => void;
  options: ReadonlyArray<SegmentedOption<T>>;
  className?: string;
}

/**
 * Horizontal mobile-first pill filter bar (Figma Pastille) with >=44px touch targets.
 */
export function SegmentedControl<T extends string>({
  ariaLabel,
  value,
  onChange,
  options,
  className = '',
}: SegmentedControlProps<T>) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={`flex items-center gap-2 overflow-x-auto pb-1 ${className}`.trim()}
    >
      {options.map((option) => {
        const active = value === option.value;
        const Icon = option.icon;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={[
              'inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium',
              'transition-[background-color,border-color,color] duration-[var(--transition-duration)] ease-[var(--transition-easing)]',
              'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]',
              active
                ? 'border-transparent bg-brand text-brand-ink'
                : 'border-border bg-surface-100 text-ink hover:bg-surface-200',
            ].join(' ')}
          >
            {Icon && <Icon size={16} strokeWidth={1.75} aria-hidden="true" className="shrink-0" />}
            <span>{option.label}</span>
            {option.count !== undefined && (
              <span className="tabular-nums text-xs opacity-80">({option.count})</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
