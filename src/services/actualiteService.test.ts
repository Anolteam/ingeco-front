import { beforeEach, describe, expect, it, vi } from 'vitest';
import { actualiteService } from './actualiteService';
import { apiClient } from './apiClient';
import { makeActualite } from '../test/agendaFixtures';

vi.mock('./apiClient', () => ({ apiClient: vi.fn() }));

const mockedClient = vi.mocked(apiClient);

describe('actualiteService', () => {
  beforeEach(() => mockedClient.mockReset());

  it('lists news with optional filters', async () => {
    const actualite = makeActualite();
    mockedClient.mockResolvedValue({ success: true, data: [actualite] });

    await expect(actualiteService.getAll()).resolves.toEqual([actualite]);
    expect(mockedClient).toHaveBeenLastCalledWith('/actualites');

    await actualiteService.getAll({ categorie: 'article', search: 'mobilité' });
    expect(mockedClient).toHaveBeenLastCalledWith(
      '/actualites?categorie=article&search=mobilit%C3%A9',
    );
  });

  it('creates and deletes news with the bearer token', async () => {
    mockedClient.mockResolvedValue({ success: true, data: makeActualite() });
    const dto = { titre: 'Titre', contenu: 'Texte' };

    await actualiteService.create(dto, 'jwt');
    expect(mockedClient).toHaveBeenLastCalledWith('/actualites', {
      method: 'POST',
      headers: { Authorization: 'Bearer jwt' },
      body: JSON.stringify(dto),
    });

    await actualiteService.delete(3, 'jwt');
    expect(mockedClient).toHaveBeenLastCalledWith('/actualites/3', {
      method: 'DELETE',
      headers: { Authorization: 'Bearer jwt' },
    });
  });
});
