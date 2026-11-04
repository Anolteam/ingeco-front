import { apiClient } from './apiClient';
import type { ApiResponse } from '../types/project';
import type { LocationPoint, LocationCategory } from '../types/location';

export async function getLocations(
  category?: LocationCategory | ''
): Promise<LocationPoint[]> {
  const query = category ? `?category=${encodeURIComponent(category)}` : '';
  const response = await apiClient<ApiResponse<LocationPoint[]>>(`/locations${query}`);
  return response.data;
}

export async function getLocation(id: string): Promise<LocationPoint> {
  const response = await apiClient<ApiResponse<LocationPoint>>(`/locations/${id}`);
  return response.data;
}

export const locationService = {
  getAll: getLocations,
  getById: getLocation,
};
