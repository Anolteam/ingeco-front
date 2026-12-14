import { useCallback, useEffect, useRef, useState } from 'react';
import { mobiliteService } from '../services/mobiliteService';
import type { UserGeoPosition } from '../types/mobilite';

export type UserLocationStatus =
  | 'idle'
  | 'locating'
  | 'ready'
  | 'denied'
  | 'unsupported'
  | 'error';

const LOCATION_STORAGE_KEY = 'ingeco:user-location';
const LOCATION_CACHE_TTL_MS = 30 * 60 * 1000;

function readCachedLocation(): UserGeoPosition | null {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return null;
    const raw = window.sessionStorage.getItem(LOCATION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<UserGeoPosition> & { source?: string };
    if (parsed.source === 'network') {
      window.sessionStorage.removeItem(LOCATION_STORAGE_KEY);
      return null;
    }
    if (
      typeof parsed.latitude !== 'number' ||
      typeof parsed.longitude !== 'number' ||
      typeof parsed.address !== 'string' ||
      typeof parsed.updatedAt !== 'number'
    ) {
      return null;
    }
    if (Date.now() - parsed.updatedAt > LOCATION_CACHE_TTL_MS) {
      window.sessionStorage.removeItem(LOCATION_STORAGE_KEY);
      return null;
    }
    return {
      latitude: parsed.latitude,
      longitude: parsed.longitude,
      address: parsed.address,
      commune: parsed.commune,
      accuracy: parsed.accuracy,
      focusSeq: typeof parsed.focusSeq === 'number' ? parsed.focusSeq : 1,
      updatedAt: parsed.updatedAt,
    };
  } catch {
    return null;
  }
}

function writeCachedLocation(pos: UserGeoPosition): void {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return;
    window.sessionStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(pos));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function hasGeolocationApi(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    'geolocation' in navigator &&
    typeof navigator.geolocation?.getCurrentPosition === 'function'
  );
}

function requestBrowserPosition(highAccuracy: boolean): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: highAccuracy,
      timeout: highAccuracy ? 15000 : 10000,
      maximumAge: highAccuracy ? 60000 : 600000,
    });
  });
}

function formatDeviceError(code: number | undefined): {
  status: UserLocationStatus;
  message: string;
} {
  if (code === 1) {
    return {
      status: 'denied',
      message:
        'Accès à la localisation refusé par le navigateur. Autorisez la position dans les paramètres du site.',
    };
  }
  if (code === 2) {
    return {
      status: 'error',
      message:
        "Impossible d'obtenir la position de l'appareil. Vérifiez que la localisation système (Windows / appareil) est activée.",
    };
  }
  return {
    status: 'error',
    message:
      'Délai de localisation de l’appareil dépassé. Cliquez sur « Me localiser » pour réessayer.',
  };
}

export interface UseUserLocationOptions {
  autoLocate?: boolean;
}

