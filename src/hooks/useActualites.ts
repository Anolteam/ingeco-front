import { useCallback, useEffect, useState } from 'react';
import { actualiteService } from '../services/actualiteService';
import type { Actualite, CreateActualiteDTO } from '../types/agenda';

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof Error ? err.message : fallback;
}

export function useActualites(token: string | null) {
  const [actualites, setActualites] = useState<Actualite[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchActualites = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setActualites(await actualiteService.getAll());
    } catch (err: unknown) {
      setError(errorMessage(err, 'Impossible de charger les actualités'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchActualites();
  }, [fetchActualites]);

  const addActualite = useCallback(
    async (dto: CreateActualiteDTO) => {
      if (!token) return;
      try {
        setError(null);
        const created = await actualiteService.create(dto, token);
        setActualites((prev) => [created, ...prev]);
      } catch (err: unknown) {
        setError(errorMessage(err, "Impossible de publier l'actualité"));
        throw err;
      }
    },
    [token],
  );

  const removeActualite = useCallback(
    async (id: number) => {
      if (!token) return;
      try {
        setError(null);
        await actualiteService.delete(id, token);
        setActualites((prev) => prev.filter((item) => item.id_actualite !== id));
      } catch (err: unknown) {
        setError(errorMessage(err, "Impossible de supprimer l'actualité"));
      }
    },
    [token],
  );

  return { actualites, loading, error, refresh: fetchActualites, addActualite, removeActualite };
}
