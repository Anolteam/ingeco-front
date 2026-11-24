import { apiClient } from './apiClient';
import type { CreateFavoriDTO, FavoriRead, TypeEntiteFavori } from '../types/favori';
import type { ApiResponse } from '../types/project';

function buildFavorisEndpoint(typeEntite?: TypeEntiteFavori | ''): string {
  if (!typeEntite) {
    return '/favoris';
  }
  const params = new URLSearchParams({ type_entite: typeEntite });
  return `/favoris?${params.toString()}`;
}

export const favoriService = {
  async list(token: string, typeEntite?: TypeEntiteFavori | ''): Promise<FavoriRead[]> {
    const res = await apiClient<ApiResponse<FavoriRead[]>>(buildFavorisEndpoint(typeEntite), {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return res.data;
  },

  async create(token: string, dto: CreateFavoriDTO): Promise<FavoriRead> {
    const res = await apiClient<ApiResponse<FavoriRead>>('/favoris', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(dto),
    });
    return res.data;
  },

  async remove(token: string, idFavori: number): Promise<void> {
    await apiClient<ApiResponse<null>>(`/favoris/${idFavori}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  },
};
