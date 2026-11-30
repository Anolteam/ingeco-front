import { useCallback, useEffect, useMemo, useState } from 'react';
import { evenementService } from '../services/evenementService';
import type { CreateEvenementDTO, Evenement, Inscription } from '../types/agenda';

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof Error ? err.message : fallback;
}

/**
 * Agenda state: events, the signed-in user's registrations and one-click registration.
 * Events are loaded once and filtered client-side so the calendar reacts instantly.
 */
export function useAgenda(token: string | null) {
  const [evenements, setEvenements] = useState<Evenement[]>([]);
  const [inscriptions, setInscriptions] = useState<Inscription[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<number | null>(null);

  const fetchEvenements = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setEvenements(await evenementService.getAll());
    } catch (err: unknown) {
      setError(errorMessage(err, "Impossible de charger l'agenda"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchEvenements();
  }, [fetchEvenements]);

  useEffect(() => {
    if (!token) {
      setInscriptions([]);
      return;
    }
    let cancelled = false;
    evenementService
      .getMyInscriptions(token)
      .then((items) => {
        if (!cancelled) setInscriptions(items);
      })
      .catch(() => {
        if (!cancelled) setInscriptions([]);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const registeredIds = useMemo(
    () =>
      new Set(
        inscriptions
          .filter((item) => item.statut_inscription !== 'annulee')
          .map((item) => item.id_evenement),
      ),
    [inscriptions],
  );

  const replaceEvenement = useCallback(async (id: number) => {
    const fresh = await evenementService.getById(id);
    setEvenements((prev) => prev.map((item) => (item.id_evenement === id ? fresh : item)));
  }, []);

  const register = useCallback(
    async (id: number) => {
      if (!token) return;
      try {
        setPendingId(id);
        setError(null);
        setSuccessMessage(null);
        const inscription = await evenementService.register(id, token);
        setInscriptions((prev) => [inscription, ...prev]);
        await replaceEvenement(id);
        setSuccessMessage('Votre inscription est confirmée.');
      } catch (err: unknown) {
        setError(errorMessage(err, "Impossible de vous inscrire à l'événement"));
      } finally {
        setPendingId(null);
      }
    },
    [token, replaceEvenement],
  );

  const cancelRegistration = useCallback(
    async (id: number) => {
      if (!token) return;
      try {
        setPendingId(id);
        setError(null);
        setSuccessMessage(null);
        const cancelled = await evenementService.cancelRegistration(id, token);
        setInscriptions((prev) =>
          prev.map((item) => (item.id_inscription === cancelled.id_inscription ? cancelled : item)),
        );
        await replaceEvenement(id);
        setSuccessMessage('Votre inscription est annulée.');
      } catch (err: unknown) {
        setError(errorMessage(err, "Impossible d'annuler l'inscription"));
      } finally {
        setPendingId(null);
      }
    },
    [token, replaceEvenement],
  );

  const addEvenement = useCallback(
    async (dto: CreateEvenementDTO) => {
      if (!token) return;
      try {
        setError(null);
        const created = await evenementService.create(dto, token);
        setEvenements((prev) =>
          [...prev, created].sort((a, b) => a.date_debut.localeCompare(b.date_debut)),
        );
        setSuccessMessage("L'événement est publié.");
      } catch (err: unknown) {
        setError(errorMessage(err, "Impossible de publier l'événement"));
        throw err;
      }
    },
    [token],
  );

  const removeEvenement = useCallback(
    async (id: number) => {
      if (!token) return;
      try {
        setError(null);
        await evenementService.delete(id, token);
        setEvenements((prev) => prev.filter((item) => item.id_evenement !== id));
      } catch (err: unknown) {
        setError(errorMessage(err, "Impossible de supprimer l'événement"));
      }
    },
    [token],
  );

  const clearFeedback = useCallback(() => {
    setError(null);
    setSuccessMessage(null);
  }, []);

  return {
    evenements,
    inscriptions,
    registeredIds,
    loading,
    error,
    successMessage,
    pendingId,
    refresh: fetchEvenements,
    register,
    cancelRegistration,
    addEvenement,
    removeEvenement,
    clearFeedback,
  };
}
