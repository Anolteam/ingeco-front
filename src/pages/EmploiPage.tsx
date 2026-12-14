import { useMemo, useState } from 'react';
import { Briefcase, LocateFixed, Plus } from 'lucide-react';
import { FIGMA_ASSETS } from '../assets/figma';
import { OfferFormPanel } from '../components/emploi/OfferFormPanel';
import { OfferCard } from '../components/emploi/OfferCard';
import { CONTRACT_OPTIONS } from '../components/emploi/constants';
import {
  AlertBanner,
  BackCircleButton,
  Badge,
  Button,
  Card,
  EmptyState,
  PaginationBar,
  SegmentedControl,
  Skeleton,
  TextField,
} from '../components/ui';
import type { UserRead } from '../types/auth';
import type { UserGeoPosition } from '../types/mobilite';
import type { CreateOfferDTO, Offer, TypeContrat, UpdateOfferDTO } from '../types/offer';
import {
  PROXIMITY_RADIUS_KM,
  partitionByProximity,
  resolveLocationCoords,
} from '../utils/proximity';

const PAGE_SIZE = 10;

export interface EmploiPageProps {
  offers: Offer[];
  loading: boolean;
  error: string | null;
  currentUser: UserRead | null;
  userLocation?: UserGeoPosition | null;
  locatingUser?: boolean;
  onLocateUser?: () => void;
  isFavorite: (id: number) => boolean;
  onToggleFavorite: (id: number) => Promise<boolean>;
  onApplyOffer: (offer: Offer) => Promise<void>;
  onCreateOffer: (dto: CreateOfferDTO) => Promise<void>;
  onUpdateOffer: (id: number, dto: UpdateOfferDTO) => Promise<void>;
  onDeleteOffer: (id: number) => Promise<void>;
  onBack?: () => void;
}

function canCreateOffer(user: UserRead | null): boolean {
  return Boolean(user && (user.type_profil === 'admin' || user.type_profil === 'partenaire'));
}

function canManageOffer(user: UserRead | null, offer: Offer): boolean {
  if (!user) return false;
  if (user.type_profil === 'admin' || user.type_profil === 'moderateur') return true;
  return user.type_profil === 'partenaire' && offer.created_by === user.id_utilisateur;
}

