import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { favoriService } from '../services/favoriService';
import { useFavoris } from './useFavoris';

vi.mock('../services/favoriService', () => ({
  favoriService: {
    list: vi.fn(),
    add: vi.fn(),
    remove: vi.fn(),
  },
}));

const mockedService = vi.mocked(favoriService);

describe('useFavoris', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.sessionStorage.clear();
  });

  it('toggles local favoris in sessionStorage when unauthenticated', async () => {
    const { result } = renderHook(() => useFavoris(null));

    expect(result.current.isFavorite('emploi', 12)).toBe(false);

    await act(async () => {
      const added = await result.current.toggleFavorite('emploi', 12);
      expect(added).toBe(true);
    });
    expect(result.current.isFavorite('emploi', 12)).toBe(true);

    await act(async () => {
      const added = await result.current.toggleFavorite('emploi', 12);
      expect(added).toBe(false);
    });
    expect(result.current.isFavorite('emploi', 12)).toBe(false);
  });

  it('syncs favoris with backend when authenticated', async () => {
    mockedService.list.mockResolvedValue([
      {
        id_favori: 1,
        id_utilisateur: 5,
        type_entite: 'emploi',
        id_entite: 9,
        date_ajout: '2026-12-01T10:00:00',
      },
    ]);
    mockedService.add.mockResolvedValue({
      id_favori: 2,
      id_utilisateur: 5,
      type_entite: 'formation',
      id_entite: 3,
      date_ajout: '2026-12-02T10:00:00',
    });
    mockedService.remove.mockResolvedValue(undefined);

    const { result } = renderHook(() => useFavoris('jwt-token'));

    await waitFor(() => {
      expect(result.current.isFavorite('emploi', 9)).toBe(true);
    });

    await act(async () => {
      await result.current.toggleFavorite('formation', 3);
    });
    expect(result.current.isFavorite('formation', 3)).toBe(true);

    await act(async () => {
      await result.current.toggleFavorite('emploi', 9);
    });
    expect(result.current.isFavorite('emploi', 9)).toBe(false);
    expect(mockedService.remove).toHaveBeenCalledWith(1, 'jwt-token');
  });
});
