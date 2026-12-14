import { Bookmark, Building2, Check, MapPin, Pencil, Send, Trash2 } from 'lucide-react';
import { Badge, Button, Card, CardContent, CardFooter, CardHeader, CardTitle } from '../ui';
import type { Offer, StatutOffre, TypeContrat } from '../../types/offer';
import { formatDistanceKm } from '../../utils/proximity';

const CONTRACT_TONES: Record<TypeContrat, 'brand' | 'accent' | 'success' | 'neutral'> = {
  CDI: 'brand',
  CDD: 'neutral',
  Alternance: 'accent',
  Stage: 'neutral',
  'Immersion PMSMP': 'success',
  'Temps partiel': 'neutral',
};

const STATUS_LABELS: Record<StatutOffre, string> = {
  active: 'Ouverte',
  draft: 'Brouillon',
  closed: 'Clôturée',
};

export interface OfferCardProps {
  offer: Offer;
  canManage: boolean;
  isFavorite: boolean;
  applied: boolean;
  deleting: boolean;
  distanceKm?: number | null;
  isNearby?: boolean;
  onToggleFavorite: (offerId: number) => void;
  onApply: (offer: Offer) => void;
  onEdit: (offer: Offer) => void;
  onDelete: (offerId: number) => void;
}

export function OfferCard({
  offer,
  canManage,
  isFavorite,
  applied,
  deleting,
  distanceKm = null,
  isNearby = false,
  onToggleFavorite,
  onApply,
  onEdit,
  onDelete,
}: OfferCardProps) {
  return (
    <Card
      as="article"
      data-slot="job-listing-card"
      surface="100"
      padding="md"
      className={isNearby ? 'ring-1 ring-brand/40' : undefined}
    >
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1">
            <CardTitle>{offer.intitule_poste}</CardTitle>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-muted">
              <span className="inline-flex items-center gap-1">
                <Building2 size={16} strokeWidth={1.75} aria-hidden="true" />
                {offer.nom_entreprise}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin size={16} strokeWidth={1.75} aria-hidden="true" />
                {offer.localisation}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {distanceKm !== null && (
              <Badge tone={isNearby ? 'brand' : 'neutral'}>
                {isNearby
                  ? `À proximité · ${formatDistanceKm(distanceKm)}`
                  : formatDistanceKm(distanceKm)}
              </Badge>
            )}
            <Badge tone={CONTRACT_TONES[offer.type_contrat]}>{offer.type_contrat}</Badge>
            {offer.statut !== 'active' && (
              <Badge tone="neutral">{STATUS_LABELS[offer.statut]}</Badge>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-2">
        <p className="typo-body-small line-clamp-2 text-ink">{offer.description}</p>
        {offer.salaire && (
          <p className="text-xs font-medium tabular-nums text-ink-muted">{offer.salaire}</p>
        )}
      </CardContent>

      <CardFooter className="justify-between border-t border-border pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={applied ? 'secondary' : 'primary'}
            size="sm"
            onClick={() => onApply(offer)}
            disabled={applied}
            className="min-h-[44px]"
          >
            {applied ? (
              <>
                <Check size={16} strokeWidth={1.75} aria-hidden="true" />
                Demande envoyée
              </>
            ) : (
              <>
                <Send size={16} strokeWidth={1.75} aria-hidden="true" />
                Être accompagné·e
              </>
            )}
          </Button>

          <Button
            variant="ghost"
            size="sm"
            aria-pressed={isFavorite}
            aria-label={isFavorite ? `Retirer ${offer.intitule_poste} des favoris` : `Enregistrer ${offer.intitule_poste} en favori`}
            onClick={() => onToggleFavorite(offer.id_offre)}
            className="min-h-[44px]"
          >
            <Bookmark
              size={16}
              strokeWidth={1.75}
              aria-hidden="true"
              className={isFavorite ? 'fill-[var(--brand)] text-brand' : 'text-ink-muted'}
            />
            <span>{isFavorite ? 'Enregistrée' : 'Favori'}</span>
          </Button>
        </div>

        {canManage && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              aria-label={`Modifier ${offer.intitule_poste}`}
              onClick={() => onEdit(offer)}
              className="min-h-[44px]"
            >
              <Pencil size={16} strokeWidth={1.75} aria-hidden="true" />
              <span>Modifier</span>
            </Button>
            <Button
              variant="danger"
              size="sm"
              aria-label={`Supprimer ${offer.intitule_poste}`}
              loading={deleting}
              onClick={() => onDelete(offer.id_offre)}
              className="min-h-[44px]"
            >
              <Trash2 size={16} strokeWidth={1.75} aria-hidden="true" />
              <span>Supprimer</span>
            </Button>
          </div>
        )}
      </CardFooter>
    </Card>
  );
}
