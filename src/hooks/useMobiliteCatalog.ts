import { useCallback, useEffect, useState } from 'react';
import { mobiliteService } from '../services/mobiliteService';
import type {
  CreateDispositifMobiliteDTO,
  CreatePointMobiliteDTO,
  DiagnosticMobilite,
  DiagnosticMobiliteCreateDTO,
  DispositifMobilite,
  PointMobilite,
  ProposePointMobiliteDTO,
} from '../types/mobilite';

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof Error ? err.message : fallback;
}

export function useMobiliteCatalog(token: string | null, enabled = true) {
  const [points, setPoints] = useState<PointMobilite[]>([]);
  const [dispositifs, setDispositifs] = useState<DispositifMobilite[]>([]);
  const [myDiagnostics, setMyDiagnostics] = useState<DiagnosticMobilite[]>([]);
  const [latestDiagnostic, setLatestDiagnostic] = useState<DiagnosticMobilite | null>(null);
  const [loading, setLoading] = useState<boolean>(enabled);
  const [pendingAction, setPendingAction] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [pts, disps] = await Promise.all([
        mobiliteService.getPoints(),
        mobiliteService.getDispositifs(),
      ]);
      setPoints(pts);
      setDispositifs(disps);
    } catch (err: unknown) {
      setError(errorMessage(err, 'Impossible de charger les informations mobilité'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    void refresh();
  }, [enabled, refresh]);

  useEffect(() => {
    if (!enabled || !token) {
      setMyDiagnostics([]);
      return;
    }
    let cancelled = false;
    mobiliteService
      .getMyDiagnostics(token)
      .then((items) => {
        if (!cancelled) {
          setMyDiagnostics(items);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMyDiagnostics([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [enabled, token]);

  const runDiagnostic = useCallback(
    async (dto: DiagnosticMobiliteCreateDTO): Promise<DiagnosticMobilite> => {
      try {
        setPendingAction(true);
        setError(null);
        setSuccessMessage(null);
        const result = await mobiliteService.evaluateDiagnostic(dto, token);
        setLatestDiagnostic(result);
        if (token) {
          setMyDiagnostics((prev) => [result, ...prev]);
        }
        setSuccessMessage('Votre diagnostic mobilité personnalisé est prêt.');
        return result;
      } catch (err: unknown) {
        setError(errorMessage(err, 'Impossible de calculer le diagnostic mobilité'));
        throw err;
      } finally {
        setPendingAction(false);
      }
    },
    [token],
  );

  const addPoint = useCallback(
    async (dto: CreatePointMobiliteDTO): Promise<PointMobilite | undefined> => {
      if (!token) return undefined;
      try {
        setPendingAction(true);
        setError(null);
        const created = await mobiliteService.createPoint(dto, token);
        setPoints((prev) => [...prev, created]);
        setSuccessMessage('Le point mobilité a été ajouté à la carte.');
        return created;
      } catch (err: unknown) {
        setError(errorMessage(err, 'Impossible de publier le point mobilité'));
        throw err;
      } finally {
        setPendingAction(false);
      }
    },
    [token],
  );

  const addDispositif = useCallback(
    async (dto: CreateDispositifMobiliteDTO): Promise<DispositifMobilite | undefined> => {
      if (!token) return undefined;
      try {
        setPendingAction(true);
        setError(null);
        const created = await mobiliteService.createDispositif(dto, token);
        setDispositifs((prev) => [...prev, created]);
        setSuccessMessage('Le dispositif solidaire a été publié.');
        return created;
      } catch (err: unknown) {
        setError(errorMessage(err, 'Impossible de publier le dispositif'));
        throw err;
      } finally {
        setPendingAction(false);
      }
    },
    [token],
  );

  const [myProposedPoints, setMyProposedPoints] = useState<PointMobilite[]>([]);

  useEffect(() => {
    if (!enabled || !token) {
      setMyProposedPoints([]);
      return;
    }
    let cancelled = false;
    mobiliteService
      .getMyProposedPoints(token)
      .then((items) => {
        if (!cancelled) setMyProposedPoints(items);
      })
      .catch(() => {
        if (!cancelled) setMyProposedPoints([]);
      });
    return () => {
      cancelled = true;
    };
  }, [enabled, token]);

  const proposePoint = useCallback(
    async (dto: ProposePointMobiliteDTO): Promise<PointMobilite | undefined> => {
      if (!token) return undefined;
      try {
        setPendingAction(true);
        setError(null);
        const created = await mobiliteService.proposePoint(dto, token);
        setMyProposedPoints((prev) => [created, ...prev]);
        setSuccessMessage(
          "Merci ! Votre proposition de point d'intérêt a été transmise à l'équipe de modération.",
        );
        return created;
      } catch (err: unknown) {
        setError(errorMessage(err, "Impossible d'envoyer la proposition"));
        throw err;
      } finally {
        setPendingAction(false);
      }
    },
    [token],
  );

  const clearFeedback = useCallback(() => {
    setError(null);
    setSuccessMessage(null);
  }, []);

  return {
    points,
    dispositifs,
    myDiagnostics,
    latestDiagnostic,
    myProposedPoints,
    loading,
    pendingAction,
    error,
    successMessage,
    refresh,
    runDiagnostic,
    addPoint,
    proposePoint,
    addDispositif,
    clearFeedback,
  };
}
