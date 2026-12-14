import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { demarcheService } from '../services/demarcheService';
import { useDemarches } from './useDemarches';

vi.mock('../services/demarcheService', () => ({
  demarcheService: {
    list: vi.fn(),
    create: vi.fn(),
    updateStatus: vi.fn(),
  },
}));

const mockedService = vi.mocked(demarcheService);

describe('useDemarches', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.sessionStorage.clear();
  });

  it('stores local demarches in sessionStorage for visitors without token', async () => {
    const { result } = renderHook(() => useDemarches(null));

    expect(result.current.demarches).toEqual([]);

    await act(async () => {
      const created = await result.current.submitDemarche(
        'demande_depannage',
        'Courses solidaires — Bobigny',
      );
      expect(created.statut_demarche).toBe('en_attente');
      expect(created.label).toBe('Courses solidaires — Bobigny');
    });

    expect(mockedService.create).not.toHaveBeenCalled();
    expect(result.current.demarches).toHaveLength(1);
  });

  it('loads and submits remote demarches when authenticated', async () => {
    mockedService.list.mockResolvedValue([
      {
        id_demarche: 1,
        id_utilisateur: 10,
        type_demarche: 'candidature_emploi',
        reference_id: 7,
        statut_demarche: 'en_cours',
        date_mise_a_jour: '2026-12-01T09:00:00',
      },
    ]);
    mockedService.create.mockResolvedValue({
      id_demarche: 2,
      id_utilisateur: 10,
      type_demarche: 'preinscription_formation',
      reference_id: 3,
      statut_demarche: 'en_attente',
      date_mise_a_jour: '2026-12-02T11:00:00',
    });

    const { result } = renderHook(() => useDemarches('jwt-token'));

    await waitFor(() => {
      expect(result.current.demarches).toHaveLength(1);
    });

    await act(async () => {
      await result.current.submitDemarche('preinscription_formation', 'CAP Logistique', 3);
    });

    expect(mockedService.create).toHaveBeenCalledWith(
      { type_demarche: 'preinscription_formation', reference_id: 3 },
      'jwt-token',
    );
    expect(result.current.demarches).toHaveLength(2);
    expect(result.current.demarches[0].label).toBe('CAP Logistique');
  });
});
