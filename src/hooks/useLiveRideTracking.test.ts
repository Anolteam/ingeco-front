import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mobiliteService } from '../services/mobiliteService';
import type { TrajetSuiviLive } from '../types/mobilite';
import { useLiveRideTracking } from './useLiveRideTracking';

vi.mock('../services/mobiliteService', () => ({
  mobiliteService: {
    getTrajetSuivi: vi.fn(),
    getTrajetSuiviStreamUrl: vi.fn((id: number) => `/api/v1/mobilite/trajets/${id}/suivi/stream`),
  },
}));

const mockedService = vi.mocked(mobiliteService);

function makeSnapshot(overrides: Partial<TrajetSuiviLive> = {}): TrajetSuiviLive {
  return {
    id_trajet: 12,
    statut_trajet: 'en_cours',
    latitude: 48.922,
    longitude: 2.401,
    heading: 90,
    speed_kmh: 30,
    distance_restante_km: 4.2,
    eta_minutes: 9,
    progression_pct: 52,
    source_position: 'gps_chauffeur',
    updated_at: '2026-12-13T12:00:00Z',
    nom_chauffeur: 'Moussa Diallo',
    vehicule_resume: 'Renault Kangoo',
    ...overrides,
  };
}

function makeSseStreamResponse(frames: string[]): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const frame of frames) {
        controller.enqueue(encoder.encode(frame));
      }
      controller.close();
    },
  });
  return new Response(stream, {
    status: 200,
    headers: { 'Content-Type': 'text/event-stream' },
  });
}

describe('useLiveRideTracking', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('stays idle when disabled or missing token/trajetId', () => {
    const { result } = renderHook(() =>
      useLiveRideTracking({ trajetId: null, token: null, enabled: false }),
    );
    expect(result.current.liveTracking).toBeNull();
    expect(result.current.connectionState).toBe('idle');
    expect(mockedService.getTrajetSuivi).not.toHaveBeenCalled();
  });

  it('loads initial snapshot, consumes SSE frames, and invokes onStatusChange on transition', async () => {
    const initial = makeSnapshot({ statut_trajet: 'confirmee', progression_pct: 15 });
    const moving = makeSnapshot({
      statut_trajet: 'en_cours',
      latitude: 48.918,
      longitude: 2.42,
      progression_pct: 70,
      eta_minutes: 4,
    });
    const completed = makeSnapshot({
      statut_trajet: 'terminee',
      latitude: 48.9086,
      longitude: 2.4452,
      distance_restante_km: 0,
      eta_minutes: 0,
      progression_pct: 100,
    });

    mockedService.getTrajetSuivi.mockResolvedValueOnce(initial);
    const fetchMock = vi.fn().mockResolvedValueOnce(
      makeSseStreamResponse([
        `: heartbeat\n\nevent: position\ndata: ${JSON.stringify(moving)}\n\n`,
        `event: position\ndata: ${JSON.stringify(completed)}\n\n`,
      ]),
    );
    vi.stubGlobal('fetch', fetchMock);

    const onStatusChange = vi.fn();
    const { result } = renderHook(() =>
      useLiveRideTracking({
        trajetId: 12,
        token: 'jwt-token',
        enabled: true,
        onStatusChange,
      }),
    );

    await waitFor(() => expect(result.current.liveTracking?.progression_pct).toBe(100));
    expect(result.current.liveTracking?.statut_trajet).toBe('terminee');
    expect(result.current.connectionState).toBe('idle');
    expect(onStatusChange).toHaveBeenCalledWith('en_cours');
    expect(onStatusChange).toHaveBeenCalledWith('terminee');
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/mobilite/trajets/12/suivi/stream',
      expect.objectContaining({
        headers: {
          Authorization: 'Bearer jwt-token',
          Accept: 'text/event-stream',
        },
      }),
    );
  });

  it('transitions to reconnecting fallback when stream fails and supports refreshNow', async () => {
    const initial = makeSnapshot({ progression_pct: 40 });
    const refreshed = makeSnapshot({ progression_pct: 65 });

    mockedService.getTrajetSuivi
      .mockResolvedValueOnce(initial)
      .mockResolvedValueOnce(refreshed);
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network drop')));

    const { result, unmount } = renderHook(() =>
      useLiveRideTracking({
        trajetId: 12,
        token: 'jwt-token',
        enabled: true,
      }),
    );

    await waitFor(() => expect(result.current.connectionState).toBe('reconnecting'));
    expect(result.current.lastError).toMatch(/network drop/i);

    await act(async () => {
      await result.current.refreshNow();
    });
    expect(result.current.liveTracking?.progression_pct).toBe(65);

    unmount();
  });
});
