import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { LocateFixed, MapPin } from 'lucide-react';
import type { PointMobilite, UserGeoPosition } from '../../types/mobilite';
import { CATEGORIE_POINT_META } from '../../utils/mobilite';
import {
  PROXIMITY_RADIUS_KM,
  formatDistanceKm,
  partitionByProximity,
} from '../../utils/proximity';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  SelectField,
  TextField,
  TextareaField,
} from '../ui';
import type { ServiceViewProps } from './FormationView';

export interface DepannageViewProps extends ServiceViewProps {
  userLocation?: UserGeoPosition | null;
  points?: PointMobilite[];
  onLocateUser?: () => void;
}

const INTERVENTIONS = [
  {
    title: 'Entretien du logement & ménage',
    tarif: 'À partir de 12 € / heure (après crédit d’impôt)',
    detail: 'Aide régulière ou ponctuelle pour garder un intérieur sain et confortable.',
  },
  {
    title: 'Courses de première nécessité',
    tarif: 'Forfait solidaire 6 € par livraison',
    detail: 'Récupération et portage de vos courses alimentaires ou de pharmacie à domicile.',
  },
  {
    title: 'Petits travaux & dépannage urgent',
    detail: 'Montage de meuble, joint de robinet, ampoule, petit jardinage en toute confiance.',
    tarif: 'Devis solidaire communiqué avant visite',
  },
];

export function DepannageView({
  onSubmitDemarche,
  userLocation = null,
  points = [],
  onLocateUser,
}: DepannageViewProps) {
  const [prestation, setPrestation] = useState('Courses de première nécessité');
  const [adresse, setAdresse] = useState(userLocation?.address ?? '');
  const userEditedAdresseRef = useRef(false);
  const [disponibilite, setDisponibilite] = useState('');
  const [accesNote, setAccesNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  useEffect(() => {
    if (userLocation?.address && !userEditedAdresseRef.current && !adresse) {
      setAdresse(userLocation.address);
    }
  }, [userLocation?.address, adresse]);

  const { nearby: nearbyPoints } = useMemo(
    () =>
      partitionByProximity(
        points,
        userLocation,
        (pt) => ({ latitude: pt.latitude, longitude: pt.longitude }),
        PROXIMITY_RADIUS_KM,
      ),
    [points, userLocation],
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await onSubmitDemarche(
        'demande_depannage',
        `${prestation} — ${adresse.trim()}`,
      );
      setConfirmation(
        `Votre demande pour « ${prestation} » est enregistrée. Statut : En attente d'attribution d'intervenant·e.`,
      );
      setAdresse('');
      setDisponibilite('');
      setAccesNote('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <h2 className="typo-h2 text-ink">Services de Proximité · Direct Dépann&apos;Age</h2>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {INTERVENTIONS.map((item) => (
          <Card key={item.title} surface="200" padding="md">
            <CardHeader>
              <Badge tone="success">{item.tarif}</Badge>
              <CardTitle>{item.title}</CardTitle>
              <CardDescription>{item.detail}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>

      {userLocation ? (
        <Card surface="100" padding="md" className="space-y-3 ring-1 ring-brand/40">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-ink">
              Points de proximité dans un rayon de {PROXIMITY_RADIUS_KM} km à vol d&apos;oiseau
            </h3>
            <Badge tone="brand">
              {nearbyPoints.length} {nearbyPoints.length > 1 ? 'points' : 'point'}
            </Badge>
          </div>
          {nearbyPoints.length > 0 ? (
            <ul className="grid auto-rows-fr grid-cols-1 gap-2 sm:grid-cols-2">
              {nearbyPoints.map(({ item: pt, distanceKm }) => {
                const meta = CATEGORIE_POINT_META[pt.categorie];
                return (
                  <li
                    key={pt.id_point}
                    className="flex h-full min-h-[88px] flex-col justify-between gap-2 rounded-[var(--radius-sm)] border border-brand/30 bg-brand-soft/30 p-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span title={pt.nom} className="line-clamp-2 text-xs font-semibold text-ink">
                        {pt.nom}
                      </span>
                      <Badge tone="brand" className="shrink-0">
                        {formatDistanceKm(distanceKm)}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-ink-muted">
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={11} strokeWidth={1.75} aria-hidden="true" />
                        {pt.adresse}, {pt.commune}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-xs text-ink-muted">
              Aucun point référencé dans un rayon de {PROXIMITY_RADIUS_KM} km à vol d&apos;oiseau.
            </p>
          )}
        </Card>
      ) : (
        points.length > 0 &&
        onLocateUser && (
          <Card surface="200" padding="sm">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
              <span>
                Activez votre position pour afficher tous les points à moins de{' '}
                {PROXIMITY_RADIUS_KM} km à vol d&apos;oiseau.
              </span>
              <Button variant="secondary" size="sm" onClick={onLocateUser}>
                <LocateFixed size={14} strokeWidth={1.75} aria-hidden="true" />
                Me localiser
              </Button>
            </div>
          </Card>
        )
      )}

      <Card surface="100" padding="lg">
        <CardHeader>
          <CardTitle>Commander une intervention à domicile</CardTitle>
          <CardDescription>
            Indiquez votre adresse et vos disponibilités pour recevoir une confirmation rapide.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {confirmation && (
            <AlertBanner tone="success" className="mb-4" onDismiss={() => setConfirmation(null)}>
              {confirmation}
            </AlertBanner>
          )}
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <SelectField
              id="dep-prestation"
              label="Nature du besoin"
              value={prestation}
              onChange={(e) => setPrestation(e.target.value)}
              options={INTERVENTIONS.map((i) => ({ value: i.title, label: i.title }))}
            />
            <TextField
              id="dep-adresse"
              label="Adresse d'intervention (93)"
              required
              value={adresse}
              onChange={(e) => {
                userEditedAdresseRef.current = true;
                setAdresse(e.target.value);
              }}
              placeholder="Ex. 14 Rue Carnot, Aulnay-sous-Bois"
            />
            <TextField
              id="dep-dispo"
              label="Disponibilités souhaitées"
              required
              value={disponibilite}
              onChange={(e) => setDisponibilite(e.target.value)}
              placeholder="Ex. Mardi ou jeudi matin entre 9h et 12h"
            />
            <TextareaField
              id="dep-acces"
              label="Précisions d'accès ou téléphone"
              value={accesNote}
              onChange={(e) => setAccesNote(e.target.value)}
              placeholder="Interphone, étage ou numéro pour vous joindre"
            />
            <Button type="submit" variant="cta" loading={submitting}>
              Valider ma demande d&apos;intervention
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
