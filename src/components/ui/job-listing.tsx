import { useMemo, useState, type FormEvent } from 'react';
import { usePagination } from '../../hooks/use-pagination';
import type { UserRead } from '../../types/auth';
import type {
  CreateOfferDTO,
  Offer,
  StatutOffre,
  TypeContrat,
  UpdateOfferDTO,
} from '../../types/offer';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from './pagination';

export interface JobListingProps {
  offers: Offer[];
  loading?: boolean;
  pageSize?: number;
  currentUser?: UserRead | null;
  favoriteOfferIds?: Set<number>;
  onToggleFavorite?: (offerId: number) => Promise<void> | void;
  onCreateOffer?: (dto: CreateOfferDTO) => Promise<void>;
  onUpdateOffer?: (id: number, dto: UpdateOfferDTO) => Promise<void>;
  onDeleteOffer?: (id: number) => Promise<void>;
}

const CONTRACT_OPTIONS: readonly TypeContrat[] = [
  'CDI',
  'CDD',
  'Alternance',
  'Stage',
  'Immersion PMSMP',
  'Temps partiel',
];

const CONTRACT_BADGE_STYLES: Record<TypeContrat, string> = {
  CDI: 'bg-brand-50 text-brand-700 border-teal-200',
  CDD: 'bg-sky-50 text-sky-700 border-sky-200',
  Alternance: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Stage: 'bg-amber-50 text-amber-700 border-amber-200',
  'Immersion PMSMP': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Temps partiel': 'bg-slate-100 text-slate-700 border-slate-200',
};

const STATUS_LABELS: Record<StatutOffre, string> = {
  active: 'Ouverte',
  draft: 'Brouillon',
  closed: 'Clôturée',
};

interface OfferFormValues {
  intitule_poste: string;
  nom_entreprise: string;
  localisation: string;
  type_contrat: TypeContrat;
  salaire: string;
  niveau_etude_requis: string;
  contact_recruteur: string;
  tagsText: string;
  description: string;
  statut: StatutOffre;
}

const EMPTY_FORM_VALUES: OfferFormValues = {
  intitule_poste: '',
  nom_entreprise: '',
  localisation: '',
  type_contrat: 'CDI',
  salaire: '',
  niveau_etude_requis: '',
  contact_recruteur: '',
  tagsText: '',
  description: '',
  statut: 'active',
};

function toFormValues(offer: Offer): OfferFormValues {
  return {
    intitule_poste: offer.intitule_poste,
    nom_entreprise: offer.nom_entreprise,
    localisation: offer.localisation,
    type_contrat: offer.type_contrat,
    salaire: offer.salaire ?? '',
    niveau_etude_requis: offer.niveau_etude_requis ?? '',
    contact_recruteur: offer.contact_recruteur ?? '',
    tagsText: offer.tags.join(', '),
    description: offer.description,
    statut: offer.statut,
  };
}

function parseTags(rawTags: string): string[] {
  return rawTags
    .split(',')
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0);
}

function canUserCreateOffer(user: UserRead | null | undefined): boolean {
  return Boolean(user && (user.type_profil === 'admin' || user.type_profil === 'partenaire'));
}

function canUserManageOffer(user: UserRead | null | undefined, offer: Offer): boolean {
  if (!user) {
    return false;
  }
  if (user.type_profil === 'admin') {
    return true;
  }
  return user.type_profil === 'partenaire' && offer.created_by === user.id_utilisateur;
}

