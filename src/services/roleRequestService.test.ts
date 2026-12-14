import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from './apiClient';
import { roleRequestService } from './roleRequestService';

vi.mock('./apiClient', () => ({
  apiClient: vi.fn(),
}));

const mockedApiClient = vi.mocked(apiClient);

describe('roleRequestService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('submits, lists own requests, lists all requests, and records decisions', async () => {
    const sample = { id_demande: 1, role_souhaite: 'chauffeur', statut: 'en_attente' };
    mockedApiClient
      .mockResolvedValueOnce({ data: sample })
      .mockResolvedValueOnce({ data: [sample] })
      .mockResolvedValueOnce({ data: [sample] })
      .mockResolvedValueOnce({ data: [sample] })
      .mockResolvedValueOnce({ data: { ...sample, statut: 'approuvee' } });

    const created = await roleRequestService.submit('tok-u', {
      role_souhaite: 'chauffeur',
      motivation: 'Accompagner les habitants en Seine-Saint-Denis.',
      offre_proposee: 'Disponible tous les matins.',
    });
    expect(created).toEqual(sample);
    expect(mockedApiClient).toHaveBeenNthCalledWith(
      1,
      '/role-requests',
      expect.objectContaining({
        method: 'POST',
        headers: { Authorization: 'Bearer tok-u' },
      }),
    );

    const mine = await roleRequestService.listMine('tok-u');
    expect(mine).toEqual([sample]);
    expect(mockedApiClient).toHaveBeenNthCalledWith(2, '/role-requests/me', {
      headers: { Authorization: 'Bearer tok-u' },
    });

    await roleRequestService.listAll('tok-mod');
    expect(mockedApiClient).toHaveBeenNthCalledWith(3, '/role-requests', {
      headers: { Authorization: 'Bearer tok-mod' },
    });

    await roleRequestService.listAll('tok-mod', 'en_attente');
    expect(mockedApiClient).toHaveBeenNthCalledWith(4, '/role-requests?statut=en_attente', {
      headers: { Authorization: 'Bearer tok-mod' },
    });

    const decided = await roleRequestService.decide('tok-mod', 1, {
      statut: 'approuvee',
      commentaire_moderation: 'Validé',
    });
    expect(decided).toEqual({ ...sample, statut: 'approuvee' });
    expect(mockedApiClient).toHaveBeenNthCalledWith(
      5,
      '/role-requests/1/decision',
      expect.objectContaining({
        method: 'PATCH',
        headers: { Authorization: 'Bearer tok-mod' },
      }),
    );
  });
});
