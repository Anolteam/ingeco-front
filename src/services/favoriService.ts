import { apiClient } from './apiClient';
import type { CreateFavoriDTO, FavoriRead, TypeEntiteFavori } from '../types/favori';
import type { ApiResponse } from '../types/project';

export const favoriService = {
  async list(token: string, typeEntite?: TypeEntiteFavori): Promise<FavoriRead[]> {
    const query = typeEntite ? `?type_entite=${encodeURIComponent(typeEntite)}` : '';
    const res = await apiClient<ApiResponse<FavoriRead[]>>(`/favoris${query}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.data;
  },

  async add(dto: CreateFavoriDTO, token: string): Promise<FavoriRead> {
    const res = await apiClient<ApiResponse<FavoriRead>>('/favoris', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(dto),
    });
    return res.data;
  },

  async remove(idFavori: number, token: string): Promise<void> {
    await apiClient<ApiResponse<null>>(`/favoris/${idFavori}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
  },
};
