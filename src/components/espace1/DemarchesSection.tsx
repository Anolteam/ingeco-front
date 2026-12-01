import { useMemo, useState, type FormEvent } from 'react';
import type { UserRead } from '../../types/auth';
import type {
  CreateDemarcheDTO,
  DemarcheFilters,
  DemarcheRead,
  StatutDemarche,
  TypeDemarche,
  UpdateDemarcheDTO,
} from '../../types/demarche';

export interface DemarchesSectionProps {
  demarches: DemarcheRead[];
  currentUser: UserRead;
  loading?: boolean;
  error?: string | null;
  filters?: DemarcheFilters;
  onFiltersChange?: (filters: DemarcheFilters) => void;
  onCreateDemarche: (dto: CreateDemarcheDTO) => Promise<DemarcheRead | void>;
  onUpdateStatus: (id: number, dto: UpdateDemarcheDTO) => Promise<DemarcheRead | void>;
}

const TYPE_DEMARCHE_OPTIONS: ReadonlyArray<{ value: TypeDemarche; label: string }> = [
  { value: 'candidature_emploi', label: 'Candidature à un emploi' },
  { value: 'preinscription_formation', label: 'Préinscription à une formation' },
  { value: 'demande_depannage', label: 'Demande de dépannage / service' },
  { value: 'reservation_espace', label: "Réservation d'espace numérique" },
  { value: 'orientation_projet', label: 'Orientation projet / entrepreneuriat' },
];

const STATUT_DEMARCHE_OPTIONS: ReadonlyArray<{ value: StatutDemarche; label: string }> = [
  { value: 'en_attente', label: 'En attente' },
  { value: 'en_cours', label: 'En cours' },
  { value: 'terminee', label: 'Terminée' },
  { value: 'validee', label: 'Validée' },
  { value: 'rejetee', label: 'Rejetée' },
];

const USER_EDITABLE_STATUSES: readonly StatutDemarche[] = ['en_attente', 'en_cours', 'terminee'];
const ADMIN_ONLY_STATUSES: ReadonlySet<StatutDemarche> = new Set(['validee', 'rejetee']);

const TYPE_DEMARCHE_LABELS: Record<TypeDemarche, string> = {
  candidature_emploi: 'Candidature à un emploi',
  preinscription_formation: 'Préinscription à une formation',
  demande_depannage: 'Demande de dépannage / service',
  reservation_espace: "Réservation d'espace numérique",
  orientation_projet: 'Orientation projet / entrepreneuriat',
};

const STATUT_DEMARCHE_LABELS: Record<StatutDemarche, string> = {
  en_attente: 'En attente',
  en_cours: 'En cours',
  validee: 'Validée',
  rejetee: 'Rejetée',
  terminee: 'Terminée',
};

const STATUT_BADGE_STYLES: Record<StatutDemarche, string> = {
  en_attente: 'border-amber-200 bg-amber-50 text-amber-800',
  en_cours: 'border-sky-200 bg-sky-50 text-sky-800',
  validee: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  rejetee: 'border-rose-200 bg-rose-50 text-rose-800',
  terminee: 'border-slate-200 bg-slate-100 text-slate-700',
};

const SELECT_CLASS =
  'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20';