export function EmploiPage({
  offers,
  loading,
  error,
  currentUser,
  userLocation = null,
  locatingUser = false,
  onLocateUser,
  isFavorite,
  onToggleFavorite,
  onApplyOffer,
  onCreateOffer,
  onUpdateOffer,
  onDeleteOffer,
  onBack,
}: EmploiPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [contractFilter, setContractFilter] = useState<TypeContrat | 'ALL'>('ALL');
  const [nearbyOnly, setNearbyOnly] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingOffer, setEditingOffer] = useState<Offer | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [appliedIds, setAppliedIds] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);

  const canPublish = canCreateOffer(currentUser);

  const filteredOffers = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    return offers.filter((offer) => {
      if (contractFilter !== 'ALL' && offer.type_contrat !== contractFilter) {
        return false;
      }
      if (!needle) return true;
      return [
        offer.intitule_poste,
        offer.description,
        offer.nom_entreprise,
        offer.localisation,
        offer.type_contrat,
        ...offer.tags,
      ]
        .join(' ')
        .toLowerCase()
        .includes(needle);
    });
  }, [offers, searchQuery, contractFilter]);

  const partitioned = useMemo(
    () =>
      partitionByProximity(
        filteredOffers,
        userLocation,
        (offer) => resolveLocationCoords(offer.localisation),
        PROXIMITY_RADIUS_KM,
      ),
    [filteredOffers, userLocation],
  );

  const orderedEntries = useMemo(() => {
    if (!userLocation) {
      return filteredOffers.map((offer) => ({
        item: offer,
        distanceKm: null as number | null,
        isNearby: false,
      }));
    }
    const nearbyItems = partitioned.nearby.map((entry) => ({
      ...entry,
      isNearby: true,
    }));
    if (nearbyOnly) return nearbyItems;
    return [
      ...nearbyItems,
      ...partitioned.other.map((entry) => ({
        ...entry,
        isNearby: false,
      })),
    ];
  }, [userLocation, partitioned, nearbyOnly, filteredOffers]);

  const totalPages = Math.max(1, Math.ceil(orderedEntries.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedEntries = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return orderedEntries.slice(start, start + PAGE_SIZE);
  }, [orderedEntries, safePage]);

  const countLabel =
    totalPages > 1
      ? `${orderedEntries.length} offres disponibles — Page ${safePage} sur ${totalPages}`
      : `${orderedEntries.length} ${orderedEntries.length <= 1 ? 'offre disponible' : 'offres disponibles'}`;

  const handleOpenCreate = () => {
    setEditingOffer(null);
    setFormError(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (offer: Offer) => {
    setEditingOffer(offer);
    setFormError(null);
    setIsFormOpen(true);
  };

  const handleFormSubmit = async (dto: CreateOfferDTO) => {
    try {
      setSubmitting(true);
      setFormError(null);
      if (editingOffer) {
        await onUpdateOffer(editingOffer.id_offre, dto);
        setFeedback(`L'offre « ${dto.intitule_poste} » a été mise à jour.`);
      } else {
        await onCreateOffer(dto);
        setFeedback(`L'offre « ${dto.intitule_poste} » est maintenant publiée.`);
      }
      setIsFormOpen(false);
      setEditingOffer(null);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : "Impossible d'enregistrer l'offre.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      setDeletingId(id);
      await onDeleteOffer(id);
      setFeedback("L'offre a été supprimée.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleApply = async (offer: Offer) => {
    await onApplyOffer(offer);
    setAppliedIds((prev) => (prev.includes(offer.id_offre) ? prev : [...prev, offer.id_offre]));
    setFeedback(`Votre demande d'accompagnement pour « ${offer.intitule_poste} » a bien été envoyée.`);
  };

  return (
    <section aria-labelledby="emploi-heading" className="space-y-6">
      {onBack && (
        <div className="flex items-center gap-3">
          <BackCircleButton label="Retour aux espaces" onClick={onBack} />
          <span className="text-sm font-medium text-ink-muted">Espaces</span>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 id="emploi-heading" className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Offres d&apos;emploi et d&apos;insertion
          </h1>
          <p className="typo-body-small tabular-nums text-ink-muted">{countLabel}</p>
        </div>

        {canPublish && !isFormOpen && (
          <Button variant="cta" onClick={handleOpenCreate}>
            <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
            Publier une offre
          </Button>
        )}
      </div>

      <Card surface="100" padding="md" className="flex flex-col items-center gap-4 bg-surface-tint sm:flex-row">
        <div className="flex h-24 w-24 shrink-0 items-center justify-center">
          <img
            src={FIGMA_ASSETS.spaceEmploi}
            alt="Emploi et opportunités"
            className="h-full w-full object-contain"
          />
        </div>
        <div className="space-y-1 text-center sm:text-left">
          <p className="text-base font-semibold text-ink">Emploi &amp; opportunités</p>
          <p className="text-sm text-ink-muted">
            Offres d&apos;emploi, alternance et immersion près de chez vous en Seine-Saint-Denis.
          </p>
        </div>
      </Card>

      {error && (
        <AlertBanner tone="danger" title="Erreur API">
          {error}
        </AlertBanner>
      )}

      {feedback && (
        <AlertBanner tone="success" onDismiss={() => setFeedback(null)}>
          {feedback}
        </AlertBanner>
      )}

      {isFormOpen && (
        <OfferFormPanel
          initialOffer={editingOffer}
          submitting={submitting}
          error={formError}
          onSubmit={handleFormSubmit}
          onCancel={() => {
            setIsFormOpen(false);
            setEditingOffer(null);
          }}
        />
      )}

      <div className="space-y-3">
        <TextField
          id="emploi-search"
          type="search"
          label="Rechercher une offre"
          hideLabel
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setCurrentPage(1);
          }}
          placeholder="Rechercher : poste, entreprise, ville"
        />

        <SegmentedControl
          ariaLabel="Filtrer par type de contrat"
          value={contractFilter}
          onChange={(next) => {
            setContractFilter(next);
            setCurrentPage(1);
          }}
          options={[
            { value: 'ALL', label: 'Tous les contrats' },
            ...CONTRACT_OPTIONS.map((opt) => ({ value: opt, label: opt })),
          ]}
        />

        {userLocation ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-brand/40 bg-brand-soft/40 px-3 py-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-ink">
              <Badge tone="brand">
                {partitioned.nearby.length}{' '}
                {partitioned.nearby.length > 1 ? 'offres' : 'offre'} à moins de{' '}
                {PROXIMITY_RADIUS_KM} km à vol d&apos;oiseau
              </Badge>
              <span className="text-ink-muted">Triées par proximité</span>
            </div>
            <Button
              variant={nearbyOnly ? 'primary' : 'secondary'}
              size="sm"
              aria-pressed={nearbyOnly}
              onClick={() => {
                setNearbyOnly((prev) => !prev);
                setCurrentPage(1);
              }}
            >
              À proximité (≤ {PROXIMITY_RADIUS_KM} km)
            </Button>
          </div>
        ) : (
          onLocateUser && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-border bg-surface-200 px-3 py-2 text-xs text-ink-muted">
              <span>
                Activez votre position pour mettre en avant les offres à moins de{' '}
                {PROXIMITY_RADIUS_KM} km à vol d&apos;oiseau.
              </span>
              <Button
                variant="secondary"
                size="sm"
                loading={locatingUser}
                onClick={onLocateUser}
              >
                <LocateFixed size={14} strokeWidth={1.75} aria-hidden="true" />
                Me localiser
              </Button>
            </div>
          )
        )}
      </div>

      {loading ? (
        <div className="space-y-3" aria-label="Chargement des offres">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : paginatedEntries.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="Aucune offre ne correspond à votre recherche"
          description="Essayez avec un autre mot-clé ou réinitialisez les filtres."
          action={
            (searchQuery || contractFilter !== 'ALL' || nearbyOnly) && (
              <Button
                variant="secondary"
                onClick={() => {
                  setSearchQuery('');
                  setContractFilter('ALL');
                  setNearbyOnly(false);
                  setCurrentPage(1);
                }}
              >
                Réinitialiser les filtres
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4">
            {paginatedEntries.map(({ item: offer, distanceKm, isNearby }) => (
              <OfferCard
                key={offer.id_offre}
                offer={offer}
                canManage={canManageOffer(currentUser, offer)}
                isFavorite={isFavorite(offer.id_offre)}
                applied={appliedIds.includes(offer.id_offre)}
                deleting={deletingId === offer.id_offre}
                distanceKm={distanceKm}
                isNearby={isNearby}
                onToggleFavorite={(id) => void onToggleFavorite(id)}
                onApply={(selected) => void handleApply(selected)}
                onEdit={handleOpenEdit}
                onDelete={(id) => void handleDelete(id)}
              />
            ))}
          </div>

          <PaginationBar
            currentPage={safePage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        </div>
      )}
    </section>
  );
}
