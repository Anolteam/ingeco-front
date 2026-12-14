import { useCallback, useEffect, useState } from 'react';
import { demarcheService } from '../services/demarcheService';
import type { DemarcheRead, StatutDemarche, TypeDemarche } from '../types/demarche';

export interface DemarcheEntry extends DemarcheRead {
  label?: string;
}

const LOCAL_STORAGE_KEY = 'ingeco_local_demarches';

export const TYPE_DEMARCHE_LABELS: Record<TypeDemarche, string> = {
  candidature_emploi: "Candidature / suivi d'offre",
  preinscription_formation: 'Préinscription formation',
  demande_depannage: "Prestation Direct Dépann'Age",
  reservation_espace: 'Réservation espace numérique',
  orientation_projet: 'Orientation entrepreneuriat',
  inscription_evenement: 'Inscription événement',
  reservation_transport: 'Trajet solidaire',
  diagnostic_mobilite: 'Diagnostic mobilité',
};

export const STATUT_DEMARCHE_LABELS: Record<StatutDemarche, string> = {
  en_attente: 'En attente',
  en_cours: 'En cours de traitement',
  validee: 'Validée',
  rejetee: 'Non retenue',
  terminee: 'Terminée',
};

function readLocalDemarches(): DemarcheEntry[] {
  try {
    const raw = window.sessionStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as DemarcheEntry[]) : [];
  } catch {
    return [];
  }
}

function writeLocalDemarches(items: DemarcheEntry[]): void {
  try {
    window.sessionStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage errors
  }
}

export function useDemarches(token: string | null) {
  const [remoteDemarches, setRemoteDemarches] = useState<DemarcheEntry[]>([]);
  const [localDemarches, setLocalDemarches] = useState<DemarcheEntry[]>(() => readLocalDemarches());
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!token) {
      setRemoteDemarches([]);
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const list = await demarcheService.list(token);
      setRemoteDemarches(list);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Impossible de charger vos démarches.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const submitDemarche = useCallback(
    async (
      type_demarche: TypeDemarche,
      labelLocal: string,
      reference_id?: number,
    ): Promise<DemarcheEntry> => {
      setError(null);
      const nowIso = new Date().toISOString();

      if (token) {
        const created = await demarcheService.create(
          { type_demarche, reference_id: reference_id ?? null },
          token,
        );
        const enriched: DemarcheEntry = { ...created, label: labelLocal };
        setRemoteDemarches((prev) => [enriched, ...prev]);
        return enriched;
      }

      const localEntry: DemarcheEntry = {
        id_demarche: Date.now(),
        id_utilisateur: 0,
        type_demarche,
        reference_id: reference_id ?? null,
        statut_demarche: 'en_attente',
        date_mise_a_jour: nowIso,
        label: labelLocal,
      };
      setLocalDemarches((prev) => {
        const next = [localEntry, ...prev];
        writeLocalDemarches(next);
        return next;
      });
      return localEntry;
    },
    [token],
  );

  const demarches = token ? remoteDemarches : localDemarches;

  return {
    demarches,
    loading,
    error,
    refresh,
    submitDemarche,
  };
}
