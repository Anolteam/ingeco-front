import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { favoriService } from '../services/favoriService';
import type { FavoriRead } from '../types/favori';
import { useFavoris } from './useFavoris';

vi.mock('../services/favoriService', () => ({
  favoriService: {
    list: vi.fn(),
    create: vi.fn(),
    remove: vi.fn(),
  },
}));

const makeFavori = (
  id: number,
  type_entite: FavoriRead['type_entite'] = 'emploi',
  id_entite = id * 10,
): FavoriRead => ({
  id_favori: id,
  id_utilisateur: 1,
  type_entite,
  id_entite,
  date_ajout: '2026-11-24T10:00:00Z',
});

const service = vi.mocked(favoriService);

describe('useFavoris', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('does not fetch and keeps empty list when token is null', () => {
    const { result } = renderHook(() => useFavoris(null));

    expect(result.current.favoris).toEqual([]);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
    expect(service.list).not.toHaveBeenCalled();
  });

  it('fetches favorites on token mount and clears state when token becomes null', async () => {
    service.list.mockResolvedValue([makeFavori(1), makeFavori(2, 'formation')]);

    const { result, rerender } = renderHook(({ token }) => useFavoris(token), {
      initialProps: { token: 'jwt-token' as string | null },
    });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(service.list).toHaveBeenCalledWith('jwt-token', undefined);
    expect(result.current.favoris).toHaveLength(2);

    act(() => {
      result.current.setTypeFilter('formation');
    });
    await waitFor(() => expect(service.list).toHaveBeenCalledWith('jwt-token', 'formation'));

    rerender({ token: null });
    await waitFor(() => expect(result.current.favoris).toEqual([]));
    expect(result.current.typeFilter).toBe('');
    expect(result.current.error).toBeNull();
    expect(result.current.loading).toBe(false);
  });

  it('captures fetch errors with Error and fallback messages', async () => {
    service.list.mockRejectedValueOnce(new Error('Service indisponible'));

    const { result } = renderHook(() => useFavoris('jwt-token'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe('Service indisponible');

    service.list.mockRejectedValueOnce('unknown');
    await act(async () => {
      await result.current.refresh();
    });
    expect(result.current.error).toBe('Impossible de charger les favoris');
  });

  it('captures initial fetch non-Error rejection fallback message', async () => {
    service.list.mockRejectedValueOnce('offline');

    const { result } = renderHook(() => useFavoris('jwt-token'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe('Impossible de charger les favoris');
  });

  it('refresh reloads favorites when authenticated and clears when token is null', async () => {
    const { result: unauthResult } = renderHook(() => useFavoris(null));
    await act(async () => {
      await unauthResult.current.refresh();
    });
    expect(service.list).not.toHaveBeenCalled();

    service.list.mockResolvedValueOnce([]).mockResolvedValueOnce([makeFavori(3)]);

    const { result } = renderHook(() => useFavoris('jwt-token'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.refresh();
    });
    expect(result.current.favoris).toEqual([makeFavori(3)]);
  });

  it('addFavori updates list respecting active filter and handles errors', async () => {
    const { result: unauthResult } = renderHook(() => useFavoris(null));
    await act(async () => {
      await expect(
        unauthResult.current.addFavori({ type_entite: 'emploi', id_entite: 5 }),
      ).rejects.toThrow('Authentification requise');
    });
    expect(unauthResult.current.error).toBe('Authentification requise');

    service.list.mockResolvedValue([makeFavori(1, 'emploi')]);
    service.create.mockResolvedValueOnce(makeFavori(2, 'emploi'));

    const { result } = renderHook(() => useFavoris('jwt-token'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.addFavori({ type_entite: 'emploi', id_entite: 20 });
    });
    expect(result.current.favoris.map((f) => f.id_favori)).toEqual([2, 1]);

    // When filtered to 'formation', adding an 'emploi' favori does not pollute the filtered list
    service.list.mockResolvedValueOnce([makeFavori(9, 'formation')]);
    act(() => {
      result.current.setTypeFilter('formation');
    });
    await waitFor(() => expect(service.list).toHaveBeenCalledWith('jwt-token', 'formation'));

    service.create.mockResolvedValueOnce(makeFavori(10, 'emploi'));
    await act(async () => {
      await result.current.addFavori({ type_entite: 'emploi', id_entite: 99 });
    });
    expect(result.current.favoris.map((f) => f.id_favori)).toEqual([9]);

    service.create.mockRejectedValueOnce(new Error('Favorite already exists'));
    await act(async () => {
      await expect(
        result.current.addFavori({ type_entite: 'formation', id_entite: 90 }),
      ).rejects.toThrow('Favorite already exists');
    });
    expect(result.current.error).toBe('Favorite already exists');

    service.create.mockRejectedValueOnce('boom');
    await act(async () => {
      await expect(
        result.current.addFavori({ type_entite: 'formation', id_entite: 91 }),
      ).rejects.toBe('boom');
    });
    expect(result.current.error).toBe("Impossible d'ajouter le favori");
  });

  it('removeFavori deletes favorite and handles errors', async () => {
    const { result: unauthResult } = renderHook(() => useFavoris(null));
    await act(async () => {
      await expect(unauthResult.current.removeFavori(1)).rejects.toThrow(
        'Authentification requise',
      );
    });

    service.list.mockResolvedValue([makeFavori(1), makeFavori(2)]);
    service.remove.mockResolvedValueOnce(undefined);

    const { result } = renderHook(() => useFavoris('jwt-token'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.removeFavori(1);
    });
    expect(service.remove).toHaveBeenCalledWith('jwt-token', 1);
    expect(result.current.favoris.map((f) => f.id_favori)).toEqual([2]);

    service.remove.mockRejectedValueOnce(new Error('Not found'));
    await act(async () => {
      await expect(result.current.removeFavori(2)).rejects.toThrow('Not found');
    });
    expect(result.current.error).toBe('Not found');

    service.remove.mockRejectedValueOnce('unknown');
    await act(async () => {
      await expect(result.current.removeFavori(2)).rejects.toBe('unknown');
    });
    expect(result.current.error).toBe('Impossible de supprimer le favori');
  });

  it('ignores stale fetch results after unmount or token change', async () => {
    let resolvePending!: (value: FavoriRead[]) => void;
    service.list.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolvePending = resolve;
        }),
    );

    const { result, unmount } = renderHook(() => useFavoris('jwt-token'));
    unmount();

    await act(async () => {
      resolvePending([makeFavori(1)]);
    });
    expect(result.current.favoris).toEqual([]);
  });
});
