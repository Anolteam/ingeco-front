import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from './apiClient';
import { favoriService } from './favoriService';
import type { FavoriRead } from '../types/favori';

vi.mock('./apiClient', () => ({ apiClient: vi.fn() }));

const mockedClient = vi.mocked(apiClient);

const sampleFavori: FavoriRead = {
  id_favori: 5,
  id_utilisateur: 10,
  type_entite: 'emploi',
  id_entite: 2,
  date_ajout: '2026-12-02T10:00:00',
};

describe('favoriService', () => {
  beforeEach(() => {
    mockedClient.mockReset();
  });

  it('lists favoris with optional entity filter', async () => {
    mockedClient.mockResolvedValue({ success: true, data: [sampleFavori] });

    await expect(favoriService.list('jwt-token')).resolves.toEqual([sampleFavori]);
    expect(mockedClient).toHaveBeenCalledWith('/favoris', {
      headers: { Authorization: 'Bearer jwt-token' },
    });

    await favoriService.list('jwt-token', 'emploi');
    expect(mockedClient).toHaveBeenCalledWith('/favoris?type_entite=emploi', {
      headers: { Authorization: 'Bearer jwt-token' },
    });
  });

  it('adds and removes favoris', async () => {
    mockedClient.mockResolvedValueOnce({ success: true, data: sampleFavori });
    await expect(
      favoriService.add({ type_entite: 'emploi', id_entite: 2 }, 'jwt-token'),
    ).resolves.toEqual(sampleFavori);
    expect(mockedClient).toHaveBeenCalledWith('/favoris', {
      method: 'POST',
      headers: { Authorization: 'Bearer jwt-token' },
      body: JSON.stringify({ type_entite: 'emploi', id_entite: 2 }),
    });

    mockedClient.mockResolvedValueOnce({ success: true, data: null });
    await expect(favoriService.remove(5, 'jwt-token')).resolves.toBeUndefined();
    expect(mockedClient).toHaveBeenCalledWith('/favoris/5', {
      method: 'DELETE',
      headers: { Authorization: 'Bearer jwt-token' },
    });
  });
});
