import { apiClient } from './apiClient';
import type {
  CreateDemarcheDTO,
  DemarcheFilters,
  DemarcheRead,
  UpdateDemarcheDTO,
} from '../types/demarche';
import type { ApiResponse } from '../types/project';

function buildDemarchesEndpoint(filters?: DemarcheFilters): string {
  if (!filters) {
    return '/demarches';
  }
  const params = new URLSearchParams();
  if (filters.type_demarche) {
    params.set('type_demarche', filters.type_demarche);
  }
  if (filters.statut_demarche) {
    params.set('statut_demarche', filters.statut_demarche);
  }
  const query = params.toString();
  return query ? `/demarches?${query}` : '/demarches';
}

export const demarcheService = {
  async list(token: string, filters?: DemarcheFilters): Promise<DemarcheRead[]> {
    const res = await apiClient<ApiResponse<DemarcheRead[]>>(buildDemarchesEndpoint(filters), {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return res.data;
  },

  async getById(token: string, id: number): Promise<DemarcheRead> {
    const res = await apiClient<ApiResponse<DemarcheRead>>(`/demarches/${id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return res.data;
  },

  async create(token: string, dto: CreateDemarcheDTO): Promise<DemarcheRead> {
    const res = await apiClient<ApiResponse<DemarcheRead>>('/demarches', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(dto),
    });
    return res.data;
  },

  async updateStatus(token: string, id: number, dto: UpdateDemarcheDTO): Promise<DemarcheRead> {
    const res = await apiClient<ApiResponse<DemarcheRead>>(`/demarches/${id}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(dto),
    });
    return res.data;
  },
};
