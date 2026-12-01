import { useCallback, useEffect, useState } from 'react';
import { favoriService } from '../services/favoriService';
import type { CreateFavoriDTO, FavoriRead, TypeEntiteFavori } from '../types/favori';

export function useFavoris(token: string | null) {
  const [favoris, setFavoris] = useState<FavoriRead[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<TypeEntiteFavori | ''>('');

  useEffect(() => {
    if (!token) {
      setFavoris([]);
      setLoading(false);
      setError(null);
      setTypeFilter((prev) => (prev === '' ? prev : ''));
      return;
    }

    let cancelled = false;

    const loadFavoris = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await favoriService.list(token, typeFilter || undefined);
        if (!cancelled) {
          setFavoris(data);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : 'Impossible de charger les favoris';
          setError(msg);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadFavoris();

    return () => {
      cancelled = true;
    };
  }, [token, typeFilter]);

  const refresh = useCallback(async () => {
    if (!token) {
      setFavoris([]);
      setError(null);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await favoriService.list(token, typeFilter || undefined);
      setFavoris(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Impossible de charger les favoris';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [token, typeFilter]);

  const addFavori = useCallback(
    async (dto: CreateFavoriDTO): Promise<FavoriRead> => {
      if (!token) {
        const authErr = new Error('Authentification requise');
        setError(authErr.message);
        throw authErr;
      }

      try {
        setError(null);
        const created = await favoriService.create(token, dto);
        setFavoris((prev) => {
          if (typeFilter && created.type_entite !== typeFilter) {
            return prev;
          }
          return [created, ...prev.filter((item) => item.id_favori !== created.id_favori)];
        });
        return created;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Impossible d'ajouter le favori";
        setError(msg);
        throw err;
      }
    },
    [token, typeFilter],
  );

  const removeFavori = useCallback(
    async (idFavori: number): Promise<void> => {
      if (!token) {
        const authErr = new Error('Authentification requise');
        setError(authErr.message);
        throw authErr;
      }

      try {
        setError(null);
        await favoriService.remove(token, idFavori);
        setFavoris((prev) => prev.filter((item) => item.id_favori !== idFavori));
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Impossible de supprimer le favori';
        setError(msg);
        throw err;
      }
    },
    [token],
  );

  return {
    favoris,
    loading,
    error,
    typeFilter,
    setTypeFilter,
    refresh,
    addFavori,
    removeFavori,
  };
}