export function DemarchesSection({
  demarches,
  currentUser,
  loading = false,
  error = null,
  filters,
  onFiltersChange,
  onCreateDemarche,
  onUpdateStatus,
}: DemarchesSectionProps) {
  const [localFilters, setLocalFilters] = useState<DemarcheFilters>({});
  const [newType, setNewType] = useState<TypeDemarche>('candidature_emploi');
  const [newReferenceId, setNewReferenceId] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const activeFilters = filters ?? localFilters;
  const isAdmin = currentUser.type_profil === 'admin';
  const activeError = localError ?? error;

  const sortedDemarches = useMemo(() => {
    const filtered = demarches.filter((item) => {
      if (activeFilters.type_demarche && item.type_demarche !== activeFilters.type_demarche) {
        return false;
      }
      if (
        activeFilters.statut_demarche &&
        item.statut_demarche !== activeFilters.statut_demarche
      ) {
        return false;
      }
      return true;
    });

    return [...filtered].sort(
      (a, b) => new Date(b.date_mise_a_jour).getTime() - new Date(a.date_mise_a_jour).getTime(),
    );
  }, [demarches, activeFilters.type_demarche, activeFilters.statut_demarche]);

  const updateFilters = (next: DemarcheFilters) => {
    setLocalFilters(next);
    onFiltersChange?.(next);
  };

  const handleCreateSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLocalError(null);

    const trimmedRef = newReferenceId.trim();
    let referenceId: number | null = null;
    if (trimmedRef) {
      const parsed = Number(trimmedRef);
      if (!Number.isInteger(parsed) || parsed <= 0) {
        setLocalError('Le numéro de référence doit être un entier positif.');
        return;
      }
      referenceId = parsed;
    }

    try {
      setSubmitting(true);
      await onCreateDemarche({
        type_demarche: newType,
        reference_id: referenceId,
      });
      setNewReferenceId('');
    } catch {
      // Handled via hook error prop
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (idDemarche: number, nextStatus: StatutDemarche) => {
    setLocalError(null);
    try {
      setUpdatingId(idDemarche);
      await onUpdateStatus(idDemarche, { statut_demarche: nextStatus });
    } catch {
      // Handled via hook error prop
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {activeError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {activeError}
        </div>
      )}

      <form
        onSubmit={handleCreateSubmit}
        noValidate
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
      >
        <div>
          <h3 className="text-lg font-bold text-slate-900">Déclarer une nouvelle démarche</h3>
          <p className="text-sm text-slate-500">
            Suivez facilement vos candidatures, préinscriptions ou demandes d&apos;accompagnement.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <label
              htmlFor="demarche-create-type"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Type de démarche
            </label>
            <select
              id="demarche-create-type"
              value={newType}
              onChange={(e) => setNewType(e.target.value as TypeDemarche)}
              className={SELECT_CLASS}
            >
              {TYPE_DEMARCHE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="demarche-create-ref"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Numéro de référence (optionnel)
            </label>
            <input
              id="demarche-create-ref"
              type="number"
              min={1}
              value={newReferenceId}
              onChange={(e) => setNewReferenceId(e.target.value)}
              placeholder="Ex : 42"
              className={SELECT_CLASS}
            />
          </div>

          <div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 transition disabled:opacity-50"
            >
              {submitting ? 'Enregistrement...' : 'Ajouter la démarche'}
            </button>
          </div>
        </div>
      </form>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-bold text-slate-900">Suivi de mes démarches</h3>
          <span className="text-xs font-medium text-slate-500">
            {sortedDemarches.length} démarche{sortedDemarches.length > 1 ? 's' : ''}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="demarche-filter-type"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Filtrer par type
            </label>
            <select
              id="demarche-filter-type"
              value={activeFilters.type_demarche ?? ''}
              onChange={(e) =>
                updateFilters({
                  ...activeFilters,
                  type_demarche: e.target.value as TypeDemarche | '',
                })
              }
              className={SELECT_CLASS}
            >
              <option value="">Tous les types</option>
              {TYPE_DEMARCHE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="demarche-filter-statut"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Filtrer par statut
            </label>
            <select
              id="demarche-filter-statut"
              value={activeFilters.statut_demarche ?? ''}
              onChange={(e) =>
                updateFilters({
                  ...activeFilters,
                  statut_demarche: e.target.value as StatutDemarche | '',
                })
              }
              className={SELECT_CLASS}
            >
              <option value="">Tous les statuts</option>
              {STATUT_DEMARCHE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading && (
          <p className="py-6 text-center text-sm text-slate-500">
            Chargement de vos démarches...
          </p>
        )}

        {!loading && sortedDemarches.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
            Aucune démarche enregistrée pour ces critères.
          </div>
        )}

        {!loading && sortedDemarches.length > 0 && (
          <ol className="space-y-3">
            {sortedDemarches.map((demarche) => {
              const statusOptions = isAdmin
                ? STATUT_DEMARCHE_OPTIONS
                : STATUT_DEMARCHE_OPTIONS.filter(
                    (opt) =>
                      USER_EDITABLE_STATUSES.includes(opt.value) ||
                      opt.value === demarche.statut_demarche,
                  );

              return (
                <li
                  key={demarche.id_demarche}
                  data-slot="demarche-item"
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {TYPE_DEMARCHE_LABELS[demarche.type_demarche]}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUT_BADGE_STYLES[demarche.statut_demarche]}`}
                      >
                        {STATUT_DEMARCHE_LABELS[demarche.statut_demarche]}
                      </span>
                      {demarche.reference_id != null && (
                        <span className="inline-flex items-center rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs font-medium text-slate-600">
                          Réf. #{demarche.reference_id}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      Mise à jour le{' '}
                      {new Date(demarche.date_mise_a_jour).toLocaleDateString('fr-FR')}
                    </p>
                  </div>

                  <div className="sm:w-52">
                    <label
                      htmlFor={`demarche-status-${demarche.id_demarche}`}
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Statut de la démarche
                    </label>
                    <select
                      id={`demarche-status-${demarche.id_demarche}`}
                      value={demarche.statut_demarche}
                      disabled={updatingId === demarche.id_demarche}
                      onChange={(e) =>
                        void handleStatusChange(
                          demarche.id_demarche,
                          e.target.value as StatutDemarche,
                        )
                      }
                      className={SELECT_CLASS}
                    >
                      {statusOptions.map((option) => (
                        <option
                          key={option.value}
                          value={option.value}
                          disabled={!isAdmin && ADMIN_ONLY_STATUSES.has(option.value)}
                        >
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </div>
  );
}
