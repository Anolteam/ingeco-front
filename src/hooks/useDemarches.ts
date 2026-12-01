import { useCallback, useEffect, useMemo, useState } from 'react';
import { demarcheService } from '../services/demarcheService';
import type {
  CreateDemarcheDTO,
  DemarcheFilters,
  DemarcheRead,
  UpdateDemarcheDTO,
} from '../types/demarche';

export function useDemarches(token: string | null) {
  const [demarches, setDemarches] = useState<DemarcheRead[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<DemarcheFilters>({});

  const activeFilters = useMemo<DemarcheFilters | undefined>(() => {
    const next: DemarcheFilters = {};
    if (filters.type_demarche) {
      next.type_demarche = filters.type_demarche;
    }
    if (filters.statut_demarche) {
      next.statut_demarche = filters.statut_demarche;
    }
    return next.type_demarche || next.statut_demarche ? next : undefined;
  }, [filters.type_demarche, filters.statut_demarche]);

  useEffect(() => {
    if (!token) {
      setDemarches([]);
      setLoading(false);
      setError(null);
      setFilters((prev) => (prev.type_demarche || prev.statut_demarche ? {} : prev));
      return;
    }

    let cancelled = false;

    const loadDemarches = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await demarcheService.list(token, activeFilters);
        if (!cancelled) {
          setDemarches(data);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : 'Impossible de charger les démarches';
          setError(msg);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadDemarches();

    return () => {
      cancelled = true;
    };
  }, [token, activeFilters]);

  const clearFilters = useCallback(() => {
    setFilters({});
  }, []);

  const refresh = useCallback(async () => {
    if (!token) {
      setDemarches([]);
      setError(null);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await demarcheService.list(token, activeFilters);
      setDemarches(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Impossible de charger les démarches';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [token, activeFilters]);

  const createDemarche = useCallback(
    async (dto: CreateDemarcheDTO): Promise<DemarcheRead> => {
      if (!token) {
        const authErr = new Error('Authentification requise');
        setError(authErr.message);
        throw authErr;
      }

      try {
        setError(null);
        const created = await demarcheService.create(token, dto);
        setDemarches((prev) => {
          const matchesType =
            !activeFilters?.type_demarche || created.type_demarche === activeFilters.type_demarche;
          const matchesStatut =
            !activeFilters?.statut_demarche ||
            created.statut_demarche === activeFilters.statut_demarche;
          if (!matchesType || !matchesStatut) {
            return prev;
          }
          return [created, ...prev.filter((item) => item.id_demarche !== created.id_demarche)];
        });
        return created;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Impossible de créer la démarche';
        setError(msg);
        throw err;
      }
    },
    [token, activeFilters],
  );

  const updateDemarcheStatus = useCallback(
    async (id: number, dto: UpdateDemarcheDTO): Promise<DemarcheRead> => {
      if (!token) {
        const authErr = new Error('Authentification requise');
        setError(authErr.message);
        throw authErr;
      }

      try {
        setError(null);
        const updated = await demarcheService.updateStatus(token, id, dto);
        setDemarches((prev) => {
          if (
            activeFilters?.statut_demarche &&
            updated.statut_demarche !== activeFilters.statut_demarche
          ) {
            return prev.filter((item) => item.id_demarche !== id);
          }
          return prev.map((item) => (item.id_demarche === id ? updated : item));
        });
        return updated;
      } catch (err: unknown) {
        const msg =
          err instanceof Error ? err.message : 'Impossible de mettre à jour la démarche';
        setError(msg);
        throw err;
      }
    },
    [token, activeFilters],
  );

  return {
    demarches,
    loading,
    error,
    filters,
    setFilters,
    clearFilters,
    refresh,
    createDemarche,
    updateDemarcheStatus,
  };
}
