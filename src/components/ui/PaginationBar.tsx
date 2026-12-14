import { ChevronLeft, ChevronRight } from 'lucide-react';
import { usePagination } from '../../hooks/use-pagination';

export interface PaginationBarProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  paginationItemsToDisplay?: number;
}

export function PaginationBar({
  currentPage,
  totalPages,
  onPageChange,
  paginationItemsToDisplay = 5,
}: PaginationBarProps) {
  const { pages, showLeftEllipsis, showRightEllipsis } = usePagination({
    currentPage,
    totalPages,
    paginationItemsToDisplay,
  });

  if (totalPages <= 1) {
    return null;
  }

  return (
    <nav
      aria-label="Pagination"
      data-slot="job-listing-pagination"
      className="flex flex-wrap items-center justify-center gap-1.5"
    >
      <button
        type="button"
        aria-label="Page précédente"
        disabled={currentPage <= 1}
        onClick={() => onPageChange(currentPage - 1)}
        className="inline-flex min-h-[44px] items-center gap-1 rounded-md border border-border bg-surface-200 px-3 text-sm font-semibold text-ink transition-colors duration-[var(--transition-duration)] hover:bg-surface-300 disabled:cursor-not-allowed disabled:opacity-[var(--disabled-opacity)]"
      >
        <ChevronLeft size={16} strokeWidth={1.75} aria-hidden="true" />
        <span className="hidden sm:inline">Précédent</span>
      </button>

      {showLeftEllipsis && (
        <span className="px-2 text-sm text-ink-muted" aria-hidden="true">
          …
        </span>
      )}

      {pages.map((page) => {
        const active = page === currentPage;
        return (
          <button
            key={page}
            type="button"
            aria-label={`Page ${page}`}
            aria-current={active ? 'page' : undefined}
            onClick={() => onPageChange(page)}
            className={[
              'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border px-3 text-sm font-semibold tabular-nums',
              'transition-colors duration-[var(--transition-duration)]',
              active
                ? 'border-brand bg-brand text-brand-ink'
                : 'border-border bg-surface-200 text-ink hover:bg-surface-300',
            ].join(' ')}
          >
            {page}
          </button>
        );
      })}

      {showRightEllipsis && (
        <span className="px-2 text-sm text-ink-muted" aria-hidden="true">
          …
        </span>
      )}

      <button
        type="button"
        aria-label="Page suivante"
        disabled={currentPage >= totalPages}
        onClick={() => onPageChange(currentPage + 1)}
        className="inline-flex min-h-[44px] items-center gap-1 rounded-md border border-border bg-surface-200 px-3 text-sm font-semibold text-ink transition-colors duration-[var(--transition-duration)] hover:bg-surface-300 disabled:cursor-not-allowed disabled:opacity-[var(--disabled-opacity)]"
      >
        <span className="hidden sm:inline">Suivant</span>
        <ChevronRight size={16} strokeWidth={1.75} aria-hidden="true" />
      </button>
    </nav>
  );
}
