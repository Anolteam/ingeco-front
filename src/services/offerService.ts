import { apiClient } from './apiClient';
import type {
  CreateOfferDTO,
  Offer,
  OfferFilters,
  UpdateOfferDTO,
} from '../types/offer';
import type { ApiResponse } from '../types/project';

function buildOffersEndpoint(filters?: OfferFilters): string {
  if (!filters) {
    return '/offers';
  }
  const params = new URLSearchParams();
  if (filters.type_contrat) {
    params.set('type_contrat', filters.type_contrat);
  }
  if (filters.localisation) {
    params.set('localisation', filters.localisation);
  }
  if (filters.search) {
    params.set('search', filters.search);
  }
  const query = params.toString();
  return query ? `/offers?${query}` : '/offers';
}

export const offerService = {
  async getAll(filters?: OfferFilters): Promise<Offer[]> {
    const res = await apiClient<ApiResponse<Offer[]>>(buildOffersEndpoint(filters));
    return res.data;
  },

  async getById(id: number): Promise<Offer> {
    const res = await apiClient<ApiResponse<Offer>>(`/offers/${id}`);
    return res.data;
  },

  async create(data: CreateOfferDTO, token: string): Promise<Offer> {
    const res = await apiClient<ApiResponse<Offer>>('/offers', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
    return res.data;
  },

  async update(id: number, data: UpdateOfferDTO, token: string): Promise<Offer> {
    const res = await apiClient<ApiResponse<Offer>>(`/offers/${id}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
    return res.data;
  },

  async delete(id: number, token: string): Promise<void> {
    await apiClient<ApiResponse<null>>(`/offers/${id}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  },
};