export function useUserLocation(options: UseUserLocationOptions = {}) {
  const { autoLocate = true } = options;
  const initialCached = readCachedLocation();
  const [position, setPosition] = useState<UserGeoPosition | null>(initialCached);
  const [status, setStatus] = useState<UserLocationStatus>(() => {
    if (initialCached) return 'ready';
    if (!hasGeolocationApi()) return 'unsupported';
    return 'idle';
  });
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);
  const requestSeqRef = useRef(0);
  const focusSeqRef = useRef(initialCached?.focusSeq ?? 0);
  const inFlightLocateRef = useRef<Promise<UserGeoPosition | null> | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const clearLocation = useCallback(() => {
    requestSeqRef.current += 1;
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        window.sessionStorage.removeItem(LOCATION_STORAGE_KEY);
      }
    } catch {
      // Ignore storage access errors
    }
    setPosition(null);
    setError(null);
    setStatus(hasGeolocationApi() ? 'idle' : 'unsupported');
  }, []);

  const locate = useCallback((): Promise<UserGeoPosition | null> => {
    if (inFlightLocateRef.current) {
      return inFlightLocateRef.current;
    }

    const runLocate = async (): Promise<UserGeoPosition | null> => {
      if (!hasGeolocationApi()) {
        setStatus('unsupported');
        setError('La géolocalisation n’est pas prise en charge par votre navigateur.');
        return null;
      }

      if (typeof window !== 'undefined' && window.isSecureContext === false) {
        setStatus('error');
        setError('La géolocalisation de l’appareil nécessite HTTPS ou localhost.');
        return null;
      }

      const requestId = ++requestSeqRef.current;
      setStatus('locating');
      setError(null);

      let geoPos: GeolocationPosition;
      try {
        geoPos = await requestBrowserPosition(false);
      } catch (firstErr: unknown) {
        const firstCode = (firstErr as GeolocationPositionError | undefined)?.code;
        if (firstCode === 1) {
          if (mountedRef.current && requestId === requestSeqRef.current) {
            const mapped = formatDeviceError(1);
            setStatus(mapped.status);
            setError(mapped.message);
          }
          return null;
        }

        try {
          geoPos = await requestBrowserPosition(true);
        } catch (retryErr: unknown) {
          if (mountedRef.current && requestId === requestSeqRef.current) {
            const retryCode = (retryErr as GeolocationPositionError | undefined)?.code;
            const mapped = formatDeviceError(retryCode);
            setStatus(mapped.status);
            setError(mapped.message);
          }
          return null;
        }
      }

      if (!mountedRef.current || requestId !== requestSeqRef.current) {
        return null;
      }

      const { latitude, longitude, accuracy } = geoPos.coords;
      const timestamp = Date.now();
      const focusSeq = ++focusSeqRef.current;
      const fallbackAddress = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;

      // Display the device's blue dot and center immediately without waiting for reverse geocoding
      const immediatePos: UserGeoPosition = {
        latitude,
        longitude,
        address: fallbackAddress,
        accuracy,
        focusSeq,
        updatedAt: timestamp,
      };
      writeCachedLocation(immediatePos);
      setPosition(immediatePos);
      setStatus('ready');
      setError(null);

      let resolvedAddress = fallbackAddress;
      let commune: string | undefined;
      try {
        const suggestion = await mobiliteService.reverseGeocode(latitude, longitude);
        if (suggestion.label) {
          resolvedAddress = suggestion.label;
          commune = suggestion.commune;
        }
      } catch {
        // Keep formatted coordinates when reverse geocoding fails
      }

      if (!mountedRef.current || requestId !== requestSeqRef.current) {
        return immediatePos;
      }

      if (resolvedAddress !== fallbackAddress || commune) {
        const enrichedPos: UserGeoPosition = {
          latitude,
          longitude,
          address: resolvedAddress,
          commune,
          accuracy,
          focusSeq,
          updatedAt: timestamp,
        };
        writeCachedLocation(enrichedPos);
        setPosition(enrichedPos);
        return enrichedPos;
      }

      return immediatePos;
    };

    const promise = runLocate().finally(() => {
      if (inFlightLocateRef.current === promise) {
        inFlightLocateRef.current = null;
      }
    });
    inFlightLocateRef.current = promise;
    return promise;
  }, []);

  useEffect(() => {
    if (!autoLocate || initialCached || !hasGeolocationApi()) return;
    if (position || status !== 'idle') return;
    void locate();
    // Run auto-locate when permitted and no fresh cached position exists
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoLocate]);

  useEffect(() => {
    if (
      status !== 'ready' ||
      !hasGeolocationApi() ||
      typeof navigator.geolocation.watchPosition !== 'function'
    ) {
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (geoPos) => {
        if (!mountedRef.current) return;
        const { latitude, longitude, accuracy } = geoPos.coords;
        setPosition((prev) => {
          if (
            prev &&
            Math.abs(prev.latitude - latitude) < 0.00005 &&
            Math.abs(prev.longitude - longitude) < 0.00005
          ) {
            return prev;
          }
          const nextPos: UserGeoPosition = {
            latitude,
            longitude,
            address: prev?.address ?? `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
            commune: prev?.commune,
            accuracy,
            focusSeq: prev?.focusSeq ?? focusSeqRef.current,
            updatedAt: prev?.updatedAt ?? Date.now(),
          };
          writeCachedLocation(nextPos);
          return nextPos;
        });
      },
      () => {
        // Keep last valid device fix if background GPS refinement briefly drops
      },
      {
        enableHighAccuracy: true,
        timeout: 20000,
        maximumAge: 30000,
      },
    );

    return () => {
      if (typeof navigator.geolocation.clearWatch === 'function') {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, [status]);

  useEffect(() => {
    if (
      typeof navigator === 'undefined' ||
      !navigator.permissions ||
      typeof navigator.permissions.query !== 'function'
    ) {
      return;
    }

    let cancelled = false;
    let permStatus: PermissionStatus | null = null;
    const handlePermChange = () => {
      if (!cancelled && autoLocate && permStatus?.state === 'granted') {
        void locate();
      }
    };

    void navigator.permissions
      .query({ name: 'geolocation' })
      .then((res) => {
        if (cancelled) return;
        permStatus = res;
        permStatus.onchange = handlePermChange;
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      if (permStatus) {
        permStatus.onchange = null;
      }
    };
  }, [autoLocate, locate]);

  return {
    position,
    defaultAddress: position?.address ?? '',
    status,
    error,
    locate,
    clearLocation,
    clearError,
  };
}
