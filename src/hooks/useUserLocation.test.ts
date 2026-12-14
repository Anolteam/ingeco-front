import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mobiliteService } from '../services/mobiliteService';
import { useUserLocation } from './useUserLocation';

vi.mock('../services/mobiliteService', () => ({
  mobiliteService: {
    reverseGeocode: vi.fn(),
  },
}));

const mockedService = vi.mocked(mobiliteService);

describe('useUserLocation', () => {
  const originalGeolocation = navigator.geolocation;

  beforeEach(() => {
    vi.clearAllMocks();
    window.sessionStorage.clear();
  });

  afterEach(() => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: originalGeolocation,
    });
  });

  it('reports unsupported cleanly when navigator.geolocation is absent', async () => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: undefined,
    });

    const { result } = renderHook(() => useUserLocation());
    expect(result.current.status).toBe('unsupported');
    expect(result.current.defaultAddress).toBe('');

    await act(async () => {
      const res = await result.current.locate();
      expect(res).toBeNull();
    });
    expect(result.current.error).toMatch(/pas prise en charge/i);
  });

  it('locates user, reverse geocodes address, and caches position in sessionStorage', async () => {
    mockedService.reverseGeocode.mockResolvedValueOnce({
      label: '12 Rue de la République, 93200 Saint-Denis',
      commune: 'Saint-Denis',
      code_postal: '93200',
      latitude: 48.9362,
      longitude: 2.3574,
      contexte: '93, Seine-Saint-Denis, Île-de-France',
      source: 'ban',
    });

    const getCurrentPosition = vi.fn((success: PositionCallback) => {
      success({
        coords: {
          latitude: 48.9362,
          longitude: 2.3574,
          accuracy: 15,
          altitude: null,
          altitudeAccuracy: null,
          heading: null,
          speed: null,
          toJSON: () => ({}),
        },
        timestamp: Date.now(),
        toJSON: () => ({}),
      } as GeolocationPosition);
    });

    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition },
    });

    const { result } = renderHook(() => useUserLocation());
    await waitFor(() => expect(result.current.status).toBe('ready'));

    expect(result.current.defaultAddress).toBe('12 Rue de la République, 93200 Saint-Denis');
    expect(result.current.position?.commune).toBe('Saint-Denis');
    expect(window.sessionStorage.getItem('ingeco:user-location')).toContain('Saint-Denis');

    // Second mount restores fresh cached position without re-calling geolocation
    getCurrentPosition.mockClear();
    const { result: cachedHook } = renderHook(() => useUserLocation());
    expect(cachedHook.current.status).toBe('ready');
    expect(cachedHook.current.defaultAddress).toBe('12 Rue de la République, 93200 Saint-Denis');
    expect(getCurrentPosition).not.toHaveBeenCalled();
  });

  it('falls back to formatted coordinates when reverseGeocode fails and handles permission denied', async () => {
    mockedService.reverseGeocode.mockRejectedValueOnce(new Error('network down'));

    let shouldDeny = false;
    const getCurrentPosition = vi.fn(
      (success: PositionCallback, error?: PositionErrorCallback) => {
        if (shouldDeny && error) {
          error({
            code: 1,
            message: 'User denied',
            PERMISSION_DENIED: 1,
            POSITION_UNAVAILABLE: 2,
            TIMEOUT: 3,
          } as GeolocationPositionError);
          return;
        }
        success({
          coords: {
            latitude: 48.9086,
            longitude: 2.4452,
            accuracy: 25,
          },
          timestamp: Date.now(),
        } as GeolocationPosition);
      },
    );

    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition },
    });

    const { result } = renderHook(() => useUserLocation({ autoLocate: false }));
    expect(result.current.status).toBe('idle');

    await act(async () => {
      await result.current.locate();
    });
    expect(result.current.status).toBe('ready');
    expect(result.current.defaultAddress).toBe('48.9086, 2.4452');

    shouldDeny = true;
    await act(async () => {
      const denied = await result.current.locate();
      expect(denied).toBeNull();
    });
    expect(result.current.status).toBe('denied');
    expect(result.current.error).toMatch(/refusé/i);

    act(() => {
      result.current.clearError();
    });
    expect(result.current.error).toBeNull();
  });

  it('retries with low accuracy when high-accuracy geolocation times out', async () => {
    mockedService.reverseGeocode.mockResolvedValueOnce({
      label: '3 Esplanade Jean Moulin, 93000 Bobigny',
      commune: 'Bobigny',
      code_postal: '93000',
      latitude: 48.9086,
      longitude: 2.4452,
      contexte: '93, Seine-Saint-Denis, Île-de-France',
      source: 'ban',
    });

    let attempt = 0;
    const getCurrentPosition = vi.fn(
      (success: PositionCallback, error?: PositionErrorCallback) => {
        attempt += 1;
        if (attempt === 1 && error) {
          error({
            code: 3,
            message: 'Timeout expired',
            PERMISSION_DENIED: 1,
            POSITION_UNAVAILABLE: 2,
            TIMEOUT: 3,
          } as GeolocationPositionError);
          return;
        }
        success({
          coords: { latitude: 48.9086, longitude: 2.4452, accuracy: 80 },
          timestamp: Date.now(),
        } as GeolocationPosition);
      },
    );

    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition },
    });

    const { result } = renderHook(() => useUserLocation({ autoLocate: false }));
    await act(async () => {
      const pos = await result.current.locate();
      expect(pos?.address).toBe('3 Esplanade Jean Moulin, 93000 Bobigny');
    });
    expect(getCurrentPosition).toHaveBeenCalledTimes(2);
    expect(result.current.status).toBe('ready');
  });

  it('uses device-only geolocation (no IP fetch on code 2), purges stale network cache, and refines via watchPosition', async () => {
    window.sessionStorage.setItem(
      'ingeco:user-location',
      JSON.stringify({
        latitude: 48.59,
        longitude: 2.26,
        address: 'Old IP city',
        source: 'network',
        updatedAt: Date.now(),
      }),
    );

    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    try {
      const getCurrentPosition = vi.fn(
        (_success: PositionCallback, error?: PositionErrorCallback) => {
          error?.({
            code: 2,
            message: 'Position unavailable',
            PERMISSION_DENIED: 1,
            POSITION_UNAVAILABLE: 2,
            TIMEOUT: 3,
          } as GeolocationPositionError);
        },
      );

      let watchSuccess: PositionCallback | null = null;
      const watchPosition = vi.fn((success: PositionCallback) => {
        watchSuccess = success;
        return 77;
      });
      const clearWatch = vi.fn();

      Object.defineProperty(navigator, 'geolocation', {
        configurable: true,
        value: { getCurrentPosition, watchPosition, clearWatch },
      });

      const { result, unmount } = renderHook(() => useUserLocation({ autoLocate: false }));
      // Stale IP-derived session cache is ignored & removed
      expect(result.current.position).toBeNull();
      expect(window.sessionStorage.getItem('ingeco:user-location')).toBeNull();

      await act(async () => {
        const failed = await result.current.locate();
        expect(failed).toBeNull();
      });
      expect(result.current.status).toBe('error');
      expect(result.current.error).toMatch(/localisation système/i);
      expect(fetchMock).not.toHaveBeenCalled();

      // Now device fix succeeds -> watchPosition refines coordinates live without bumping focusSeq
      mockedService.reverseGeocode.mockResolvedValueOnce({
        label: '12 Rue de la République, 93200 Saint-Denis',
        commune: 'Saint-Denis',
        code_postal: '93200',
        latitude: 48.9362,
        longitude: 2.3574,
        contexte: '93, Seine-Saint-Denis, Île-de-France',
        source: 'ban',
      });

      getCurrentPosition.mockImplementation((success: PositionCallback) => {
        success({
          coords: { latitude: 48.9362, longitude: 2.3574, accuracy: 30 },
          timestamp: Date.now(),
        } as GeolocationPosition);
      });

      await act(async () => {
        const pos = await result.current.locate();
        expect(pos?.focusSeq).toBe(1);
      });

      await waitFor(() => expect(watchPosition).toHaveBeenCalledTimes(1));
      const initialFocusSeq = result.current.position?.focusSeq;

      act(() => {
        watchSuccess?.({
          coords: { latitude: 48.9375, longitude: 2.359, accuracy: 8 },
          timestamp: Date.now(),
        } as GeolocationPosition);
      });

      expect(result.current.position?.latitude).toBe(48.9375);
      expect(result.current.position?.focusSeq).toBe(initialFocusSeq);

      unmount();
      expect(clearWatch).toHaveBeenCalledWith(77);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
