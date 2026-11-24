import type { ButtonHTMLAttributes, HTMLAttributes } from 'react';

function joinClasses(...classes: Array<string | undefined | false>): string {
  return classes.filter(Boolean).join(' ');
}

export function Pagination({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return (
    <nav
      role="navigation"
      aria-label="Pagination des offres"
      data-slot="pagination"
      className={joinClasses('mx-auto flex w-full justify-center', className)}
      {...props}
    />
  );
}

export function PaginationContent({ className, ...props }: HTMLAttributes<HTMLUListElement>) {
  return (
    <ul
      data-slot="pagination-content"
      className={joinClasses('flex flex-row flex-wrap items-center gap-1', className)}
      {...props}
    />
  );
}

export function PaginationItem({ className, ...props }: HTMLAttributes<HTMLLIElement>) {
  return <li data-slot="pagination-item" className={joinClasses(className)} {...props} />;
}

export interface PaginationLinkProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  isActive?: boolean;
}

export function PaginationLink({
  className,
  isActive = false,
  type = 'button',
  ...props
}: PaginationLinkProps) {
  return (
    <button
      type={type}
      aria-current={isActive ? 'page' : undefined}
      data-slot="pagination-link"
      data-active={isActive}
      className={joinClasses(
        'inline-flex h-9 min-w-9 items-center justify-center rounded-lg border px-2.5 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-brand-500/30 disabled:pointer-events-none disabled:opacity-40',
        isActive
          ? 'border-brand-600 bg-brand-600 text-white shadow-sm'
          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
        className,
      )}
      {...props}
    />
  );
}

export function PaginationPrevious({ className, children, ...props }: PaginationLinkProps) {
  return (
    <PaginationLink
      data-slot="pagination-previous"
      aria-label="Page précédente"
      className={joinClasses('gap-1 px-3', className)}
      {...props}
    >
      <ChevronLeftIcon />
      <span className="hidden sm:inline">{children ?? 'Précédent'}</span>
    </PaginationLink>
  );
}

export function PaginationNext({ className, children, ...props }: PaginationLinkProps) {
  return (
    <PaginationLink
      data-slot="pagination-next"
      aria-label="Page suivante"
      className={joinClasses('gap-1 px-3', className)}
      {...props}
    >
      <span className="hidden sm:inline">{children ?? 'Suivant'}</span>
      <ChevronRightIcon />
    </PaginationLink>
  );
}

export function PaginationEllipsis({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      aria-hidden="true"
      data-slot="pagination-ellipsis"
      className={joinClasses('flex h-9 w-9 items-center justify-center text-slate-400', className)}
      {...props}
    >
      <MoreHorizontalIcon />
      <span className="sr-only">Pages supplémentaires</span>
    </span>
  );
}

function ChevronLeftIcon() {
  return (
    <svg
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

function ChevronRightIcon() {
  return (
    <svg
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

function MoreHorizontalIcon() {
  return (
    <svg
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="1" />
      <circle cx="19" cy="12" r="1" />
      <circle cx="5" cy="12" r="1" />
    </svg>
  );
}
