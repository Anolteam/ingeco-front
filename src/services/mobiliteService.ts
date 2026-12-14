import type { ApiResponse } from '../types/project';
import type {
  AdresseSuggestion,
  BonTransport,
  ChauffeurMobiliteProfil,
  ChauffeurMobiliteProfilUpdateDTO,
  CreateBonTransportDTO,
  CreateDispositifMobiliteDTO,
  CreatePointMobiliteDTO,
  CreateTrajetDTO,
  DiagnosticMobilite,
  DiagnosticMobiliteCreateDTO,
  DispositifMobilite,
  DispositifMobiliteFilters,
  Itineraire,
  PointMobilite,
  PointMobiliteFilters,
  PointModerationDecisionDTO,
  PositionChauffeurUpdateDTO,
  ProposePointMobiliteDTO,
  StatutActiviteChauffeur,
  StatutValidationPoint,
  TrajetFilters,
  TrajetReservation,
  TrajetSuiviLive,
} from '../types/mobilite';
import { API_BASE_URL, apiClient } from './apiClient';
import {
  fetchBrowserAddressSuggestions,
  fetchBrowserReverseGeocode,
  fetchBrowserRoadRoute,
} from './osrmClient';

const DEFAULT_CHAUFFEUR_PROFIL_DTO: ChauffeurMobiliteProfilUpdateDTO = {
  num_permis: 'PERM-93-AUTO',
  num_carte_vtc: null,
  en_insertion: true,
  zone_intervention: 'Seine-Saint-Denis (93)',
  vehicule: {
    immatriculation: 'SOL-093-IN',
    marque: 'Véhicule',
    modele: 'Solidaire INGECO',
    capacite: 4,
    adapte_pmr: true,
  },
};

function isMissingProfilError(err: unknown): boolean {
  return err instanceof Error && /profil complet|compl[eé]tez d'abord votre profil/i.test(err.message);
}

function authHeaders(token: string): HeadersInit {
  return { Authorization: `Bearer ${token}` };
}

function buildQuery(
  path: string,
  filters?: PointMobiliteFilters | DispositifMobiliteFilters | TrajetFilters,
): string {
  const params = new URLSearchParams();
  Object.entries(filters ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== '' && value !== false) {
      params.set(key, String(value));
    }
  });
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

