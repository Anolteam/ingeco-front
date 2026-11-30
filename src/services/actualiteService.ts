import { apiClient } from './apiClient';
import type { ApiResponse } from '../types/project';
import type { Actualite, ActualiteFilters, CreateActualiteDTO } from '../types/agenda';

function buildActualitesEndpoint(filters?: ActualiteFilters): string {
  const params = new URLSearchParams();
  if (filters?.categorie) {
    params.set('categorie', filters.categorie);
  }
  if (filters?.search) {
    params.set('search', filters.search);
  }
  const query = params.toString();
  return query ? `/actualites?${query}` : '/actualites';
}

export const actualiteService = {
  async getAll(filters?: ActualiteFilters): Promise<Actualite[]> {
    const res = await apiClient<ApiResponse<Actualite[]>>(buildActualitesEndpoint(filters));
    return res.data;
  },

  async create(data: CreateActualiteDTO, token: string): Promise<Actualite> {
    const res = await apiClient<ApiResponse<Actualite>>('/actualites', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(data),
    });
    return res.data;
  },

  async delete(id: number, token: string): Promise<void> {
    await apiClient<ApiResponse<null>>(`/actualites/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
  },
};
