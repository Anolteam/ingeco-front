import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from './apiClient';
import { evenementService } from './evenementService';
import { makeEvenement } from '../test/agendaFixtures';

vi.mock('./apiClient', () => ({ apiClient: vi.fn() }));

const mockedClient = vi.mocked(apiClient);
const auth = { Authorization: 'Bearer jwt' };

describe('evenementService', () => {
  beforeEach(() => mockedClient.mockReset());

  it('lists events with and without filters', async () => {
    const evenement = makeEvenement();
    mockedClient.mockResolvedValue({ success: true, data: [evenement] });

    await expect(evenementService.getAll()).resolves.toEqual([evenement]);
    expect(mockedClient).toHaveBeenLastCalledWith('/evenements');

    await evenementService.getAll({
      type_evenement: 'culture',
      date_min: '2026-12-01',
      search: 'ciné',
      a_venir: true,
    });
    expect(mockedClient).toHaveBeenLastCalledWith(
      '/evenements?type_evenement=culture&date_min=2026-12-01&search=cin%C3%A9&a_venir=true',
    );

    await evenementService.getAll({ search: '', a_venir: false });
    expect(mockedClient).toHaveBeenLastCalledWith('/evenements');
  });

  it('gets, creates, updates and deletes events with the bearer token', async () => {
    const evenement = makeEvenement();
    mockedClient.mockResolvedValue({ success: true, data: evenement });
    const dto = {
      titre: 'Forum',
      type_evenement: 'emploi' as const,
      date_debut: '2026-12-10T10:00:00',
      lieu: 'Bobigny',
    };

    await expect(evenementService.getById(1)).resolves.toEqual(evenement);
    expect(mockedClient).toHaveBeenLastCalledWith('/evenements/1');

    await evenementService.create(dto, 'jwt');
    expect(mockedClient).toHaveBeenLastCalledWith('/evenements', {
      method: 'POST',
      headers: auth,
      body: JSON.stringify(dto),
    });

    await evenementService.update(1, { lieu: 'Pantin' }, 'jwt');
    expect(mockedClient).toHaveBeenLastCalledWith('/evenements/1', {
      method: 'PATCH',
      headers: auth,
      body: JSON.stringify({ lieu: 'Pantin' }),
    });

    await evenementService.delete(1, 'jwt');
    expect(mockedClient).toHaveBeenLastCalledWith('/evenements/1', {
      method: 'DELETE',
      headers: auth,
    });
  });

  it('handles registrations', async () => {
    const inscription = {
      id_inscription: 9,
      id_evenement: 1,
      id_utilisateur: 2,
      date_inscription: '2026-12-01T09:00:00',
      statut_inscription: 'confirmee' as const,
    };
    mockedClient.mockResolvedValue({ success: true, data: [inscription] });
    await expect(evenementService.getMyInscriptions('jwt')).resolves.toEqual([inscription]);
    expect(mockedClient).toHaveBeenLastCalledWith('/evenements/inscriptions', { headers: auth });

    mockedClient.mockResolvedValue({ success: true, data: inscription });
    await expect(evenementService.register(1, 'jwt')).resolves.toEqual(inscription);
    expect(mockedClient).toHaveBeenLastCalledWith('/evenements/1/inscription', {
      method: 'POST',
      headers: auth,
    });

    await evenementService.cancelRegistration(1, 'jwt');
    expect(mockedClient).toHaveBeenLastCalledWith('/evenements/1/inscription', {
      method: 'DELETE',
      headers: auth,
    });
  });
});
