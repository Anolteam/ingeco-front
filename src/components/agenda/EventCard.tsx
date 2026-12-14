import { Calendar, CheckCircle2, MapPin, Trash2 } from 'lucide-react';
import { Badge, Button, Card, CardContent, CardFooter, CardHeader, CardTitle } from '../ui';
import type { Evenement } from '../../types/agenda';
import { formatEventSchedule, isFinished, parseLocalDateTime } from '../../utils/calendar';
import { formatDistanceKm } from '../../utils/proximity';
import { TYPE_EVENEMENT_META } from './labels';

const SHORT_MONTHS = [
  'janv.',
  'févr.',
  'mars',
  'avr.',
  'mai',
  'juin',
  'juil.',
  'août',
  'sept.',
  'oct.',
  'nov.',
  'déc.',
];

export interface EventCardProps {
  evenement: Evenement;
  isRegistered: boolean;
  isSignedIn: boolean;
  canManage: boolean;
  pending: boolean;
  distanceKm?: number | null;
  isNearby?: boolean;
  onRegister: (id: number) => void;
  onCancelRegistration: (id: number) => void;
  onDelete: (id: number) => void;
  onLoginRequest: () => void;
}

export function EventCard({
  evenement,
  isRegistered,
  isSignedIn,
  canManage,
  pending,
  distanceKm = null,
  isNearby = false,
  onRegister,
  onCancelRegistration,
  onDelete,
  onLoginRequest,
}: EventCardProps) {
  const meta = TYPE_EVENEMENT_META[evenement.type_evenement];
  const TypeIcon = meta.icon;
  const finished = isFinished(evenement);
  const dt = parseLocalDateTime(evenement.date_debut);
  const day = String(dt.getDate()).padStart(2, '0');
  const month = SHORT_MONTHS[dt.getMonth()] ?? '';
  const placesText =
    evenement.places_restantes === 1
      ? '1 place disponible'
      : `${evenement.places_restantes} places disponibles`;

  return (
    <Card
      as="article"
      aria-label={evenement.titre}
      surface="100"
      padding="md"
      className={isNearby ? 'ring-1 ring-brand/40' : undefined}
    >
      <div className="flex items-start gap-3.5">
        <div
          aria-hidden="true"
          className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-[14px] bg-surface-300 text-center"
        >
          <span className="text-lg font-bold leading-5 tabular-nums text-ink">{day}</span>
          <span className="text-xs leading-4 text-ink-muted">{month}</span>
        </div>

        <div className="min-w-0 flex-1">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge tone={meta.tone}>
                  <TypeIcon size={14} strokeWidth={1.75} aria-hidden="true" />
                  {meta.label}
                </Badge>
                {distanceKm !== null && (
                  <Badge tone={isNearby ? 'brand' : 'neutral'}>
                    {isNearby
                      ? `À proximité · ${formatDistanceKm(distanceKm)}`
                      : formatDistanceKm(distanceKm)}
                  </Badge>
                )}
              </div>
              {evenement.complet ? (
                <Badge tone="danger">Complet</Badge>
              ) : (
                <span className="text-xs font-semibold tabular-nums text-ink-muted">
                  {placesText}
                </span>
              )}
            </div>

            <CardTitle className="pt-1">{evenement.titre}</CardTitle>
          </CardHeader>

          <CardContent className="space-y-2">
            <div className="space-y-1 text-xs text-ink-muted">
              <p className="flex items-center gap-1.5">
                <Calendar size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>{formatEventSchedule(evenement)}</span>
              </p>
              <p className="flex items-center gap-1.5">
                <MapPin size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>{evenement.lieu}</span>
              </p>
            </div>

            {isRegistered && (
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-success">
                <CheckCircle2 size={14} strokeWidth={1.75} aria-hidden="true" />
                Vous êtes inscrit(e).
              </p>
            )}
          </CardContent>
        </div>
      </div>

      <CardFooter className="justify-between border-t border-border/70 pt-3">
        <div>
          {finished ? (
            <span className="text-xs font-medium text-ink-muted">Événement terminé</span>
          ) : isRegistered ? (
            <Button
              variant="secondary"
              size="sm"
              loading={pending}
              aria-label={`Annuler mon inscription à ${evenement.titre}`}
              onClick={() => onCancelRegistration(evenement.id_evenement)}
              className="min-h-[44px]"
            >
              Annuler mon inscription
            </Button>
          ) : !isSignedIn ? (
            <Button
              variant="primary"
              size="sm"
              onClick={onLoginRequest}
              className="min-h-[44px]"
            >
              Se connecter pour s&apos;inscrire
            </Button>
          ) : (
            <Button
              variant="cta"
              size="sm"
              disabled={evenement.complet}
              loading={pending}
              aria-label={`Je m'inscris à ${evenement.titre}`}
              onClick={() => onRegister(evenement.id_evenement)}
              className="min-h-[44px]"
            >
              Je m&apos;inscris
            </Button>
          )}
        </div>

        {canManage && (
          <Button
            variant="danger"
            size="sm"
            aria-label={`Supprimer ${evenement.titre}`}
            onClick={() => onDelete(evenement.id_evenement)}
            className="min-h-[44px]"
          >
            <Trash2 size={16} strokeWidth={1.75} aria-hidden="true" />
            Supprimer
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
