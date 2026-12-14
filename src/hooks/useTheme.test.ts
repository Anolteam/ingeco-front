import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useResolvedTheme, useTheme } from './useTheme';

function mockMatchMedia(prefersDark: boolean) {
  let changeListener: ((event: MediaQueryListEvent) => void) | null = null;
  const mediaQuery = {
    matches: prefersDark,
    media: '(prefers-color-scheme: dark)',
    onchange: null,
    addEventListener: vi.fn((_event: string, listener: (e: MediaQueryListEvent) => void) => {
      changeListener = listener;
    }),
    removeEventListener: vi.fn(() => {
      changeListener = null;
    }),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  };

  vi.stubGlobal('matchMedia', vi.fn(() => mediaQuery));

  return {
    triggerChange(nextDark: boolean) {
      mediaQuery.matches = nextDark;
      changeListener?.({ matches: nextDark } as MediaQueryListEvent);
    },
  };
}

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

describe('useTheme', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createMemoryStorage());
    Object.defineProperty(window, 'localStorage', {
      value: globalThis.localStorage,
      configurable: true,
    });
    delete document.documentElement.dataset.theme;
  });

  afterEach(() => {
    delete document.documentElement.dataset.theme;
  });

  it('defaults to system mode and resolves light or dark from matchMedia', () => {
    mockMatchMedia(true);
    const { result } = renderHook(() => useTheme());

    expect(result.current.theme).toBe('system');
    expect(result.current.resolvedTheme).toBe('dark');
    expect(document.documentElement.dataset.theme).toBeUndefined();
  });

  it('updates resolvedTheme when system preference changes in system mode', () => {
    const media = mockMatchMedia(false);
    const { result } = renderHook(() => useTheme());

    expect(result.current.resolvedTheme).toBe('light');

    act(() => {
      media.triggerChange(true);
    });

    expect(result.current.resolvedTheme).toBe('dark');
  });

  it('persists manual theme choice and applies data-theme attribute', () => {
    mockMatchMedia(false);
    const { result } = renderHook(() => useTheme());

    act(() => {
      result.current.setTheme('dark');
    });

    expect(result.current.theme).toBe('dark');
    expect(result.current.resolvedTheme).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(window.localStorage.getItem('ingeco_theme')).toBe('dark');

    act(() => {
      result.current.setTheme('light');
    });

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(window.localStorage.getItem('ingeco_theme')).toBe('light');

    act(() => {
      result.current.setTheme('system');
    });

    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(window.localStorage.getItem('ingeco_theme')).toBeNull();
  });

  it('cycles theme mode cleanly with cycleTheme', () => {
    mockMatchMedia(false);
    const { result } = renderHook(() => useTheme());

    expect(result.current.theme).toBe('system');
    act(() => {
      result.current.cycleTheme();
    });
    expect(result.current.theme).toBe('light');

    act(() => {
      result.current.cycleTheme();
    });
    expect(result.current.theme).toBe('dark');

    act(() => {
      result.current.cycleTheme();
    });
    expect(result.current.theme).toBe('system');
  });

  it('restores saved theme from localStorage on mount', () => {
    window.localStorage.setItem('ingeco_theme', 'dark');
    mockMatchMedia(false);
    const { result } = renderHook(() => useTheme());

    expect(result.current.theme).toBe('dark');
    expect(result.current.resolvedTheme).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('observes documentElement data-theme and system dark mode via useResolvedTheme', async () => {
    mockMatchMedia(false);
    const { result } = renderHook(() => useResolvedTheme());

    expect(result.current).toBe('light');

    act(() => {
      document.documentElement.dataset.theme = 'dark';
    });
    await waitFor(() => expect(result.current).toBe('dark'));

    act(() => {
      document.documentElement.dataset.theme = 'light';
    });
    await waitFor(() => expect(result.current).toBe('light'));
  });
});
