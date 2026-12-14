import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from './apiClient';
import { demarcheService } from './demarcheService';
import type { DemarcheRead } from '../types/demarche';

vi.mock('./apiClient', () => ({ apiClient: vi.fn() }));

const mockedClient = vi.mocked(apiClient);

const sampleDemarche: DemarcheRead = {
  id_demarche: 1,
  id_utilisateur: 10,
  type_demarche: 'preinscription_formation',
  reference_id: 4,
  statut_demarche: 'en_attente',
  date_mise_a_jour: '2026-12-02T10:00:00',
};

describe('demarcheService', () => {
  beforeEach(() => {
    mockedClient.mockReset();
  });

  it('lists demarches with Bearer token and optional filters', async () => {
    mockedClient.mockResolvedValue({ success: true, data: [sampleDemarche] });

    await expect(demarcheService.list('jwt-token')).resolves.toEqual([sampleDemarche]);
    expect(mockedClient).toHaveBeenCalledWith('/demarches', {
      headers: { Authorization: 'Bearer jwt-token' },
    });

    await demarcheService.list('jwt-token', {
      type_demarche: 'preinscription_formation',
      statut_demarche: 'en_attente',
    });
    expect(mockedClient).toHaveBeenCalledWith(
      '/demarches?type_demarche=preinscription_formation&statut_demarche=en_attente',
      { headers: { Authorization: 'Bearer jwt-token' } },
    );
  });

  it('creates a demarche via POST', async () => {
    mockedClient.mockResolvedValue({ success: true, data: sampleDemarche });

    const created = await demarcheService.create(
      { type_demarche: 'preinscription_formation', reference_id: 4 },
      'jwt-token',
    );
    expect(created).toEqual(sampleDemarche);
    expect(mockedClient).toHaveBeenCalledWith('/demarches', {
      method: 'POST',
      headers: { Authorization: 'Bearer jwt-token' },
      body: JSON.stringify({ type_demarche: 'preinscription_formation', reference_id: 4 }),
    });
  });

  it('updates demarche status via PATCH', async () => {
    const updated = { ...sampleDemarche, statut_demarche: 'validee' as const };
    mockedClient.mockResolvedValue({ success: true, data: updated });

    await expect(demarcheService.updateStatus(1, 'validee', 'jwt-token')).resolves.toEqual(updated);
    expect(mockedClient).toHaveBeenCalledWith('/demarches/1', {
      method: 'PATCH',
      headers: { Authorization: 'Bearer jwt-token' },
      body: JSON.stringify({ statut_demarche: 'validee' }),
    });
  });
});
