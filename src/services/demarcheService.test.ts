import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from './apiClient';
import { demarcheService } from './demarcheService';
import type { DemarcheRead } from '../types/demarche';

vi.mock('./apiClient', () => ({ apiClient: vi.fn() }));

const sampleDemarche: DemarcheRead = {
  id_demarche: 7,
  id_utilisateur: 1,
  type_demarche: 'candidature_emploi',
  reference_id: 14,
  statut_demarche: 'en_attente',
  date_mise_a_jour: '2026-11-24T11:30:00Z',
};

const mockedClient = vi.mocked(apiClient);

describe('demarcheService', () => {
  beforeEach(() => {
    mockedClient.mockReset();
  });

  it('list fetches /demarches with Bearer token when no filters are passed', async () => {
    mockedClient.mockResolvedValue({ success: true, data: [sampleDemarche] });

    await expect(demarcheService.list('jwt-token')).resolves.toEqual([sampleDemarche]);
    expect(mockedClient).toHaveBeenCalledWith('/demarches', {
      headers: { Authorization: 'Bearer jwt-token' },
    });
  });

  it('list omits empty filter values and builds query parameters when filters are set', async () => {
    mockedClient.mockResolvedValue({ success: true, data: [sampleDemarche] });

    await demarcheService.list('jwt-token', { type_demarche: '', statut_demarche: '' });
    expect(mockedClient).toHaveBeenLastCalledWith('/demarches', {
      headers: { Authorization: 'Bearer jwt-token' },
    });

    await demarcheService.list('jwt-token', {
      type_demarche: 'candidature_emploi',
      statut_demarche: 'en_cours',
    });
    expect(mockedClient).toHaveBeenLastCalledWith(
      '/demarches?type_demarche=candidature_emploi&statut_demarche=en_cours',
      {
        headers: { Authorization: 'Bearer jwt-token' },
      },
    );
  });

  it('getById fetches /demarches/:id with Bearer token', async () => {
    mockedClient.mockResolvedValue({ success: true, data: sampleDemarche });

    await expect(demarcheService.getById('jwt-token', 7)).resolves.toEqual(sampleDemarche);
    expect(mockedClient).toHaveBeenCalledWith('/demarches/7', {
      headers: { Authorization: 'Bearer jwt-token' },
    });
  });

  it('create sends POST with Bearer token and returns DemarcheRead', async () => {
    mockedClient.mockResolvedValue({ success: true, data: sampleDemarche });

    const dto = { type_demarche: 'candidature_emploi' as const, reference_id: 14 };

    await expect(demarcheService.create('jwt-token', dto)).resolves.toEqual(sampleDemarche);
    expect(mockedClient).toHaveBeenCalledWith('/demarches', {
      method: 'POST',
      headers: { Authorization: 'Bearer jwt-token' },
      body: JSON.stringify(dto),
    });
  });

  it('updateStatus sends PATCH with Bearer token and returns updated DemarcheRead', async () => {
    const updated: DemarcheRead = { ...sampleDemarche, statut_demarche: 'en_cours' };
    mockedClient.mockResolvedValue({ success: true, data: updated });

    await expect(
      demarcheService.updateStatus('jwt-token', 7, { statut_demarche: 'en_cours' }),
    ).resolves.toEqual(updated);

    expect(mockedClient).toHaveBeenCalledWith('/demarches/7', {
      method: 'PATCH',
      headers: { Authorization: 'Bearer jwt-token' },
      body: JSON.stringify({ statut_demarche: 'en_cours' }),
    });
  });
});