export function JobListing({
  offers,
  loading = false,
  pageSize = 10,
  currentUser = null,
  favoriteOfferIds,
  onToggleFavorite,
  onCreateOffer,
  onUpdateOffer,
  onDeleteOffer,
}: JobListingProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedContract, setSelectedContract] = useState<TypeContrat | 'ALL'>('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingOfferId, setEditingOfferId] = useState<number | null>(null);
  const [formValues, setFormValues] = useState<OfferFormValues>(EMPTY_FORM_VALUES);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [togglingFavoriteId, setTogglingFavoriteId] = useState<number | null>(null);

  const canCreate = canUserCreateOffer(currentUser);

  const filteredOffers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return offers.filter((offer) => {
      if (selectedContract !== 'ALL' && offer.type_contrat !== selectedContract) {
        return false;
      }
      if (!query) {
        return true;
      }
      const haystack = [
        offer.intitule_poste,
        offer.description,
        offer.nom_entreprise,
        offer.localisation,
        offer.type_contrat,
        ...offer.tags,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [offers, searchQuery, selectedContract]);

  const totalPages = Math.max(1, Math.ceil(filteredOffers.length / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedOffers = useMemo(() => {
    const start = (safeCurrentPage - 1) * pageSize;
    return filteredOffers.slice(start, start + pageSize);
  }, [filteredOffers, pageSize, safeCurrentPage]);

  const { pages, showLeftEllipsis, showRightEllipsis } = usePagination({
    currentPage: safeCurrentPage,
    totalPages,
    paginationItemsToDisplay: 5,
  });

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };

  const handleContractChange = (contract: TypeContrat | 'ALL') => {
    setSelectedContract(contract);
    setCurrentPage(1);
  };

  const openCreateForm = () => {
    setEditingOfferId(null);
    setFormValues(EMPTY_FORM_VALUES);
    setFormError(null);
    setIsFormOpen(true);
  };

  const openEditForm = (offer: Offer) => {
    setEditingOfferId(offer.id_offre);
    setFormValues(toFormValues(offer));
    setFormError(null);
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingOfferId(null);
    setFormValues(EMPTY_FORM_VALUES);
    setFormError(null);
  };

  const handleFormSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const payload: CreateOfferDTO = {
      intitule_poste: formValues.intitule_poste.trim(),
      nom_entreprise: formValues.nom_entreprise.trim(),
      localisation: formValues.localisation.trim(),
      type_contrat: formValues.type_contrat,
      salaire: formValues.salaire.trim() || null,
      niveau_etude_requis: formValues.niveau_etude_requis.trim() || null,
      contact_recruteur: formValues.contact_recruteur.trim() || null,
      tags: parseTags(formValues.tagsText),
      description: formValues.description.trim(),
      statut: formValues.statut,
    };

    if (
      !payload.intitule_poste ||
      !payload.nom_entreprise ||
      !payload.localisation ||
      !payload.description
    ) {
      setFormError('Veuillez renseigner tous les champs obligatoires.');
      return;
    }

    try {
      setSubmitting(true);
      if (editingOfferId !== null) {
        await onUpdateOffer?.(editingOfferId, payload);
      } else {
        await onCreateOffer?.(payload);
      }
      closeForm();
    } catch (err: unknown) {
      setFormError(
        err instanceof Error ? err.message : "Une erreur est survenue lors de l'enregistrement.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (offerId: number) => {
    if (!onDeleteOffer) {
      return;
    }
    try {
      setDeletingId(offerId);
      await onDeleteOffer(offerId);
    } finally {
      setDeletingId(null);
    }
  };

  const handleToggleFavorite = async (offerId: number) => {
    if (!onToggleFavorite) {
      return;
    }
    try {
      setTogglingFavoriteId(offerId);
      await onToggleFavorite(offerId);
    } finally {
      setTogglingFavoriteId(null);
    }
  };

  return (
    <section
      data-slot="job-listing"
      aria-labelledby="job-listing-heading"
      className="space-y-6"
    >
      <header
        data-slot="job-listing-header"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
              <BriefcaseIcon />
              Emploi &amp; Opportunités — Seine-Saint-Denis (93)
            </span>
            <h2
              id="job-listing-heading"
              className="text-2xl font-bold tracking-tight text-slate-900"
            >
              Offres d&apos;emploi et d&apos;insertion
            </h2>
            <p className="text-sm text-slate-600">
              Consultez les postes, alternances, stages et immersions disponibles auprès de nos
              partenaires territoriaux.
            </p>
            <p className="text-xs font-medium text-brand-700">
              {filteredOffers.length}{' '}
              {filteredOffers.length > 1 ? 'offres disponibles' : 'offre disponible'}
              {totalPages > 1 ? ` — Page ${safeCurrentPage} sur ${totalPages}` : ''}
            </p>
          </div>

          {canCreate && (
            <button
              type="button"
              onClick={openCreateForm}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 transition focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2"
            >
              <PlusIcon />
              Publier une offre
            </button>
          )}
        </div>

        <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between pt-2 border-t border-slate-100">
          <div className="relative flex-1 max-w-md">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400"
            >
              <SearchIcon />
            </span>
            <label htmlFor="offer-search" className="sr-only">
              Rechercher une offre
            </label>
            <input
              id="offer-search"
              type="search"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Rechercher un poste, une entreprise, une ville..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          <div
            role="group"
            aria-label="Filtrer par type de contrat"
            className="flex flex-wrap gap-1.5"
          >
            <button
              type="button"
              onClick={() => handleContractChange('ALL')}
              aria-pressed={selectedContract === 'ALL'}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                selectedContract === 'ALL'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Toutes
            </button>
            {CONTRACT_OPTIONS.map((contract) => (
              <button
                key={contract}
                type="button"
                onClick={() => handleContractChange(contract)}
                aria-pressed={selectedContract === contract}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  selectedContract === contract
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {contract}
              </button>
            ))}
          </div>
        </div>
      </header>

      {isFormOpen && (
        <OfferEditorForm
          values={formValues}
          isEditing={editingOfferId !== null}
          error={formError}
          submitting={submitting}
          onChange={setFormValues}
          onSubmit={handleFormSubmit}
          onCancel={closeForm}
        />
      )}

      {loading ? (
        <div
          role="status"
          aria-label="Chargement des offres"
          className="flex justify-center items-center py-14 rounded-2xl border border-slate-200 bg-white"
        >
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-brand-600" />
        </div>
      ) : filteredOffers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-12 px-6 text-center">
          <p className="text-sm font-medium text-slate-600">
            Aucune offre d&apos;emploi ne correspond à votre recherche.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <div data-slot="job-listing-grid" className="grid grid-cols-1 gap-4">
            {paginatedOffers.map((offer) => (
              <JobListingCard
                key={offer.id_offre}
                offer={offer}
                canManage={canUserManageOffer(currentUser, offer)}
                isAuthenticated={currentUser !== null}
                isDeleting={deletingId === offer.id_offre}
                isFavorite={favoriteOfferIds?.has(offer.id_offre) ?? false}
                isTogglingFavorite={togglingFavoriteId === offer.id_offre}
                onToggleFavorite={
                  onToggleFavorite ? () => void handleToggleFavorite(offer.id_offre) : undefined
                }
                onEdit={() => openEditForm(offer)}
                onDelete={() => void handleDelete(offer.id_offre)}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <div data-slot="job-listing-pagination" className="pt-2">
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      disabled={safeCurrentPage === 1}
                      onClick={() => setCurrentPage(Math.max(1, safeCurrentPage - 1))}
                    />
                  </PaginationItem>

                  {!pages.includes(1) && (
                    <PaginationItem>
                      <PaginationLink
                        aria-label="Page 1"
                        isActive={safeCurrentPage === 1}
                        onClick={() => setCurrentPage(1)}
                      >
                        1
                      </PaginationLink>
                    </PaginationItem>
                  )}

                  {showLeftEllipsis && (
                    <PaginationItem>
                      <PaginationEllipsis />
                    </PaginationItem>
                  )}

                  {pages.map((page) => (
                    <PaginationItem key={page}>
                      <PaginationLink
                        aria-label={`Page ${page}`}
                        isActive={safeCurrentPage === page}
                        onClick={() => setCurrentPage(page)}
                      >
                        {page}
                      </PaginationLink>
                    </PaginationItem>
                  ))}

                  {showRightEllipsis && (
                    <PaginationItem>
                      <PaginationEllipsis />
                    </PaginationItem>
                  )}

                  {!pages.includes(totalPages) && (
                    <PaginationItem>
                      <PaginationLink
                        aria-label={`Page ${totalPages}`}
                        isActive={safeCurrentPage === totalPages}
                        onClick={() => setCurrentPage(totalPages)}
                      >
                        {totalPages}
                      </PaginationLink>
                    </PaginationItem>
                  )}

                  <PaginationItem>
                    <PaginationNext
                      disabled={safeCurrentPage === totalPages}
                      onClick={() => setCurrentPage(Math.min(totalPages, safeCurrentPage + 1))}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

interface OfferEditorFormProps {
  values: OfferFormValues;
  isEditing: boolean;
  error: string | null;
  submitting: boolean;
  onChange: (next: OfferFormValues) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}

function OfferEditorForm({
  values,
  isEditing,
  error,
  submitting,
  onChange,
  onSubmit,
  onCancel,
}: OfferEditorFormProps) {
  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="rounded-2xl border border-teal-200 bg-white p-6 shadow-sm space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-lg font-semibold text-slate-900">
          {isEditing ? "Modifier l'offre d'emploi" : "Nouvelle offre d'emploi"}
        </h3>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
        >
          Annuler
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="offer-title"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            Intitulé du poste
          </label>
          <input
            id="offer-title"
            type="text"
            value={values.intitule_poste}
            onChange={(e) => onChange({ ...values, intitule_poste: e.target.value })}
            placeholder="Ex: Préparateur de commandes"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            required
          />
        </div>

        <div>
          <label
            htmlFor="offer-company"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            Entreprise / Structure
          </label>
          <input
            id="offer-company"
            type="text"
            value={values.nom_entreprise}
            onChange={(e) => onChange({ ...values, nom_entreprise: e.target.value })}
            placeholder="Ex: LogiPlateforme 93"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            required
          />
        </div>

        <div>
          <label
            htmlFor="offer-location"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            Localisation
          </label>
          <input
            id="offer-location"
            type="text"
            value={values.localisation}
            onChange={(e) => onChange({ ...values, localisation: e.target.value })}
            placeholder="Ex: Saint-Denis (93)"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            required
          />
        </div>

        <div>
          <label
            htmlFor="offer-contract"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            Type de contrat
          </label>
          <select
            id="offer-contract"
            value={values.type_contrat}
            onChange={(e) =>
              onChange({ ...values, type_contrat: e.target.value as TypeContrat })
            }
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          >
            {CONTRACT_OPTIONS.map((contract) => (
              <option key={contract} value={contract}>
                {contract}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="offer-salary"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            Salaire
          </label>
          <input
            id="offer-salary"
            type="text"
            value={values.salaire}
            onChange={(e) => onChange({ ...values, salaire: e.target.value })}
            placeholder="Ex: 1 950 € brut / mois"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          />
        </div>

        <div>
          <label
            htmlFor="offer-education"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            Niveau d&apos;étude requis
          </label>
          <input
            id="offer-education"
            type="text"
            value={values.niveau_etude_requis}
            onChange={(e) => onChange({ ...values, niveau_etude_requis: e.target.value })}
            placeholder="Ex: Sans diplôme, Bac, Bac+2"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          />
        </div>

        <div>
          <label
            htmlFor="offer-contact"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            Contact recruteur
          </label>
          <input
            id="offer-contact"
            type="text"
            value={values.contact_recruteur}
            onChange={(e) => onChange({ ...values, contact_recruteur: e.target.value })}
            placeholder="Ex: recrutement@entreprise.fr"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          />
        </div>

        <div>
          <label htmlFor="offer-tags" className="block text-xs font-semibold text-slate-700 mb-1">
            Mots-clés (séparés par des virgules)
          </label>
          <input
            id="offer-tags"
            type="text"
            value={values.tagsText}
            onChange={(e) => onChange({ ...values, tagsText: e.target.value })}
            placeholder="Ex: Logistique, Permis B, 16-25 ans"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="offer-description"
          className="block text-xs font-semibold text-slate-700 mb-1"
        >
          Description
        </label>
        <textarea
          id="offer-description"
          rows={3}
          value={values.description}
          onChange={(e) => onChange({ ...values, description: e.target.value })}
          placeholder="Décrivez les missions, le cadre d'accompagnement et les compétences visées..."
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          required
        />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
        >
          Fermer
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-brand-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 transition disabled:opacity-50"
        >
          {submitting
            ? 'Enregistrement...'
            : isEditing
              ? 'Enregistrer les modifications'
              : "Publier l'offre"}
        </button>
      </div>
    </form>
  );
}

interface JobListingCardProps {
  offer: Offer;
  canManage: boolean;
  isAuthenticated: boolean;
  isDeleting: boolean;
  isFavorite: boolean;
  isTogglingFavorite: boolean;
  onToggleFavorite?: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

function JobListingCard({
  offer,
  canManage,
  isAuthenticated,
  isDeleting,
  isFavorite,
  isTogglingFavorite,
  onToggleFavorite,
  onEdit,
  onDelete,
}: JobListingCardProps) {
  const badgeClasses = CONTRACT_BADGE_STYLES[offer.type_contrat];

  return (
    <article
      data-slot="job-listing-card"
      className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-teal-300 hover:shadow-md space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            data-slot="job-listing-badge"
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeClasses}`}
          >
            {offer.type_contrat}
          </span>
          {offer.statut !== 'active' && (
            <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
              {STATUS_LABELS[offer.statut]}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <BuildingIcon />
            {offer.nom_entreprise}
          </span>
        </div>

        <span className="text-xs text-slate-400">
          Publiée le {new Date(offer.date_publication).toLocaleDateString('fr-FR')}
        </span>
      </div>

      <div className="space-y-2">
        <h3
          data-slot="job-listing-title"
          className="text-lg font-bold text-slate-900 tracking-tight"
        >
          {offer.intitule_poste}
        </h3>
        <p data-slot="job-listing-body" className="text-sm leading-relaxed text-slate-600">
          {offer.description}
        </p>
      </div>

      <div data-slot="job-listing-chips" className="flex flex-wrap gap-2">
        <span
          data-slot="job-listing-chip"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
        >
          <MapPinIcon />
          {offer.localisation}
        </span>

        {offer.salaire && (
          <span
            data-slot="job-listing-chip"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
          >
            <BanknoteIcon />
            {offer.salaire}
          </span>
        )}

        {offer.niveau_etude_requis && (
          <span
            data-slot="job-listing-chip"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
          >
            <GraduationCapIcon />
            {offer.niveau_etude_requis}
          </span>
        )}

        {offer.tags.map((tag) => (
          <span
            key={tag}
            data-slot="job-listing-chip"
            className="inline-flex items-center rounded-lg border border-teal-100 bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700"
          >
            {tag}
          </span>
        ))}
      </div>

      <div
        data-slot="job-listing-actions"
        className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100"
      >
        <div className="text-xs text-slate-500">
          {offer.contact_recruteur ? (
            <span>Contact : {offer.contact_recruteur}</span>
          ) : (
            <span>Candidature via INGECO CONNECT</span>
          )}
        </div>

        {(onToggleFavorite || canManage) && (
          <div className="flex flex-wrap items-center gap-2">
            {onToggleFavorite && (
              <button
                type="button"
                onClick={onToggleFavorite}
                disabled={isTogglingFavorite}
                aria-pressed={isFavorite}
                aria-label={
                  isFavorite
                    ? `Retirer ${offer.intitule_poste} des favoris`
                    : isAuthenticated
                      ? `Ajouter ${offer.intitule_poste} aux favoris`
                      : `Ajouter ${offer.intitule_poste} aux favoris (connexion requise)`
                }
                className={
                  isFavorite
                    ? 'inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 transition disabled:opacity-50'
                    : 'inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition disabled:opacity-50'
                }
              >
                <HeartIcon filled={isFavorite} />
                {isFavorite ? 'En favori' : 'Ajouter aux favoris'}
              </button>
            )}

            {canManage && (
              <>
                <button
                  type="button"
                  onClick={onEdit}
                  aria-label={`Modifier ${offer.intitule_poste}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
                >
                  <PencilIcon />
                  Modifier
                </button>
                <button
                  type="button"
                  onClick={onDelete}
                  disabled={isDeleting}
                  aria-label={`Supprimer ${offer.intitule_poste}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 transition disabled:opacity-50"
                >
                  <TrashIcon />
                  {isDeleting ? 'Suppression...' : 'Supprimer'}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

function BriefcaseIcon() {
  return (
    <svg
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
      <rect width="20" height="14" x="2" y="6" rx="2" />
    </svg>
  );
}

function BuildingIcon() {
  return (
    <svg
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z" />
      <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2" />
      <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2" />
      <path d="M10 6h4" />
      <path d="M10 10h4" />
      <path d="M10 14h4" />
      <path d="M10 18h4" />
    </svg>
  );
}

function MapPinIcon() {
  return (
    <svg
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

function BanknoteIcon() {
  return (
    <svg
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect width="20" height="12" x="2" y="6" rx="2" />
      <circle cx="12" cy="12" r="2" />
      <path d="M6 12h.01M18 12h.01" />
    </svg>
  );
}

function GraduationCapIcon() {
  return (
    <svg
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z" />
      <path d="M22 10v6" />
      <path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </svg>
  );
}

function PencilIcon() {
  return (
    <svg
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 6h18" />
      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
    </svg>
  );
}

function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
    </svg>
  );
}
