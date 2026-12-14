import { useCallback, useEffect, useRef, useState } from 'react';
import { mobiliteService } from '../services/mobiliteService';
import type { LiveConnectionState, StatutTrajet, TrajetSuiviLive } from '../types/mobilite';

export interface UseLiveRideTrackingOptions {
  trajetId: number | null;
  token: string | null;
  enabled: boolean;
  onStatusChange?: (statut: StatutTrajet) => void;
}

const MAX_RECONNECT_ATTEMPTS = 5;
const BASE_RECONNECT_MS = 1000;
const MAX_RECONNECT_MS = 15000;
const POLL_FALLBACK_INTERVAL_MS = 5000;
const TERMINAL_STATUSES = new Set<StatutTrajet>(['terminee', 'annulee']);

function parseSseDataBlock(block: string): TrajetSuiviLive | null {
  const dataLines = block
    .split(/\r?\n/)
    .filter((line) => line.startsWith('data:'))
    .map((line) => line.slice(5).trimStart());
  if (dataLines.length === 0) return null;
  try {
    return JSON.parse(dataLines.join('\n')) as TrajetSuiviLive;
  } catch {
    return null;
  }
}

export function useLiveRideTracking({
  trajetId,
  token,
  enabled,
  onStatusChange,
}: UseLiveRideTrackingOptions) {
  const [liveTracking, setLiveTracking] = useState<TrajetSuiviLive | null>(null);
  const [connectionState, setConnectionState] = useState<LiveConnectionState>('idle');
  const [lastError, setLastError] = useState<string | null>(null);

  const lastStatusRef = useRef<StatutTrajet | null>(null);
  const onStatusChangeRef = useRef(onStatusChange);
  onStatusChangeRef.current = onStatusChange;

  const applySnapshot = useCallback((snapshot: TrajetSuiviLive) => {
    setLiveTracking(snapshot);
    setLastError(null);
    if (
      lastStatusRef.current !== null &&
      lastStatusRef.current !== snapshot.statut_trajet
    ) {
      onStatusChangeRef.current?.(snapshot.statut_trajet);
    }
    lastStatusRef.current = snapshot.statut_trajet;
  }, []);

  const refreshNow = useCallback(async () => {
    if (!token || trajetId === null) return;
    try {
      const snapshot = await mobiliteService.getTrajetSuivi(trajetId, token);
      applySnapshot(snapshot);
    } catch (err: unknown) {
      setLastError(err instanceof Error ? err.message : 'Erreur de suivi en direct');
    }
  }, [trajetId, token, applySnapshot]);

  useEffect(() => {
    if (!enabled || trajetId === null || !token) {
      setLiveTracking(null);
      setConnectionState('idle');
      setLastError(null);
      lastStatusRef.current = null;
      return;
    }

    let cancelled = false;
    let activeController: AbortController | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let pollTimer: ReturnType<typeof setInterval> | null = null;
    let reconnectAttempts = 0;
    lastStatusRef.current = null;

    const clearTimers = () => {
      if (reconnectTimer !== null) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      if (pollTimer !== null) {
        clearInterval(pollTimer);
        pollTimer = null;
      }
    };

    const startPollingFallback = () => {
      if (pollTimer !== null || cancelled) return;
      pollTimer = setInterval(() => {
        if (cancelled) return;
        void mobiliteService
          .getTrajetSuivi(trajetId, token)
          .then((snap) => {
            if (cancelled) return;
            applySnapshot(snap);
            if (TERMINAL_STATUSES.has(snap.statut_trajet)) {
              clearTimers();
              activeController?.abort();
              setConnectionState('idle');
            }
          })
          .catch(() => {});
      }, POLL_FALLBACK_INTERVAL_MS);
    };

    const scheduleReconnect = () => {
      if (cancelled) return;
      if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
        setConnectionState('polling');
        startPollingFallback();
        return;
      }
      const delay = Math.min(
        BASE_RECONNECT_MS * 2 ** reconnectAttempts + Math.random() * 500,
        MAX_RECONNECT_MS,
      );
      reconnectAttempts += 1;
      setConnectionState('reconnecting');
      startPollingFallback();
      reconnectTimer = setTimeout(() => {
        if (!cancelled) {
          void connectStream();
        }
      }, delay);
    };

    const connectStream = async () => {
      if (cancelled) return;
      activeController?.abort();
      const controller = new AbortController();
      activeController = controller;

      try {
        setConnectionState(reconnectAttempts > 0 ? 'reconnecting' : 'connecting');
        const response = await fetch(mobiliteService.getTrajetSuiviStreamUrl(trajetId), {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'text/event-stream',
          },
          signal: controller.signal,
        });

        if (!response.ok || !response.body) {
          throw new Error(`Flux temps réel indisponible (${response.status})`);
        }

        reconnectAttempts = 0;
        if (pollTimer !== null) {
          clearInterval(pollTimer);
          pollTimer = null;
        }
        if (!cancelled) {
          setConnectionState('live');
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (!cancelled) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split(/\r?\n\r?\n/);
          buffer = frames.pop() ?? '';

          for (const frame of frames) {
            const snapshot = parseSseDataBlock(frame);
            if (!snapshot) continue;
            applySnapshot(snapshot);
            if (TERMINAL_STATUSES.has(snapshot.statut_trajet)) {
              clearTimers();
              setConnectionState('idle');
              return;
            }
          }
        }

        if (!cancelled && !controller.signal.aborted) {
          if (lastStatusRef.current && TERMINAL_STATUSES.has(lastStatusRef.current)) {
            setConnectionState('idle');
          } else {
            scheduleReconnect();
          }
        }
      } catch (err: unknown) {
        if (cancelled || controller.signal.aborted) return;
        setLastError(err instanceof Error ? err.message : 'Connexion temps réel interrompue');
        scheduleReconnect();
      }
    };

    void (async () => {
      try {
        setConnectionState('connecting');
        const initial = await mobiliteService.getTrajetSuivi(trajetId, token);
        if (cancelled) return;
        applySnapshot(initial);
        if (TERMINAL_STATUSES.has(initial.statut_trajet)) {
          setConnectionState('idle');
          return;
        }
        await connectStream();
      } catch (err: unknown) {
        if (cancelled) return;
        setLastError(err instanceof Error ? err.message : 'Impossible de démarrer le suivi');
        scheduleReconnect();
      }
    })();

    return () => {
      cancelled = true;
      activeController?.abort();
      clearTimers();
    };
  }, [enabled, trajetId, token, applySnapshot]);

  return {
    liveTracking,
    connectionState,
    lastError,
    refreshNow,
  };
}
