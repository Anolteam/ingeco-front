import { apiClient } from './apiClient';
import type { ApiResponse } from '../types/project';
import type {
  CreateEvenementDTO,
  Evenement,
  EvenementFilters,
  Inscription,
  UpdateEvenementDTO,
} from '../types/agenda';

function authHeaders(token: string): HeadersInit {
  return { Authorization: `Bearer ${token}` };
}

function buildEvenementsEndpoint(filters?: EvenementFilters): string {
  const params = new URLSearchParams();
  Object.entries(filters ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== '' && value !== false) {
      params.set(key, String(value));
    }
  });
  const query = params.toString();
  return query ? `/evenements?${query}` : '/evenements';
}

export const evenementService = {
  async getAll(filters?: EvenementFilters): Promise<Evenement[]> {
    const res = await apiClient<ApiResponse<Evenement[]>>(buildEvenementsEndpoint(filters));
    return res.data;
  },

  async getById(id: number): Promise<Evenement> {
    const res = await apiClient<ApiResponse<Evenement>>(`/evenements/${id}`);
    return res.data;
  },

  async create(data: CreateEvenementDTO, token: string): Promise<Evenement> {
    const res = await apiClient<ApiResponse<Evenement>>('/evenements', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(data),
    });
    return res.data;
  },

  async update(id: number, data: UpdateEvenementDTO, token: string): Promise<Evenement> {
    const res = await apiClient<ApiResponse<Evenement>>(`/evenements/${id}`, {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify(data),
    });
    return res.data;
  },

  async delete(id: number, token: string): Promise<void> {
    await apiClient<ApiResponse<null>>(`/evenements/${id}`, {
      method: 'DELETE',
      headers: authHeaders(token),
    });
  },

  async getMyInscriptions(token: string): Promise<Inscription[]> {
    const res = await apiClient<ApiResponse<Inscription[]>>('/evenements/inscriptions', {
      headers: authHeaders(token),
    });
    return res.data;
  },

  async register(id: number, token: string): Promise<Inscription> {
    const res = await apiClient<ApiResponse<Inscription>>(`/evenements/${id}/inscription`, {
      method: 'POST',
      headers: authHeaders(token),
    });
    return res.data;
  },

  async cancelRegistration(id: number, token: string): Promise<Inscription> {
    const res = await apiClient<ApiResponse<Inscription>>(`/evenements/${id}/inscription`, {
      method: 'DELETE',
      headers: authHeaders(token),
    });
    return res.data;
  },
};
