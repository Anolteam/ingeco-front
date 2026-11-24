import { apiClient } from './apiClient';
import type { ApiResponse } from '../types/project';
import type {
  Formation, FormationFilters, FormationInput, Preinscription, PreinscriptionInput,
  PreinscriptionAdmin, PreinscriptionFilters, PreinscriptionUpdate,
} from '../types/formation';

const authorization = (token: string) => ({ Authorization: `Bearer ${token}` });

export const formationService = {
  async getAll(filters: FormationFilters = {}): Promise<Formation[]> {
    const params = new URLSearchParams();
    if (filters.categorie) params.set('categorie', filters.categorie);
    if (filters.search?.trim()) params.set('search', filters.search.trim());
    const query = params.toString();
    const res = await apiClient<ApiResponse<Formation[]>>(`/formations${query ? `?${query}` : ''}`);
    return res.data;
  },

  async getById(id: number): Promise<Formation> {
    const res = await apiClient<ApiResponse<Formation>>(`/formations/${id}`);
    return res.data;
  },

  async create(data: FormationInput, token: string): Promise<Formation> {
    const res = await apiClient<ApiResponse<Formation>>('/formations', {
      method: 'POST', headers: authorization(token), body: JSON.stringify(data),
    });
    return res.data;
  },

  async update(id: number, data: Partial<FormationInput>, token: string): Promise<Formation> {
    const res = await apiClient<ApiResponse<Formation>>(`/formations/${id}`, {
      method: 'PATCH', headers: authorization(token), body: JSON.stringify(data),
    });
    return res.data;
  },

  async delete(id: number, token: string): Promise<void> {
    await apiClient<ApiResponse<null>>(`/formations/${id}`, {
      method: 'DELETE', headers: authorization(token),
    });
  },

  async preinscrire(id: number, data: PreinscriptionInput, token: string): Promise<Preinscription> {
    const { nom, prenom, email, telephone, message } = data;
    const res = await apiClient<ApiResponse<Preinscription>>(`/formations/${id}/preinscriptions`, {
      method: 'POST', headers: authorization(token),
      body: JSON.stringify({ nom, prenom, email, telephone, message }),
    });
    return res.data;
  },

  async getPreinscriptions(token: string, filters: PreinscriptionFilters = {}): Promise<PreinscriptionAdmin[]> {
    const params = new URLSearchParams();
    if (filters.formation_id !== undefined) params.set('formation_id', String(filters.formation_id));
    if (filters.statut) params.set('statut', filters.statut);
    const query = params.size ? `?${params}` : '';
    const res = await apiClient<ApiResponse<PreinscriptionAdmin[]>>(`/formations/preinscriptions${query}`, {
      headers: authorization(token),
    });
    return res.data;
  },

  async getMyPreinscription(id: number, token: string): Promise<Preinscription | null> {
    const res = await apiClient<ApiResponse<Preinscription | null>>(`/formations/${id}/ma-preinscription`, {
      headers: authorization(token),
    });
    return res.data;
  },

  async withdrawPreinscription(id: number, token: string): Promise<Preinscription> {
    const res = await apiClient<ApiResponse<Preinscription>>(`/formations/${id}/ma-preinscription`, {
      method: 'DELETE', headers: authorization(token),
    });
    return res.data;
  },

  async updatePreinscription(id: number, data: PreinscriptionUpdate, token: string): Promise<PreinscriptionAdmin> {
    const res = await apiClient<ApiResponse<PreinscriptionAdmin>>(`/formations/preinscriptions/${id}`, {
      method: 'PATCH', headers: authorization(token), body: JSON.stringify(data),
    });
    return res.data;
  },
};
