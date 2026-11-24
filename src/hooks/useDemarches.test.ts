import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { demarcheService } from '../services/demarcheService';
import type { DemarcheRead } from '../types/demarche';
import { useDemarches } from './useDemarches';

vi.mock('../services/demarcheService', () => ({
  demarcheService: {
    list: vi.fn(),
    create: vi.fn(),
    updateStatus: vi.fn(),
  },
}));

const makeDemarche = (
  id: number,
  type_demarche: DemarcheRead['type_demarche'] = 'candidature_emploi',
  statut_demarche: DemarcheRead['statut_demarche'] = 'en_attente',
): DemarcheRead => ({
  id_demarche: id,
  id_utilisateur: 1,
  type_demarche,
  reference_id: id * 10,
  statut_demarche,
  date_mise_a_jour: '2026-11-24T12:00:00Z',
});

const service = vi.mocked(demarcheService);

describe('useDemarches', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('does not fetch and keeps empty list when token is null', () => {
    const { result } = renderHook(() => useDemarches(null));

    expect(result.current.demarches).toEqual([]);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
    expect(service.list).not.toHaveBeenCalled();
  });

  it('fetches démarches on token mount, applies/clears filters, and resets when token becomes null', async () => {
    service.list.mockResolvedValue([makeDemarche(1)]);

    const { result, rerender } = renderHook(({ token }) => useDemarches(token), {
      initialProps: { token: 'jwt-token' as string | null },
    });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(service.list).toHaveBeenCalledWith('jwt-token', undefined);
    expect(result.current.demarches).toEqual([makeDemarche(1)]);

    act(() => {
      result.current.setFilters({
        type_demarche: 'candidature_emploi',
        statut_demarche: 'en_cours',
      });
    });

    await waitFor(() =>
      expect(service.list).toHaveBeenCalledWith('jwt-token', {
        type_demarche: 'candidature_emploi',
        statut_demarche: 'en_cours',
      }),
    );

    act(() => {
      result.current.clearFilters();
    });
    await waitFor(() => expect(result.current.filters).toEqual({}));

    act(() => {
      result.current.setFilters({ type_demarche: 'demande_depannage' });
    });
    await waitFor(() =>
      expect(service.list).toHaveBeenCalledWith('jwt-token', {
        type_demarche: 'demande_depannage',
      }),
    );

    rerender({ token: null });
    await waitFor(() => expect(result.current.demarches).toEqual([]));
    expect(result.current.filters).toEqual({});
    expect(result.current.error).toBeNull();
    expect(result.current.loading).toBe(false);
  });

  it('captures fetch errors with Error and fallback messages', async () => {
    service.list.mockRejectedValueOnce(new Error('Backend down'));

    const { result } = renderHook(() => useDemarches('jwt-token'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe('Backend down');

    service.list.mockRejectedValueOnce('unknown');
    await act(async () => {
      await result.current.refresh();
    });
    expect(result.current.error).toBe('Impossible de charger les démarches');
  });

  it('captures initial fetch non-Error rejection fallback message', async () => {
    service.list.mockRejectedValueOnce('offline');

    const { result } = renderHook(() => useDemarches('jwt-token'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe('Impossible de charger les démarches');
  });

  it('refresh reloads démarches when authenticated and clears when token is null', async () => {
    const { result: unauthResult } = renderHook(() => useDemarches(null));
    await act(async () => {
      await unauthResult.current.refresh();
    });
    expect(service.list).not.toHaveBeenCalled();

    service.list.mockResolvedValueOnce([]).mockResolvedValueOnce([makeDemarche(3)]);

    const { result } = renderHook(() => useDemarches('jwt-token'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.refresh();
    });
    expect(result.current.demarches).toEqual([makeDemarche(3)]);
  });

  it('createDemarche updates list respecting active filters and handles errors', async () => {
    const { result: unauthResult } = renderHook(() => useDemarches(null));
    await act(async () => {
      await expect(
        unauthResult.current.createDemarche({ type_demarche: 'candidature_emploi' }),
      ).rejects.toThrow('Authentification requise');
    });
    expect(unauthResult.current.error).toBe('Authentification requise');

    service.list.mockResolvedValue([makeDemarche(1)]);
    service.create.mockResolvedValueOnce(makeDemarche(2));

    const { result } = renderHook(() => useDemarches('jwt-token'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.createDemarche({
        type_demarche: 'candidature_emploi',
        reference_id: 20,
      });
    });
    expect(result.current.demarches.map((d) => d.id_demarche)).toEqual([2, 1]);

    // When active filters exclude the created type/status, list stays unchanged
    service.list.mockResolvedValueOnce([makeDemarche(9, 'reservation_espace', 'en_cours')]);
    act(() => {
      result.current.setFilters({
        type_demarche: 'reservation_espace',
        statut_demarche: 'en_cours',
      });
    });
    await waitFor(() =>
      expect(service.list).toHaveBeenCalledWith('jwt-token', {
        type_demarche: 'reservation_espace',
        statut_demarche: 'en_cours',
      }),
    );

    service.create.mockResolvedValueOnce(makeDemarche(10, 'candidature_emploi', 'en_attente'));
    await act(async () => {
      await result.current.createDemarche({ type_demarche: 'candidature_emploi' });
    });
    expect(result.current.demarches.map((d) => d.id_demarche)).toEqual([9]);

    service.create.mockRejectedValueOnce(new Error('Invalid payload'));
    await act(async () => {
      await expect(
        result.current.createDemarche({ type_demarche: 'reservation_espace' }),
      ).rejects.toThrow('Invalid payload');
    });
    expect(result.current.error).toBe('Invalid payload');

    service.create.mockRejectedValueOnce('unknown');
    await act(async () => {
      await expect(
        result.current.createDemarche({ type_demarche: 'reservation_espace' }),
      ).rejects.toBe('unknown');
    });
    expect(result.current.error).toBe('Impossible de créer la démarche');
  });

  it('updateDemarcheStatus updates status, handles filtered removal, and handles errors', async () => {
    const { result: unauthResult } = renderHook(() => useDemarches(null));
    await act(async () => {
      await expect(
        unauthResult.current.updateDemarcheStatus(1, { statut_demarche: 'en_cours' }),
      ).rejects.toThrow('Authentification requise');
    });

    service.list.mockResolvedValue([makeDemarche(1), makeDemarche(2)]);
    const updated1 = makeDemarche(1, 'candidature_emploi', 'en_cours');
    service.updateStatus.mockResolvedValueOnce(updated1);

    const { result } = renderHook(() => useDemarches('jwt-token'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.updateDemarcheStatus(1, { statut_demarche: 'en_cours' });
    });
    expect(result.current.demarches[0].statut_demarche).toBe('en_cours');

    // When filtering by statut_demarche, changing status away removes item from filtered list
    service.list.mockResolvedValueOnce([makeDemarche(2, 'candidature_emploi', 'en_attente')]);
    act(() => {
      result.current.setFilters({ statut_demarche: 'en_attente' });
    });
    await waitFor(() =>
      expect(service.list).toHaveBeenCalledWith('jwt-token', { statut_demarche: 'en_attente' }),
    );

    service.updateStatus.mockResolvedValueOnce(makeDemarche(2, 'candidature_emploi', 'terminee'));
    await act(async () => {
      await result.current.updateDemarcheStatus(2, { statut_demarche: 'terminee' });
    });
    expect(result.current.demarches).toEqual([]);

    service.updateStatus.mockRejectedValueOnce(new Error('Forbidden'));
    await act(async () => {
      await expect(
        result.current.updateDemarcheStatus(2, { statut_demarche: 'validee' }),
      ).rejects.toThrow('Forbidden');
    });
    expect(result.current.error).toBe('Forbidden');

    service.updateStatus.mockRejectedValueOnce('unknown');
    await act(async () => {
      await expect(
        result.current.updateDemarcheStatus(2, { statut_demarche: 'validee' }),
      ).rejects.toBe('unknown');
    });
    expect(result.current.error).toBe('Impossible de mettre à jour la démarche');
  });

  it('ignores stale fetch results after unmount', async () => {
    let resolvePending!: (value: DemarcheRead[]) => void;
    service.list.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolvePending = resolve;
        }),
    );

    const { result, unmount } = renderHook(() => useDemarches('jwt-token'));
    unmount();

    await act(async () => {
      resolvePending([makeDemarche(1)]);
    });
    expect(result.current.demarches).toEqual([]);
  });
});
