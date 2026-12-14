import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react';

export interface SectionHeaderProps {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  headingId?: string;
}

/**
 * Figma "En-tête de section" with bold section title and optional right-aligned action link.
 */
export function SectionHeader({
  title,
  actionLabel,
  onAction,
  headingId,
}: SectionHeaderProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 id={headingId} className="text-xl font-bold tracking-tight text-ink">
        {title}
      </h2>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex min-h-[36px] items-center rounded-full px-2 text-sm font-medium text-brand transition-colors duration-[var(--transition-duration)] hover:text-brand-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export interface EventSummaryCardProps {
  day: string;
  month: string;
  title: string;
  info: string;
  onClick?: () => void;
}

/**
 * Figma "Carte événement": elevated card with #E8F0F0 rounded date tile, title, and schedule/place metadata.
 */
export function EventSummaryCard({
  day,
  month,
  title,
  info,
  onClick,
}: EventSummaryCardProps) {
  const inner = (
    <div className="flex items-center gap-4">
      <div
        aria-hidden="true"
        className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-[14px] bg-surface-300 text-center"
      >
        <span className="text-lg font-bold leading-5 tabular-nums text-ink">{day}</span>
        <span className="text-xs font-normal leading-4 text-ink-muted">{month}</span>
      </div>
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="truncate text-base font-medium text-ink">{title}</p>
        <p className="truncate text-sm text-ink-muted">{info}</p>
      </div>
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="w-full rounded-[var(--card-radius)] bg-surface-100 p-4 text-left shadow-soft transition-transform duration-[var(--transition-duration)] hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
      >
        {inner}
      </button>
    );
  }

  return (
    <div className="w-full rounded-[var(--card-radius)] bg-surface-100 p-4 shadow-soft">
      {inner}
    </div>
  );
}

export interface ListRowCardProps {
  title: string;
  subtitle: string;
  thumbnailSrc?: string;
  thumbnailAlt?: string;
  icon?: LucideIcon;
  badge?: ReactNode;
  onClick?: () => void;
}

/**
 * Figma "Ligne de liste": elevated white row with optional media thumbnail, title, subtitle, and chevron.
 */
export function ListRowCard({
  title,
  subtitle,
  thumbnailSrc,
  thumbnailAlt = '',
  icon: Icon,
  badge,
  onClick,
}: ListRowCardProps) {
  const content = (
    <div className="flex items-center gap-3.5">
      {(thumbnailSrc || Icon) && (
        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[14px] bg-surface-tint">
          {thumbnailSrc ? (
            <img src={thumbnailSrc} alt={thumbnailAlt} className="h-full w-full object-cover" />
          ) : Icon ? (
            <Icon size={22} strokeWidth={1.75} aria-hidden="true" className="text-brand" />
          ) : null}
        </div>
      )}
      <div className="min-w-0 flex-1 space-y-0.5">
        <div className="flex items-center gap-2">
          <p className="truncate text-base font-medium text-ink">{title}</p>
          {badge}
        </div>
        <p className="truncate text-sm text-ink-muted">{subtitle}</p>
      </div>
      <ChevronRight size={18} strokeWidth={1.75} aria-hidden="true" className="shrink-0 text-ink-muted" />
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="w-full rounded-[var(--card-radius)] bg-surface-100 p-4 text-left shadow-soft transition-transform duration-[var(--transition-duration)] hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
      >
        {content}
      </button>
    );
  }

  return (
    <div className="w-full rounded-[var(--card-radius)] bg-surface-100 p-4 shadow-soft">
      {content}
    </div>
  );
}

export interface BackCircleButtonProps {
  label: string;
  onClick: () => void;
}

/**
 * Figma "Retour" circular floating icon button.
 */
export function BackCircleButton({ label, onClick }: BackCircleButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-surface-100 text-ink shadow-soft transition-colors duration-[var(--transition-duration)] hover:bg-surface-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
    >
      <ChevronLeft size={20} strokeWidth={1.9} aria-hidden="true" />
    </button>
  );
}
