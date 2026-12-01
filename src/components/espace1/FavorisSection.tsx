import { useState, type FormEvent } from 'react';
import type { CreateFavoriDTO, FavoriRead, TypeEntiteFavori } from '../../types/favori';

export interface FavorisSectionProps {
  favoris: FavoriRead[];
  loading?: boolean;
  error?: string | null;
  typeFilter?: TypeEntiteFavori | '';
  onFilterChange?: (type: TypeEntiteFavori | '') => void;
  onAddFavori?: (dto: CreateFavoriDTO) => Promise<FavoriRead | void>;
  onRemoveFavori: (idFavori: number) => Promise<void>;
  offerTitleById?: Record<number, string>;
}

const FAVORI_FILTER_OPTIONS: ReadonlyArray<{
  value: TypeEntiteFavori | '';
  label: string;
}> = [
  { value: '', label: 'Tous' },
  { value: 'emploi', label: "Offres d'emploi" },
  { value: 'formation', label: 'Formations' },
  { value: 'evenement', label: 'Événements' },
  { value: 'atelier', label: 'Ateliers' },
  { value: 'guide_pratique', label: 'Guides pratiques' },
];

const FAVORI_TYPE_LABELS: Record<TypeEntiteFavori, string> = {
  emploi: "Offre d'emploi",
  formation: 'Formation',
  evenement: 'Événement',
  atelier: 'Atelier',
  guide_pratique: 'Guide pratique',
};

const FAVORI_BADGE_STYLES: Record<TypeEntiteFavori, string> = {
  emploi: 'border-teal-200 bg-brand-50 text-brand-700',
  formation: 'border-indigo-200 bg-indigo-50 text-indigo-700',
  evenement: 'border-amber-200 bg-amber-50 text-amber-700',
  atelier: 'border-sky-200 bg-sky-50 text-sky-700',
  guide_pratique: 'border-emerald-200 bg-emerald-50 text-emerald-700',
};

export function FavorisSection({
  favoris,
  loading = false,
  error = null,
  typeFilter,
  onFilterChange,
  onAddFavori,
  onRemoveFavori,
  offerTitleById,
}: FavorisSectionProps) {
  const [localFilter, setLocalFilter] = useState<TypeEntiteFavori | ''>('');
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [newType, setNewType] = useState<TypeEntiteFavori>('formation');
  const [newEntityId, setNewEntityId] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const activeFilter = typeFilter !== undefined ? typeFilter : localFilter;
  const displayedFavoris = activeFilter
    ? favoris.filter((item) => item.type_entite === activeFilter)
    : favoris;
  const activeError = localError ?? error;

  const handleFilterSelect = (nextType: TypeEntiteFavori | '') => {
    setLocalFilter(nextType);
    onFilterChange?.(nextType);
  };

  const handleRemove = async (idFavori: number) => {
    setLocalError(null);
    try {
      setDeletingId(idFavori);
      await onRemoveFavori(idFavori);
    } catch {
      // Handled via hook error prop
    } finally {
      setDeletingId(null);
    }
  };

  const handleAddSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!onAddFavori) {
      return;
    }

    setLocalError(null);
    const parsedId = Number(newEntityId.trim());
    if (!Number.isInteger(parsedId) || parsedId <= 0) {
      setLocalError('Veuillez saisir un identifiant de ressource positif.');
      return;
    }

    try {
      setSubmitting(true);
      await onAddFavori({ type_entite: newType, id_entite: parsedId });
      setNewEntityId('');
    } catch {
      // Handled via hook error prop
    } finally {
      setSubmitting(false);
    }
  };

  const resolveTitle = (item: FavoriRead): string => {
    if (item.type_entite === 'emploi' && offerTitleById?.[item.id_entite]) {
      return offerTitleById[item.id_entite];
    }
    return `${FAVORI_TYPE_LABELS[item.type_entite]} #${item.id_entite}`;
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Mes favoris</h3>
            <p className="text-sm text-slate-500">
              Retrouvez les offres, formations et ressources que vous avez enregistrées.
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500">
            {displayedFavoris.length} favori{displayedFavoris.length > 1 ? 's' : ''}
          </span>
        </div>

        <div
          role="group"
          aria-label="Filtrer les favoris par catégorie"
          className="flex flex-wrap gap-2"
        >
          {FAVORI_FILTER_OPTIONS.map((option) => {
            const isActive = activeFilter === option.value;
            return (
              <button
                key={option.value || 'all'}
                type="button"
                aria-pressed={isActive}
                onClick={() => handleFilterSelect(option.value)}
                className={
                  isActive
                    ? 'rounded-full border border-brand-600 bg-brand-600 px-3.5 py-1.5 text-xs font-semibold text-white transition'
                    : 'rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition'
                }
              >
                {option.label}
              </button>
            );
          })}
        </div>

        {activeError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {activeError}
          </div>
        )}

        {loading && (
          <p className="py-6 text-center text-sm text-slate-500">Chargement de vos favoris...</p>
        )}

        {!loading && displayedFavoris.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
            Aucun favori enregistré dans cette catégorie.
          </div>
        )}

        {!loading && displayedFavoris.length > 0 && (
          <ul className="space-y-3">
            {displayedFavoris.map((favori) => {
              const title = resolveTitle(favori);
              return (
                <li
                  key={favori.id_favori}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${FAVORI_BADGE_STYLES[favori.type_entite]}`}
                      >
                        {FAVORI_TYPE_LABELS[favori.type_entite]}
                      </span>
                      <span className="text-sm font-semibold text-slate-900">{title}</span>
                    </div>
                    <p className="text-xs text-slate-500">
                      Ajouté le {new Date(favori.date_ajout).toLocaleDateString('fr-FR')}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={deletingId === favori.id_favori}
                    onClick={() => void handleRemove(favori.id_favori)}
                    aria-label={`Retirer ${title} des favoris`}
                    className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 transition disabled:opacity-50"
                  >
                    {deletingId === favori.id_favori ? 'Suppression...' : 'Retirer'}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {onAddFavori && (
        <form
          onSubmit={handleAddSubmit}
          noValidate
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
        >
          <h4 className="text-base font-bold text-slate-900">Enregistrer une ressource</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div>
              <label
                htmlFor="favori-type"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Catégorie
              </label>
              <select
                id="favori-type"
                value={newType}
                onChange={(e) => setNewType(e.target.value as TypeEntiteFavori)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              >
                {FAVORI_FILTER_OPTIONS.filter((opt) => opt.value !== '').map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="favori-entity-id"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Numéro de ressource
              </label>
              <input
                id="favori-entity-id"
                type="number"
                min={1}
                value={newEntityId}
                onChange={(e) => setNewEntityId(e.target.value)}
                placeholder="Ex : 12"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                required
              />
            </div>

            <div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 transition disabled:opacity-50"
              >
                {submitting ? 'Ajout...' : 'Ajouter aux favoris'}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
