import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mobiliteService } from '../services/mobiliteService';
import { mockDiagnostic, mockDispositifs, mockPoints } from '../test/mobiliteFixtures';
import { useMobiliteCatalog } from './useMobiliteCatalog';

vi.mock('../services/mobiliteService', () => ({
  mobiliteService: {
    getPoints: vi.fn(),
    createPoint: vi.fn(),
    getDispositifs: vi.fn(),
    createDispositif: vi.fn(),
    evaluateDiagnostic: vi.fn(),
    getMyDiagnostics: vi.fn(),
    getMyProposedPoints: vi.fn(),
    proposePoint: vi.fn(),
  },
}));

const mockedService = vi.mocked(mobiliteService);

describe('useMobiliteCatalog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedService.getPoints.mockResolvedValue(mockPoints);
    mockedService.getDispositifs.mockResolvedValue(mockDispositifs);
    mockedService.getMyDiagnostics.mockResolvedValue([mockDiagnostic]);
    mockedService.getMyProposedPoints.mockResolvedValue([]);
  });

  it('loads points, dispositifs, and user diagnostics when authenticated', async () => {
    const { result } = renderHook(() => useMobiliteCatalog('tok-u'));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.points).toEqual(mockPoints);
    expect(result.current.dispositifs).toEqual(mockDispositifs);
    expect(result.current.myDiagnostics).toEqual([mockDiagnostic]);
    expect(result.current.error).toBeNull();
  });

  it('evaluates a diagnostic and handles catalog creation and errors', async () => {
    mockedService.evaluateDiagnostic.mockResolvedValueOnce(mockDiagnostic);
    mockedService.createPoint.mockResolvedValueOnce(mockPoints[0]);
    mockedService.createDispositif.mockResolvedValueOnce(mockDispositifs[0]);

    const { result } = renderHook(() => useMobiliteCatalog('tok-p'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.runDiagnostic({
        adresse_depart: 'Saint-Denis',
        adresse_destination_formation: 'Villepinte',
        intitule_formation: 'CAP Logistique',
        horaires_decales: true,
        permis_b: false,
        vehicule_personnel: false,
        besoin_pmr: false,
        statut_insertion: 'jeune_16_25',
      });
    });
    expect(result.current.latestDiagnostic).toEqual(mockDiagnostic);

    await act(async () => {
      await result.current.addPoint({
        nom: 'Gare RER D',
        categorie: 'transport_commun',
        description: 'Pôle',
        adresse: 'Place du Caquet',
        commune: 'Saint-Denis',
        code_postal: '93200',
        latitude: 48.9355,
        longitude: 2.3458,
        accessible_pmr: true,
      });
      await result.current.addDispositif({
        titre: 'Navigo',
        type_dispositif: 'aide_transport',
        organisme: 'IDFM',
        description: 'Aide',
        criteres_eligibilite: 'RSA',
        montant_aide: '75%',
        etapes_demande: ['Étape 1'],
        communes_couvertes: ['93'],
      });
    });
    expect(result.current.successMessage).toBeTruthy();

    mockedService.evaluateDiagnostic.mockRejectedValueOnce(new Error('Calcul impossible'));
    await act(async () => {
      await expect(
        result.current.runDiagnostic({
          adresse_depart: 'A',
          adresse_destination_formation: 'B',
          intitule_formation: 'CAP',
          horaires_decales: false,
          permis_b: false,
          vehicule_personnel: false,
          besoin_pmr: false,
          statut_insertion: 'autre',
        }),
      ).rejects.toThrow('Calcul impossible');
    });
    expect(result.current.error).toBe('Calcul impossible');

    mockedService.proposePoint.mockResolvedValueOnce({
      ...mockPoints[0],
      id_point: 55,
      statut_validation: 'en_attente',
    });
    await act(async () => {
      await result.current.proposePoint({
        nom: 'Abri vélo',
        categorie: 'velo_partage',
        adresse: 'Place Mairie',
        commune: 'Bobigny',
        code_postal: '93000',
      });
    });
    expect(result.current.myProposedPoints[0]?.id_point).toBe(55);

    act(() => {
      result.current.clearFeedback();
    });
    expect(result.current.successMessage).toBeNull();
  });
});
