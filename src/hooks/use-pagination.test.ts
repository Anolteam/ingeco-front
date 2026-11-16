import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { usePagination } from './use-pagination';

describe('usePagination', () => {
  it('returns all pages without ellipses when totalPages <= paginationItemsToDisplay', () => {
    const { result } = renderHook(() =>
      usePagination({ currentPage: 1, totalPages: 4, paginationItemsToDisplay: 5 }),
    );

    expect(result.current.pages).toEqual([1, 2, 3, 4]);
    expect(result.current.showLeftEllipsis).toBe(false);
    expect(result.current.showRightEllipsis).toBe(false);
  });

  it('shows only right ellipsis near the start of a long range', () => {
    const { result } = renderHook(() =>
      usePagination({ currentPage: 1, totalPages: 250, paginationItemsToDisplay: 5 }),
    );

    expect(result.current.pages).toEqual([1, 2, 3, 4]);
    expect(result.current.showLeftEllipsis).toBe(false);
    expect(result.current.showRightEllipsis).toBe(true);
  });

  it('shows both left and right ellipses in the middle of a long range', () => {
    const { result } = renderHook(() =>
      usePagination({ currentPage: 10, totalPages: 250, paginationItemsToDisplay: 5 }),
    );

    expect(result.current.pages).toEqual([9, 10, 11]);
    expect(result.current.showLeftEllipsis).toBe(true);
    expect(result.current.showRightEllipsis).toBe(true);
  });

  it('shows only left ellipsis near the end of a long range', () => {
    const { result } = renderHook(() =>
      usePagination({ currentPage: 250, totalPages: 250, paginationItemsToDisplay: 5 }),
    );

    expect(result.current.pages).toEqual([247, 248, 249, 250]);
    expect(result.current.showLeftEllipsis).toBe(true);
    expect(result.current.showRightEllipsis).toBe(false);
  });
});
