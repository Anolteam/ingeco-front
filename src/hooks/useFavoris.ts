import { useCallback, useEffect, useState } from 'react';
import { favoriService } from '../services/favoriService';
import type { FavoriRead, TypeEntiteFavori } from '../types/favori';

const LOCAL_FAVORIS_KEY = 'ingeco_local_favoris';

function readLocalFavoris(): FavoriRead[] {
  try {
    const raw = window.sessionStorage.getItem(LOCAL_FAVORIS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as FavoriRead[]) : [];
  } catch {
    return [];
  }
}

function writeLocalFavoris(items: FavoriRead[]): void {
  try {
    window.sessionStorage.setItem(LOCAL_FAVORIS_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage errors
  }
}

export function useFavoris(token: string | null) {
  const [remoteFavoris, setRemoteFavoris] = useState<FavoriRead[]>([]);
  const [localFavoris, setLocalFavoris] = useState<FavoriRead[]>(() => readLocalFavoris());
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    if (!token) {
      setRemoteFavoris([]);
      return;
    }

    let cancelled = false;
    setLoading(true);
    favoriService
      .list(token)
      .then((items) => {
        if (!cancelled) setRemoteFavoris(items);
      })
      .catch(() => {
        if (!cancelled) setRemoteFavoris([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const favoris = token ? remoteFavoris : localFavoris;

  const isFavorite = useCallback(
    (type_entite: TypeEntiteFavori, id_entite: number): boolean =>
      favoris.some((fav) => fav.type_entite === type_entite && fav.id_entite === id_entite),
    [favoris],
  );

  const toggleFavorite = useCallback(
    async (type_entite: TypeEntiteFavori, id_entite: number): Promise<boolean> => {
      const existing = favoris.find(
        (fav) => fav.type_entite === type_entite && fav.id_entite === id_entite,
      );

      if (token) {
        if (existing) {
          await favoriService.remove(existing.id_favori, token);
          setRemoteFavoris((prev) => prev.filter((item) => item.id_favori !== existing.id_favori));
          return false;
        }
        const created = await favoriService.add({ type_entite, id_entite }, token);
        setRemoteFavoris((prev) => [created, ...prev]);
        return true;
      }

      if (existing) {
        setLocalFavoris((prev) => {
          const next = prev.filter((item) => item.id_favori !== existing.id_favori);
          writeLocalFavoris(next);
          return next;
        });
        return false;
      }

      const localFav: FavoriRead = {
        id_favori: Date.now() + id_entite,
        id_utilisateur: 0,
        type_entite,
        id_entite,
        date_ajout: new Date().toISOString(),
      };
      setLocalFavoris((prev) => {
        const next = [localFav, ...prev];
        writeLocalFavoris(next);
        return next;
      });
      return true;
    },
    [favoris, token],
  );

  return {
    favoris,
    loading,
    isFavorite,
    toggleFavorite,
  };
}