export const mobiliteService = {
  async getPoints(filters?: PointMobiliteFilters): Promise<PointMobilite[]> {
    const res = await apiClient<ApiResponse<PointMobilite[]>>(
      buildQuery('/mobilite/points', filters),
    );
    return res.data;
  },

  async createPoint(data: CreatePointMobiliteDTO, token: string): Promise<PointMobilite> {
    const res = await apiClient<ApiResponse<PointMobilite>>('/mobilite/points', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(data),
    });
    return res.data;
  },

  async proposePoint(data: ProposePointMobiliteDTO, token: string): Promise<PointMobilite> {
    const res = await apiClient<ApiResponse<PointMobilite>>('/mobilite/points/propositions', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(data),
    });
    return res.data;
  },

  async getMyProposedPoints(token: string): Promise<PointMobilite[]> {
    const res = await apiClient<ApiResponse<PointMobilite[]>>(
      '/mobilite/points/mes-propositions',
      {
        headers: authHeaders(token),
      },
    );
    return res.data;
  },

  async getPointsForModeration(
    token: string,
    statut?: StatutValidationPoint,
  ): Promise<PointMobilite[]> {
    const query = statut ? `?statut=${encodeURIComponent(statut)}` : '';
    const res = await apiClient<ApiResponse<PointMobilite[]>>(
      `/mobilite/points/moderation${query}`,
      {
        headers: authHeaders(token),
      },
    );
    return res.data;
  },

  async moderatePoint(
    pointId: number,
    decision: PointModerationDecisionDTO,
    token: string,
  ): Promise<PointMobilite> {
    const res = await apiClient<ApiResponse<PointMobilite>>(
      `/mobilite/points/${pointId}/moderation`,
      {
        method: 'PATCH',
        headers: authHeaders(token),
        body: JSON.stringify(decision),
      },
    );
    return res.data;
  },

  async deletePoint(pointId: number, token: string): Promise<void> {
    await apiClient<ApiResponse<null>>(`/mobilite/points/${pointId}`, {
      method: 'DELETE',
      headers: authHeaders(token),
    });
  },

  async getDispositifs(filters?: DispositifMobiliteFilters): Promise<DispositifMobilite[]> {
    const res = await apiClient<ApiResponse<DispositifMobilite[]>>(
      buildQuery('/mobilite/dispositifs', filters),
    );
    return res.data;
  },

  async createDispositif(
    data: CreateDispositifMobiliteDTO,
    token: string,
  ): Promise<DispositifMobilite> {
    const res = await apiClient<ApiResponse<DispositifMobilite>>('/mobilite/dispositifs', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(data),
    });
    return res.data;
  },

  async evaluateDiagnostic(
    data: DiagnosticMobiliteCreateDTO,
    token?: string | null,
  ): Promise<DiagnosticMobilite> {
    const res = await apiClient<ApiResponse<DiagnosticMobilite>>('/mobilite/diagnostics', {
      method: 'POST',
      headers: token ? authHeaders(token) : undefined,
      body: JSON.stringify(data),
    });
    return res.data;
  },

  async getMyDiagnostics(token: string): Promise<DiagnosticMobilite[]> {
    const res = await apiClient<ApiResponse<DiagnosticMobilite[]>>('/mobilite/diagnostics/me', {
      headers: authHeaders(token),
    });
    return res.data;
  },

  async suggestAddresses(query: string, limit = 8): Promise<AdresseSuggestion[]> {
    const params = new URLSearchParams();
    if (query.trim()) {
      params.set('q', query.trim());
    }
    params.set('limit', String(limit));
    const res = await apiClient<ApiResponse<AdresseSuggestion[]>>(
      `/mobilite/adresses?${params.toString()}`,
    );
    const hasBanHits = res.data.some((item) => item.source === 'ban');
    if (hasBanHits || !query.trim()) {
      return res.data;
    }
    return fetchBrowserAddressSuggestions(query, res.data, limit);
  },

  async reverseGeocode(latitude: number, longitude: number): Promise<AdresseSuggestion> {
    const res = await apiClient<ApiResponse<AdresseSuggestion>>(
      `/mobilite/adresses/reverse?lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}`,
    );
    if (res.data.source === 'ban') {
      return res.data;
    }
    return fetchBrowserReverseGeocode(latitude, longitude, res.data);
  },

  async calculateRoute(adresseDepart: string, adresseArrivee: string): Promise<Itineraire> {
    const res = await apiClient<ApiResponse<Itineraire>>('/mobilite/itineraire', {
      method: 'POST',
      body: JSON.stringify({
        adresse_depart: adresseDepart,
        adresse_arrivee: adresseArrivee,
      }),
    });
    if (res.data.source_calcul === 'osrm' && res.data.geometrie.length > 6) {
      return res.data;
    }
    return fetchBrowserRoadRoute(adresseDepart, adresseArrivee, res.data);
  },

  async getTrajetItineraire(
    trajet: Pick<TrajetReservation, 'id_trajet' | 'adresse_depart' | 'adresse_arrivee' | 'itineraire'>,
    token: string,
  ): Promise<Itineraire> {
    const res = await apiClient<ApiResponse<Itineraire>>(
      `/mobilite/trajets/${trajet.id_trajet}/itineraire`,
      {
        headers: authHeaders(token),
      },
    );
    if (res.data.source_calcul === 'osrm' && res.data.geometrie.length > 6) {
      return res.data;
    }
    return fetchBrowserRoadRoute(trajet.adresse_depart, trajet.adresse_arrivee, res.data);
  },

  async getMyBons(token: string): Promise<BonTransport[]> {
    const res = await apiClient<ApiResponse<BonTransport[]>>('/mobilite/bons/me', {
      headers: authHeaders(token),
    });
    return res.data;
  },

  async createBon(data: CreateBonTransportDTO, token: string): Promise<BonTransport> {
    const res = await apiClient<ApiResponse<BonTransport>>('/mobilite/bons', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(data),
    });
    return res.data;
  },

  async createTrajet(data: CreateTrajetDTO, token: string): Promise<TrajetReservation> {
    const res = await apiClient<ApiResponse<TrajetReservation>>('/mobilite/trajets', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(data),
    });
    return res.data;
  },

  async getMyTrajets(token: string, filters?: TrajetFilters): Promise<TrajetReservation[]> {
    const res = await apiClient<ApiResponse<TrajetReservation[]>>(
      buildQuery('/mobilite/trajets/me', filters),
      {
        headers: authHeaders(token),
      },
    );
    return res.data;
  },

  async cancelTrajet(idTrajet: number, token: string): Promise<TrajetReservation> {
    const res = await apiClient<ApiResponse<TrajetReservation>>(
      `/mobilite/trajets/${idTrajet}/annuler`,
      {
        method: 'POST',
        headers: authHeaders(token),
      },
    );
    return res.data;
  },

  async rateTrajet(
    idTrajet: number,
    noteEvaluation: number,
    token: string,
  ): Promise<TrajetReservation> {
    const res = await apiClient<ApiResponse<TrajetReservation>>(
      `/mobilite/trajets/${idTrajet}/evaluer`,
      {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({ note_evaluation: noteEvaluation }),
      },
    );
    return res.data;
  },

  async getChauffeurProfil(token: string): Promise<ChauffeurMobiliteProfil | null> {
    const res = await apiClient<ApiResponse<ChauffeurMobiliteProfil | null>>(
      '/mobilite/chauffeur/profil',
      {
        headers: authHeaders(token),
      },
    );
    if (res.data === null) {
      return mobiliteService.updateChauffeurProfil(DEFAULT_CHAUFFEUR_PROFIL_DTO, token);
    }
    return res.data;
  },

  async updateChauffeurProfil(
    data: ChauffeurMobiliteProfilUpdateDTO,
    token: string,
  ): Promise<ChauffeurMobiliteProfil> {
    const res = await apiClient<ApiResponse<ChauffeurMobiliteProfil>>(
      '/mobilite/chauffeur/profil',
      {
        method: 'PUT',
        headers: authHeaders(token),
        body: JSON.stringify(data),
      },
    );
    return res.data;
  },

  async setDisponibilite(
    statutActivite: StatutActiviteChauffeur,
    token: string,
  ): Promise<ChauffeurMobiliteProfil> {
    const patch = () =>
      apiClient<ApiResponse<ChauffeurMobiliteProfil>>('/mobilite/chauffeur/disponibilite', {
        method: 'PATCH',
        headers: authHeaders(token),
        body: JSON.stringify({ statut_activite: statutActivite }),
      });
    try {
      return (await patch()).data;
    } catch (err: unknown) {
      if (!isMissingProfilError(err)) throw err;
      await mobiliteService.updateChauffeurProfil(DEFAULT_CHAUFFEUR_PROFIL_DTO, token);
      return (await patch()).data;
    }
  },

  async getChauffeurCourses(token: string, filters?: TrajetFilters): Promise<TrajetReservation[]> {
    const res = await apiClient<ApiResponse<TrajetReservation[]>>(
      buildQuery('/mobilite/chauffeur/courses', filters),
      {
        headers: authHeaders(token),
      },
    );
    return res.data;
  },

  async getAdminTrajets(token: string, filters?: TrajetFilters): Promise<TrajetReservation[]> {
    const res = await apiClient<ApiResponse<TrajetReservation[]>>(
      buildQuery('/mobilite/admin/trajets', filters),
      {
        headers: authHeaders(token),
      },
    );
    return res.data;
  },

  async acceptCourse(idTrajet: number, token: string): Promise<TrajetReservation> {
    const postAccept = () =>
      apiClient<ApiResponse<TrajetReservation>>(`/mobilite/chauffeur/courses/${idTrajet}/accepter`, {
        method: 'POST',
        headers: authHeaders(token),
      });
    try {
      return (await postAccept()).data;
    } catch (err: unknown) {
      if (!isMissingProfilError(err)) throw err;
      await mobiliteService.updateChauffeurProfil(DEFAULT_CHAUFFEUR_PROFIL_DTO, token);
      await mobiliteService.setDisponibilite('disponible', token);
      return (await postAccept()).data;
    }
  },

  async refuseCourse(idTrajet: number, token: string): Promise<void> {
    await apiClient<ApiResponse<null>>(`/mobilite/chauffeur/courses/${idTrajet}/refuser`, {
      method: 'POST',
      headers: authHeaders(token),
    });
  },

  async startCourse(idTrajet: number, token: string): Promise<TrajetReservation> {
    const res = await apiClient<ApiResponse<TrajetReservation>>(
      `/mobilite/chauffeur/courses/${idTrajet}/demarrer`,
      {
        method: 'POST',
        headers: authHeaders(token),
      },
    );
    return res.data;
  },

  async finishCourse(idTrajet: number, token: string): Promise<TrajetReservation> {
    const res = await apiClient<ApiResponse<TrajetReservation>>(
      `/mobilite/chauffeur/courses/${idTrajet}/terminer`,
      {
        method: 'POST',
        headers: authHeaders(token),
      },
    );
    return res.data;
  },

  async getTrajetSuivi(idTrajet: number, token: string): Promise<TrajetSuiviLive> {
    const res = await apiClient<ApiResponse<TrajetSuiviLive>>(
      `/mobilite/trajets/${idTrajet}/suivi`,
      {
        headers: authHeaders(token),
      },
    );
    return res.data;
  },

  async updateTrajetPosition(
    idTrajet: number,
    payload: PositionChauffeurUpdateDTO,
    token: string,
  ): Promise<TrajetSuiviLive> {
    const res = await apiClient<ApiResponse<TrajetSuiviLive>>(
      `/mobilite/trajets/${idTrajet}/position`,
      {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify(payload),
      },
    );
    return res.data;
  },

  async clearTrajetPosition(idTrajet: number, token: string): Promise<TrajetSuiviLive> {
    const res = await apiClient<ApiResponse<TrajetSuiviLive>>(
      `/mobilite/chauffeur/courses/${idTrajet}/position`,
      {
        method: 'DELETE',
        headers: authHeaders(token),
      },
    );
    return res.data;
  },

  getTrajetSuiviStreamUrl(idTrajet: number): string {
    return `${API_BASE_URL}/mobilite/trajets/${idTrajet}/suivi/stream`;
  },
};
