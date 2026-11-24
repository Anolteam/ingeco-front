import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from './apiClient';
import { favoriService } from './favoriService';
import type { FavoriRead } from '../types/favori';

vi.mock('./apiClient', () => ({ apiClient: vi.fn() }));

const sampleFavori: FavoriRead = {
  id_favori: 12,
  id_utilisateur: 1,
  type_entite: 'emploi',
  id_entite: 5,
  date_ajout: '2026-11-24T10:00:00Z',
};

const mockedClient = vi.mocked(apiClient);

describe('favoriService', () => {
  beforeEach(() => {
    mockedClient.mockReset();
  });

  it('list fetches /favoris with Bearer token when no type filter is provided', async () => {
    mockedClient.mockResolvedValue({ success: true, data: [sampleFavori] });

    await expect(favoriService.list('jwt-token')).resolves.toEqual([sampleFavori]);
    expect(mockedClient).toHaveBeenCalledWith('/favoris', {
      headers: { Authorization: 'Bearer jwt-token' },
    });
  });

  it('list omits type_entite query param when filter is empty string', async () => {
    mockedClient.mockResolvedValue({ success: true, data: [sampleFavori] });

    await favoriService.list('jwt-token', '');
    expect(mockedClient).toHaveBeenCalledWith('/favoris', {
      headers: { Authorization: 'Bearer jwt-token' },
    });
  });

  it('list appends type_entite query param when filter is provided', async () => {
    mockedClient.mockResolvedValue({ success: true, data: [sampleFavori] });

    await favoriService.list('jwt-token', 'guide_pratique');
    expect(mockedClient).toHaveBeenCalledWith('/favoris?type_entite=guide_pratique', {
      headers: { Authorization: 'Bearer jwt-token' },
    });
  });

  it('create sends POST with Bearer token and returns FavoriRead', async () => {
    mockedClient.mockResolvedValue({ success: true, data: sampleFavori });

    const dto = { type_entite: 'emploi' as const, id_entite: 5 };

    await expect(favoriService.create('jwt-token', dto)).resolves.toEqual(sampleFavori);
    expect(mockedClient).toHaveBeenCalledWith('/favoris', {
      method: 'POST',
      headers: { Authorization: 'Bearer jwt-token' },
      body: JSON.stringify(dto),
    });
  });

  it('remove sends DELETE with Bearer token', async () => {
    mockedClient.mockResolvedValue({ success: true, data: null });

    await expect(favoriService.remove('jwt-token', 12)).resolves.toBeUndefined();
    expect(mockedClient).toHaveBeenCalledWith('/favoris/12', {
      method: 'DELETE',
      headers: { Authorization: 'Bearer jwt-token' },
    });
  });
});
