import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mobiliteService } from '../services/mobiliteService';
import {
  mockAdminUser,
  mockBon,
  mockChauffeurProfil,
  mockChauffeurUser,
  mockItineraire,
  mockTrajetConfirme,
  mockTrajetEnAttente,
  mockTrajetTermine,
  mockUsagerUser,
} from '../test/mobiliteFixtures';
import { useMobiliteTransport } from './useMobiliteTransport';

vi.mock('../services/mobiliteService', () => ({
  mobiliteService: {
    calculateRoute: vi.fn(),
    getTrajetItineraire: vi.fn(),
    getMyBons: vi.fn(),
    createBon: vi.fn(),
    getMyTrajets: vi.fn(),
    createTrajet: vi.fn(),
    cancelTrajet: vi.fn(),
    rateTrajet: vi.fn(),
    getChauffeurProfil: vi.fn(),
    updateChauffeurProfil: vi.fn(),
    setDisponibilite: vi.fn(),
    getChauffeurCourses: vi.fn(),
    getAdminTrajets: vi.fn(),
    acceptCourse: vi.fn(),
    refuseCourse: vi.fn(),
    startCourse: vi.fn(),
    finishCourse: vi.fn(),
  },
}));

const mockedService = vi.mocked(mobiliteService);

describe('useMobiliteTransport', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedService.calculateRoute.mockResolvedValue(mockItineraire);
    mockedService.getMyBons.mockResolvedValue([mockBon]);
    mockedService.getMyTrajets.mockResolvedValue([mockTrajetEnAttente]);
    mockedService.getChauffeurProfil.mockResolvedValue(mockChauffeurProfil);
    mockedService.getChauffeurCourses.mockResolvedValue([mockTrajetConfirme]);
    mockedService.getAdminTrajets.mockResolvedValue([mockTrajetEnAttente, mockTrajetConfirme]);
  });

  it('supports usager route preview, booking, cancellation, and rating', async () => {
    mockedService.createTrajet.mockResolvedValueOnce(mockTrajetEnAttente);
    mockedService.cancelTrajet.mockResolvedValueOnce({
      ...mockTrajetEnAttente,
      statut_trajet: 'annulee',
    });
    mockedService.rateTrajet.mockResolvedValueOnce({
      ...mockTrajetTermine,
      note_evaluation: 5,
    });

    const { result } = renderHook(() => useMobiliteTransport('tok-u', mockUsagerUser));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.bons).toEqual([mockBon]);
    expect(result.current.trajets).toEqual([mockTrajetEnAttente]);

    await act(async () => {
      await result.current.previewRoute('Saint-Denis', 'Bobigny');
    });
    expect(result.current.previewedRoute).toEqual(mockItineraire);

    await act(async () => {
      await result.current.bookTrajet({
        adresse_depart: 'Saint-Denis',
        adresse_arrivee: 'Bobigny',
        date_heure_depart: '2026-12-05T09:30:00',
        besoin_pmr: true,
        code_bon: 'BON-93-001-8E',
      });
    });
    expect(result.current.successMessage).toMatch(/réservation/i);

    await act(async () => {
      await result.current.cancelTrajet(12);
      await result.current.rateTrajet(12, 5);
    });
    expect(result.current.trajets[0].note_evaluation).toBe(5);
  });

  it('supports chauffeur profile update, availability toggle, and course transitions', async () => {
    mockedService.updateChauffeurProfil.mockResolvedValueOnce(mockChauffeurProfil);
    mockedService.setDisponibilite.mockResolvedValueOnce({
      ...mockChauffeurProfil,
      statut_activite: 'hors_service',
    });
    mockedService.acceptCourse.mockResolvedValueOnce(mockTrajetConfirme);
    mockedService.startCourse.mockResolvedValueOnce({
      ...mockTrajetConfirme,
      statut_trajet: 'en_cours',
    });
    mockedService.finishCourse.mockResolvedValueOnce(mockTrajetTermine);
    mockedService.refuseCourse.mockResolvedValueOnce(undefined);

    const { result } = renderHook(() => useMobiliteTransport('tok-c', mockChauffeurUser));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.chauffeurProfil).toEqual(mockChauffeurProfil);
    expect(result.current.courses).toEqual([mockTrajetConfirme]);

    await act(async () => {
      await result.current.saveChauffeurProfil({
        num_permis: '93-PERM-001',
        num_carte_vtc: 'VTC-93-442',
        en_insertion: true,
        zone_intervention: 'Plaine Commune',
        vehicule: {
          immatriculation: 'FG-123-AB',
          marque: 'Renault',
          modele: 'Kangoo E-Tech',
          capacite: 4,
          adapte_pmr: true,
        },
      });
      await result.current.toggleDisponibilite('hors_service');
      await result.current.acceptCourse(12);
      await result.current.startCourse(12);
      await result.current.finishCourse(12);
      await result.current.refuseCourse(12);
    });
    expect(result.current.courses).toEqual([]);
  });

  it('loads driver and admin supervision views for admin accounts and issues vouchers', async () => {
    mockedService.createBon.mockResolvedValueOnce({
      ...mockBon,
      id_bon: 99,
      id_usager: mockAdminUser.id_utilisateur,
      code_bon: 'BON-ADMIN-10E',
    });

    const { result } = renderHook(() => useMobiliteTransport('tok-adm', mockAdminUser));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.courses).toEqual([mockTrajetConfirme]);
    expect(result.current.adminTrajets).toHaveLength(2);

    await act(async () => {
      await result.current.issueBon({
        id_usager: mockAdminUser.id_utilisateur,
        montant_charge: 10,
        date_expiration: '2027-03-01',
        nom_structure: 'INGECO 93',
      });
    });
    expect(result.current.bons.some((b) => b.code_bon === 'BON-ADMIN-10E')).toBe(true);
  });

  it('resolves and caches real OSRM road route for an existing ride', async () => {
    const localCourse = {
      ...mockTrajetEnAttente,
      id_trajet: 22,
      itineraire: {
        ...mockItineraire,
        geometrie: [
          [48.9362, 2.3574],
          [48.9086, 2.4452],
        ] as [number, number][],
        source_calcul: 'estimation_locale' as const,
      },
    };
    const upgradedRoute = {
      ...mockItineraire,
      distance_km: 9.75,
      duree_minutes: 21,
      geometrie: Array.from({ length: 10 }, (_, idx) => [48.9 + idx * 0.002, 2.4 + idx * 0.002]) as [
        number,
        number,
      ][],
      source_calcul: 'osrm' as const,
    };
    mockedService.getChauffeurCourses.mockResolvedValueOnce([localCourse]);
    mockedService.getTrajetItineraire.mockResolvedValueOnce(upgradedRoute);

    const { result } = renderHook(() => useMobiliteTransport('tok-c', mockChauffeurUser));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.resolveCourseRoute(localCourse);
    });

    expect(mockedService.getTrajetItineraire).toHaveBeenCalledWith(localCourse, 'tok-c');
    expect(result.current.courses[0].itineraire.distance_km).toBe(9.75);
    expect(result.current.courses[0].itineraire.source_calcul).toBe('osrm');
  });
});
