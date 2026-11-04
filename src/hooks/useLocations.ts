import { useState, useEffect, useCallback } from 'react';
import { locationService } from '../services/locationService';
import type { LocationPoint, LocationCategory } from '../types/location';

export interface UseLocationsResult {
  locations: LocationPoint[];
  loading: boolean;
  error: string | null;
  selectedLocation: LocationPoint | null;
  setSelectedLocation: (loc: LocationPoint | null) => void;
  selectedCategory: LocationCategory | '';
  setSelectedCategory: (cat: LocationCategory | '') => void;
  reload: () => Promise<void>;
}

export function useLocations(initialCategory: LocationCategory | '' = ''): UseLocationsResult {
  const [locations, setLocations] = useState<LocationPoint[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<LocationPoint | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<LocationCategory | ''>(initialCategory);

  const fetchLocations = useCallback(async (cat: LocationCategory | '' = selectedCategory) => {
    try {
      setLoading(true);
      setError(null);
      const data = await locationService.getAll(cat);
      setLocations(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch locations';
      setError(msg);
      setLocations([]);
    } finally {
      setLoading(false);
    }
  }, [selectedCategory]);

  useEffect(() => {
    fetchLocations(selectedCategory);
  }, [fetchLocations, selectedCategory]);

  const reload = useCallback(async () => {
    await fetchLocations(selectedCategory);
  }, [fetchLocations, selectedCategory]);

  return {
    locations,
    loading,
    error,
    selectedLocation,
    setSelectedLocation,
    selectedCategory,
    setSelectedCategory,
    reload,
  };
}
