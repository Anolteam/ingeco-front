import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useActualites } from './useActualites';
import { actualiteService } from '../services/actualiteService';
import { makeActualite } from '../test/agendaFixtures';

vi.mock('../services/actualiteService', () => ({
  actualiteService: { getAll: vi.fn(), create: vi.fn(), delete: vi.fn() },
}));

const mocked = vi.mocked(actualiteService);

describe('useActualites', () => {
  beforeEach(() => vi.resetAllMocks());

  it('loads, creates and deletes news', async () => {
    const first = makeActualite();
    const created = makeActualite({ id_actualite: 2, titre: 'Nouveau' });
    mocked.getAll.mockResolvedValue([first]);
    mocked.create.mockResolvedValue(created);
    mocked.delete.mockResolvedValue(undefined);

    const { result } = renderHook(() => useActualites('jwt'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.actualites).toEqual([first]);

    await act(() => result.current.addActualite({ titre: 'Nouveau', contenu: 'Texte' }));
    expect(result.current.actualites.map((a) => a.id_actualite)).toEqual([2, 1]);

    await act(() => result.current.removeActualite(1));
    expect(result.current.actualites.map((a) => a.id_actualite)).toEqual([2]);
  });

  it('exposes errors and ignores writes without token', async () => {
    mocked.getAll.mockRejectedValueOnce(new Error('API down'));
    const { result } = renderHook(() => useActualites(null));
    await waitFor(() => expect(result.current.error).toBe('API down'));

    await act(() => result.current.addActualite({ titre: 'x', contenu: 'y' }));
    await act(() => result.current.removeActualite(1));
    expect(mocked.create).not.toHaveBeenCalled();
    expect(mocked.delete).not.toHaveBeenCalled();
  });

  it('reports create and delete failures', async () => {
    mocked.getAll.mockResolvedValue([]);
    mocked.create.mockRejectedValue('boom');
    mocked.delete.mockRejectedValue(new Error('Interdit'));
    const { result } = renderHook(() => useActualites('jwt'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await expect(result.current.addActualite({ titre: 'x', contenu: 'y' })).rejects.toBe('boom');
    });
    expect(result.current.error).toBe("Impossible de publier l'actualité");

    await act(() => result.current.removeActualite(1));
    expect(result.current.error).toBe('Interdit');

    mocked.getAll.mockRejectedValueOnce('oops');
    await act(() => result.current.refresh());
    expect(result.current.error).toBe('Impossible de charger les actualités');
  });
});
