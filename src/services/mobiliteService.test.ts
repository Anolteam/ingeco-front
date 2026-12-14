import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from './apiClient';
import { mobiliteService } from './mobiliteService';
import {
  mockBon,
  mockChauffeurProfil,
  mockDiagnostic,
  mockDispositifs,
  mockItineraire,
  mockPoints,
  mockTrajetConfirme,
  mockTrajetEnAttente,
} from '../test/mobiliteFixtures';

vi.mock('./apiClient', () => ({ API_BASE_URL: '/api/v1', apiClient: vi.fn() }));

const mockedApiClient = vi.mocked(apiClient);

describe('mobiliteService', () => {
  beforeEach(() => {
    mockedApiClient.mockReset();
  });

  it('fetches mobility points and devices with query filters', async () => {
    mockedApiClient.mockResolvedValueOnce({ success: true, data: mockPoints });
    const points = await mobiliteService.getPoints({
      categorie: 'velo_partage',
      accessible_pmr: true,
      search: 'Saint-Denis',
    });
    expect(points).toEqual(mockPoints);
    expect(mockedApiClient).toHaveBeenCalledWith(
      '/mobilite/points?categorie=velo_partage&accessible_pmr=true&search=Saint-Denis',
    );

    mockedApiClient.mockResolvedValueOnce({ success: true, data: mockDispositifs });
    const dispositifs = await mobiliteService.getDispositifs({ type_dispositif: 'aide_permis' });
    expect(dispositifs).toEqual(mockDispositifs);
    expect(mockedApiClient).toHaveBeenCalledWith('/mobilite/dispositifs?type_dispositif=aide_permis');
  });

  it('creates points, devices, and evaluates diagnostics with optional auth token', async () => {
    mockedApiClient.mockResolvedValueOnce({ success: true, data: mockPoints[0] });
    await mobiliteService.createPoint(
      {
        nom: 'Gare RER D',
        categorie: 'transport_commun',
        description: 'Pôle',
        adresse: 'Place du Caquet',
        commune: 'Saint-Denis',
        code_postal: '93200',
        latitude: 48.9355,
        longitude: 2.3458,
        accessible_pmr: true,
      },
      'tok-part',
    );
    expect(mockedApiClient).toHaveBeenLastCalledWith(
      '/mobilite/points',
      expect.objectContaining({
        method: 'POST',
        headers: { Authorization: 'Bearer tok-part' },
      }),
    );

    mockedApiClient.mockResolvedValueOnce({ success: true, data: mockDispositifs[0] });
    await mobiliteService.createDispositif(
      {
        titre: 'Navigo',
        type_dispositif: 'aide_transport',
        organisme: 'IDFM',
        description: 'Aide',
        criteres_eligibilite: 'RSA',
        montant_aide: '75%',
        etapes_demande: ['Étape 1'],
        communes_couvertes: ['93'],
      },
      'tok-part',
    );

    mockedApiClient.mockResolvedValueOnce({ success: true, data: mockDiagnostic });
    await mobiliteService.evaluateDiagnostic(
      {
        adresse_depart: 'Saint-Denis',
        adresse_destination_formation: 'Villepinte',
        intitule_formation: 'CAP',
        horaires_decales: true,
        permis_b: false,
        vehicule_personnel: false,
        besoin_pmr: false,
        statut_insertion: 'jeune_16_25',
      },
      null,
    );
    expect(mockedApiClient).toHaveBeenLastCalledWith(
      '/mobilite/diagnostics',
      expect.objectContaining({ method: 'POST', headers: undefined }),
    );

    mockedApiClient.mockResolvedValueOnce({ success: true, data: [mockDiagnostic] });
    const diags = await mobiliteService.getMyDiagnostics('tok-u');
    expect(diags).toEqual([mockDiagnostic]);
  });

  it('calls route calculation, vouchers, usager rides, and chauffeur endpoints', async () => {
    mockedApiClient.mockResolvedValueOnce({ success: true, data: mockItineraire });
    const route = await mobiliteService.calculateRoute('Saint-Denis', 'Bobigny');
    expect(route.distance_km).toBe(8.45);

    mockedApiClient.mockResolvedValueOnce({ success: true, data: [mockBon] });
    expect(await mobiliteService.getMyBons('tok-u')).toEqual([mockBon]);

    mockedApiClient.mockResolvedValueOnce({ success: true, data: mockTrajetEnAttente });
    await mobiliteService.createTrajet(
      {
        adresse_depart: 'Saint-Denis',
        adresse_arrivee: 'Bobigny',
        date_heure_depart: '2026-12-05T09:30:00',
        besoin_pmr: true,
        code_bon: 'BON-93-001-8E',
      },
      'tok-u',
    );

    mockedApiClient.mockResolvedValueOnce({ success: true, data: [mockTrajetEnAttente] });
    expect(await mobiliteService.getMyTrajets('tok-u')).toEqual([mockTrajetEnAttente]);

    mockedApiClient.mockResolvedValueOnce({ success: true, data: mockTrajetEnAttente });
    await mobiliteService.cancelTrajet(12, 'tok-u');

    mockedApiClient.mockResolvedValueOnce({ success: true, data: mockTrajetEnAttente });
    await mobiliteService.rateTrajet(12, 5, 'tok-u');

    mockedApiClient.mockResolvedValueOnce({ success: true, data: mockChauffeurProfil });
    expect(await mobiliteService.getChauffeurProfil('tok-c')).toEqual(mockChauffeurProfil);

    mockedApiClient.mockResolvedValueOnce({ success: true, data: mockChauffeurProfil });
    await mobiliteService.updateChauffeurProfil(
      {
        num_permis: '93-PERM-001',
        num_carte_vtc: null,
        en_insertion: true,
        zone_intervention: '93',
        vehicule: {
          immatriculation: 'FG-123-AB',
          marque: 'Renault',
          modele: 'Kangoo',
          capacite: 4,
          adapte_pmr: true,
        },
      },
      'tok-c',
    );

    mockedApiClient.mockResolvedValueOnce({ success: true, data: mockChauffeurProfil });
    await mobiliteService.setDisponibilite('disponible', 'tok-c');

    mockedApiClient.mockResolvedValueOnce({ success: true, data: [mockTrajetConfirme] });
    expect(
      await mobiliteService.getChauffeurCourses('tok-c', {
        date_depart: '2026-12-05',
        statut: 'en_attente',
      }),
    ).toEqual([mockTrajetConfirme]);
    expect(mockedApiClient).toHaveBeenLastCalledWith(
      '/mobilite/chauffeur/courses?date_depart=2026-12-05&statut=en_attente',
      { headers: { Authorization: 'Bearer tok-c' } },
    );

    mockedApiClient.mockResolvedValueOnce({ success: true, data: [mockTrajetEnAttente] });
    expect(
      await mobiliteService.getAdminTrajets('tok-adm', { date_depart: '2026-12-05' }),
    ).toEqual([mockTrajetEnAttente]);
    expect(mockedApiClient).toHaveBeenLastCalledWith(
      '/mobilite/admin/trajets?date_depart=2026-12-05',
      { headers: { Authorization: 'Bearer tok-adm' } },
    );

    mockedApiClient.mockResolvedValueOnce({ success: true, data: mockBon });
    await mobiliteService.createBon(
      {
        id_usager: 1,
        montant_charge: 10,
        date_expiration: '2027-03-01',
        nom_structure: 'INGECO 93',
      },
      'tok-adm',
    );
    expect(mockedApiClient).toHaveBeenLastCalledWith(
      '/mobilite/bons',
      expect.objectContaining({ method: 'POST' }),
    );

    mockedApiClient.mockResolvedValueOnce({ success: true, data: mockTrajetConfirme });
    await mobiliteService.acceptCourse(12, 'tok-c');
    mockedApiClient.mockResolvedValueOnce({ success: true, data: null });
    await mobiliteService.refuseCourse(12, 'tok-c');
    mockedApiClient.mockResolvedValueOnce({ success: true, data: mockTrajetConfirme });
    await mobiliteService.startCourse(12, 'tok-c');
    mockedApiClient.mockResolvedValueOnce({ success: true, data: mockTrajetConfirme });
    await mobiliteService.finishCourse(12, 'tok-c');

    mockedApiClient.mockResolvedValueOnce({ success: true, data: mockItineraire });
    const resolved = await mobiliteService.getTrajetItineraire(mockTrajetEnAttente, 'tok-c');
    expect(resolved).toEqual(mockItineraire);
    expect(mockedApiClient).toHaveBeenLastCalledWith('/mobilite/trajets/12/itineraire', {
      headers: { Authorization: 'Bearer tok-c' },
    });

    const mockSuggestions = [
      {
        label: '3 Esplanade Jean Moulin, 93000 Bobigny',
        commune: 'Bobigny',
        code_postal: '93000',
        latitude: 48.9086,
        longitude: 2.4452,
        contexte: '93, Seine-Saint-Denis',
        source: 'ban',
      },
    ];
    mockedApiClient.mockResolvedValueOnce({ success: true, data: mockSuggestions });
    const suggestions = await mobiliteService.suggestAddresses('Bobigny', 6);
    expect(suggestions).toEqual(mockSuggestions);
    expect(mockedApiClient).toHaveBeenLastCalledWith('/mobilite/adresses?q=Bobigny&limit=6');
  });

  it('auto-provisions default driver profile when null or when API rejects missing profile', async () => {
    mockedApiClient
      .mockResolvedValueOnce({ success: true, data: null })
      .mockResolvedValueOnce({ success: true, data: mockChauffeurProfil });

    const autoProfil = await mobiliteService.getChauffeurProfil('tok-c');
    expect(autoProfil).toEqual(mockChauffeurProfil);
    expect(mockedApiClient).toHaveBeenNthCalledWith(
      2,
      '/mobilite/chauffeur/profil',
      expect.objectContaining({ method: 'PUT' }),
    );

    mockedApiClient.mockReset();
    mockedApiClient
      .mockRejectedValueOnce(
        new Error(
          "Vous devez avoir un profil complet et être en service ('disponible') pour accepter une course.",
        ),
      )
      .mockResolvedValueOnce({ success: true, data: mockChauffeurProfil })
      .mockResolvedValueOnce({ success: true, data: mockChauffeurProfil })
      .mockResolvedValueOnce({ success: true, data: mockTrajetConfirme });

    const accepted = await mobiliteService.acceptCourse(12, 'tok-c');
    expect(accepted).toEqual(mockTrajetConfirme);

    mockedApiClient.mockReset();
    mockedApiClient
      .mockRejectedValueOnce(
        new Error(
          "Complétez d'abord votre profil chauffeur et véhicule avant de changer de statut.",
        ),
      )
      .mockResolvedValueOnce({ success: true, data: mockChauffeurProfil })
      .mockResolvedValueOnce({
        success: true,
        data: { ...mockChauffeurProfil, statut_activite: 'hors_service' },
      });

    const toggled = await mobiliteService.setDisponibilite('hors_service', 'tok-c');
    expect(toggled.statut_activite).toBe('hors_service');
  });

  it('supports reverseGeocode, live ride tracking snapshot, position push, and SSE URL', async () => {
    mockedApiClient.mockResolvedValueOnce({
      success: true,
      data: {
        label: '12 Rue de la République, 93200 Saint-Denis',
        commune: 'Saint-Denis',
        code_postal: '93200',
        latitude: 48.9362,
        longitude: 2.3574,
        contexte: '93, Seine-Saint-Denis, Île-de-France',
        source: 'ban',
      },
    });
    const addr = await mobiliteService.reverseGeocode(48.9362, 2.3574);
    expect(addr.commune).toBe('Saint-Denis');
    expect(mockedApiClient).toHaveBeenLastCalledWith(
      '/mobilite/adresses/reverse?lat=48.9362&lon=2.3574',
    );

    const liveSnap = {
      id_trajet: 12,
      statut_trajet: 'en_cours',
      latitude: 48.922,
      longitude: 2.401,
      distance_restante_km: 3.1,
      eta_minutes: 8,
      progression_pct: 60,
      source_position: 'gps_chauffeur',
      updated_at: '2026-12-13T12:00:00Z',
    };
    mockedApiClient.mockResolvedValueOnce({ success: true, data: liveSnap });
    const suivi = await mobiliteService.getTrajetSuivi(12, 'tok-u');
    expect(suivi.progression_pct).toBe(60);

    mockedApiClient.mockResolvedValueOnce({ success: true, data: liveSnap });
    await mobiliteService.updateTrajetPosition(
      12,
      { latitude: 48.922, longitude: 2.401, speed_kmh: 32 },
      'tok-c',
    );
    expect(mockedApiClient).toHaveBeenLastCalledWith(
      '/mobilite/trajets/12/position',
      expect.objectContaining({
        method: 'POST',
        headers: { Authorization: 'Bearer tok-c' },
      }),
    );

    expect(mobiliteService.getTrajetSuiviStreamUrl(12)).toBe(
      '/api/v1/mobilite/trajets/12/suivi/stream',
    );
  });

  it('supports POI proposals, moderation endpoints, and clearing driver GPS position', async () => {
    mockedApiClient
      .mockResolvedValueOnce({ success: true, data: mockPoints[0] })
      .mockResolvedValueOnce({ success: true, data: [mockPoints[0]] })
      .mockResolvedValueOnce({ success: true, data: [mockPoints[0]] })
      .mockResolvedValueOnce({ success: true, data: mockPoints[0] })
      .mockResolvedValueOnce({ success: true, data: null })
      .mockResolvedValueOnce({
        success: true,
        data: {
          id_trajet: 12,
          statut_trajet: 'en_cours',
          latitude: 48.92,
          longitude: 2.4,
          distance_restante_km: 3,
          eta_minutes: 8,
          progression_pct: 60,
          source_position: 'estimation',
          updated_at: '2026-12-13T12:00:00Z',
        },
      });

    await mobiliteService.proposePoint(
      {
        nom: 'Abri vélo',
        categorie: 'velo_partage',
        adresse: 'Place de la Mairie',
        commune: 'Bobigny',
        code_postal: '93000',
      },
      'tok-u',
    );
    await mobiliteService.getMyProposedPoints('tok-u');
    await mobiliteService.getPointsForModeration('tok-mod', 'en_attente');
    await mobiliteService.moderatePoint(
      1,
      { statut_validation: 'valide', motif_moderation: 'OK' },
      'tok-mod',
    );
    await mobiliteService.deletePoint(1, 'tok-mod');
    const cleared = await mobiliteService.clearTrajetPosition(12, 'tok-c');
    expect(cleared.source_position).toBe('estimation');
    expect(mockedApiClient).toHaveBeenLastCalledWith('/mobilite/chauffeur/courses/12/position', {
      method: 'DELETE',
      headers: { Authorization: 'Bearer tok-c' },
    });
  });
});
