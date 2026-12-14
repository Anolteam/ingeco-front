import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { LocateFixed, Map, Radio, Star, Ticket } from 'lucide-react';
import type {
  BonTransport,
  CreateTrajetDTO,
  Itineraire,
  LiveConnectionState,
  TrajetReservation,
  TrajetSuiviLive,
} from '../../types/mobilite';
import {
  STATUT_TRAJET_META,
  extractIsoDate,
  formatDateHeureTrajet,
  formatEuro,
} from '../../utils/mobilite';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CheckboxField,
  SelectField,
  TextField,
} from '../ui';
import { AddressAutocompleteInput } from './AddressAutocompleteInput';
import { MobiliteMap } from './MobiliteMap';

function formatLocalDateOffset(offsetDays: number): string {
  const target = new Date();
  target.setDate(target.getDate() + offsetDays);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${target.getFullYear()}-${pad(target.getMonth() + 1)}-${pad(target.getDate())}`;
}

function nextQuarterHourPlus30Min(): string {
  const future = new Date(Date.now() + 30 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(future.getHours())}:${pad(future.getMinutes())}`;
}

export interface ReservationUsagerSectionProps {
  bons: BonTransport[];
  trajets: TrajetReservation[];
  previewedRoute: Itineraire | null;
  resolvingRouteId?: number | null;
  pendingAction: boolean;
  prefill?: { depart: string; arrivee: string; motif: string } | null;
  defaultDepartAddress?: string;
  locatingUser?: boolean;
  onUseMyLocation?: () => void;
  liveTracking?: TrajetSuiviLive | null;
  liveConnectionState?: LiveConnectionState;
  showMap?: boolean;
  trackedTrajetId?: number | null;
  onSelectTrackedTrajet?: (id: number | null) => void;
  onPreviewRoute: (depart: string, arrivee: string) => Promise<Itineraire>;
  onResolveRoute?: (trajet: TrajetReservation) => Promise<Itineraire | undefined>;
  onBookTrajet: (dto: CreateTrajetDTO) => Promise<TrajetReservation | undefined>;
  onCancelTrajet: (idTrajet: number) => Promise<TrajetReservation | undefined>;
  onRateTrajet: (idTrajet: number, note: number) => Promise<TrajetReservation | undefined>;
}

export function ReservationUsagerSection({
  bons,
  trajets,
  previewedRoute,
  resolvingRouteId = null,
  pendingAction,
  prefill = null,
  defaultDepartAddress = '',
  locatingUser = false,
  onUseMyLocation,
  liveTracking = null,
  liveConnectionState = 'idle',
  showMap = true,
  trackedTrajetId: controlledTrackedId,
  onSelectTrackedTrajet,
  onPreviewRoute,
  onResolveRoute,
  onBookTrajet,
  onCancelTrajet,
  onRateTrajet,
}: ReservationUsagerSectionProps) {
  const todayIso = useMemo(() => formatLocalDateOffset(0), []);
  const [depart, setDepart] = useState(prefill?.depart || defaultDepartAddress || '');
  const [arrivee, setArrivee] = useState(prefill?.arrivee ?? '');
  const [dateCourse, setDateCourse] = useState(() => formatLocalDateOffset(1));
  const [heureDepart, setHeureDepart] = useState('09:30');
  const [motif, setMotif] = useState(prefill?.motif ?? '');
  const [besoinPmr, setBesoinPmr] = useState(false);
  const [selectedBonCode, setSelectedBonCode] = useState('');
  const [uncontrolledTrackedId, setUncontrolledTrackedId] = useState<number | null>(null);
  const [filterDate, setFilterDate] = useState('');
  const lastPreviewPairRef = useRef<string>('');
  const userEditedDepartRef = useRef<boolean>(false);

  const trackedTrajetId =
    controlledTrackedId !== undefined ? controlledTrackedId : uncontrolledTrackedId;
  const setTrackedId = (id: number | null) => {
    setUncontrolledTrackedId(id);
    onSelectTrackedTrajet?.(id);
  };

  useEffect(() => {
    if (prefill) {
      if (prefill.depart) setDepart(prefill.depart);
      if (prefill.arrivee) setArrivee(prefill.arrivee);
      if (prefill.motif) setMotif(prefill.motif);
    }
  }, [prefill]);

  useEffect(() => {
    if (defaultDepartAddress && !userEditedDepartRef.current && !depart) {
      setDepart(defaultDepartAddress);
    }
  }, [defaultDepartAddress, depart]);

  useEffect(() => {
    const cleanDepart = depart.trim();
    const cleanArrivee = arrivee.trim();
    if (cleanDepart.length < 5 || cleanArrivee.length < 5) return;
    const pairKey = `${cleanDepart}=>${cleanArrivee}`;
    if (lastPreviewPairRef.current === pairKey) return;

    const timer = setTimeout(() => {
      lastPreviewPairRef.current = pairKey;
      void onPreviewRoute(cleanDepart, cleanArrivee).catch(() => {});
    }, 200);

    return () => clearTimeout(timer);
  }, [depart, arrivee, onPreviewRoute]);

  const activeBons = useMemo(() => bons.filter((b) => b.statut === 'actif'), [bons]);
  const effectiveBonCode = selectedBonCode || activeBons[0]?.code_bon || '';
  const selectedBon = useMemo(
    () => activeBons.find((b) => b.code_bon === effectiveBonCode) ?? null,
    [activeBons, effectiveBonCode],
  );

  const filteredTrajets = useMemo(() => {
    if (!filterDate) return trajets;
    return trajets.filter((t) => extractIsoDate(t.date_heure_depart) === filterDate);
  }, [trajets, filterDate]);

  const trackedTrajet = useMemo(
    () => trajets.find((t) => t.id_trajet === trackedTrajetId) ?? null,
    [trajets, trackedTrajetId],
  );

  useEffect(() => {
    if (!trackedTrajet || !onResolveRoute) return;
    if (
      trackedTrajet.itineraire.source_calcul !== 'osrm' ||
      trackedTrajet.itineraire.geometrie.length <= 6
    ) {
      void onResolveRoute(trackedTrajet);
    }
  }, [trackedTrajet, onResolveRoute]);

  const displayedRoute = trackedTrajet ? trackedTrajet.itineraire : previewedRoute;

  const estimatedRest = useMemo(() => {
    if (!previewedRoute) return null;
    const total = Number(previewedRoute.tarif_solidaire_estime);
    const credit = selectedBon ? Number(selectedBon.montant_charge) : 0;
    return Math.max(total - credit, 0);
  }, [previewedRoute, selectedBon]);

  const handleQuickDate = (offsetDays: number) => {
    const picked = formatLocalDateOffset(offsetDays);
    setDateCourse(picked);
    if (offsetDays === 0) {
      const safeTodayTime = nextQuarterHourPlus30Min();
      if (heureDepart < safeTodayTime) {
        setHeureDepart(safeTodayTime);
      }
    }
  };

  const handleBook = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const created = await onBookTrajet({
      adresse_depart: depart.trim(),
      adresse_arrivee: arrivee.trim(),
      date_heure_depart: `${dateCourse}T${heureDepart}:00`,
      besoin_pmr: besoinPmr,
      code_bon: effectiveBonCode || null,
      canal_reservation: 'web',
      motif_deplacement: motif.trim() || null,
    });
    if (created) {
      setTrackedId(created.id_trajet);
    }
  };

  return (
    <div className="space-y-4">
      <AlertBanner tone="info">
        <span className="inline-flex items-center gap-2 text-xs font-medium tabular-nums">
          <Ticket size={14} strokeWidth={1.75} aria-hidden="true" />
          {activeBons.length} bon(s) transport actif(s)
          {selectedBon ? ` (${formatEuro(selectedBon.montant_charge)})` : ''}
        </span>
      </AlertBanner>

      <Card surface="200" padding="md">
        <CardHeader className="pb-2">
          <CardTitle>Réserver un trajet solidaire</CardTitle>
        </CardHeader>

        <CardContent>
          <form onSubmit={(e) => void handleBook(e)} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <AddressAutocompleteInput
                  id="ride-depart"
                  label="Adresse de départ"
                  required
                  value={depart}
                  onChange={(val) => {
                    userEditedDepartRef.current = true;
                    setDepart(val);
                  }}
                  onSelectSuggestion={(item) => {
                    userEditedDepartRef.current = true;
                    if (arrivee.trim().length >= 5) {
                      lastPreviewPairRef.current = `${item.label}=>${arrivee.trim()}`;
                      void onPreviewRoute(item.label, arrivee.trim()).catch(() => {});
                    }
                  }}
                  placeholder="Ex. 12 Rue de la République, Saint-Denis"
                />
                {onUseMyLocation && (
                  <button
                    type="button"
                    onClick={() => {
                      userEditedDepartRef.current = false;
                      if (defaultDepartAddress) {
                        setDepart(defaultDepartAddress);
                      } else {
                        onUseMyLocation();
                      }
                    }}
                    disabled={locatingUser}
                    className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline disabled:opacity-60"
                  >
                    <LocateFixed size={13} strokeWidth={1.75} aria-hidden="true" />
                    <span>{locatingUser ? 'Localisation en cours…' : 'Ma position actuelle'}</span>
                  </button>
                )}
              </div>
              <AddressAutocompleteInput
                id="ride-arrivee"
                label="Adresse d'arrivée"
                required
                value={arrivee}
                onChange={setArrivee}
                onSelectSuggestion={(item) => {
                  if (depart.trim().length >= 5) {
                    lastPreviewPairRef.current = `${depart.trim()}=>${item.label}`;
                    void onPreviewRoute(depart.trim(), item.label).catch(() => {});
                  }
                }}
                placeholder="Ex. 3 Esplanade Jean Moulin, Bobigny"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <Button variant="secondary" size="sm" onClick={() => handleQuickDate(0)}>
                Aujourd&apos;hui
              </Button>
              <Button variant="secondary" size="sm" onClick={() => handleQuickDate(1)}>
                Demain
              </Button>
              <Button variant="secondary" size="sm" onClick={() => handleQuickDate(2)}>
                Dans 2 jours
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  if (depart.trim() && arrivee.trim()) {
                    void onPreviewRoute(depart.trim(), arrivee.trim()).catch(() => {});
                  }
                }}
              >
                <Map size={14} strokeWidth={1.75} aria-hidden="true" />
                Calculer l&apos;itinéraire
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <TextField
                id="ride-date"
                type="date"
                label="Date de la course"
                required
                min={todayIso}
                value={dateCourse}
                onChange={(e) => setDateCourse(e.target.value)}
              />
              <TextField
                id="ride-heure"
                type="time"
                label="Heure de départ"
                required
                value={heureDepart}
                onChange={(e) => setHeureDepart(e.target.value)}
              />
              <TextField
                id="ride-motif"
                label="Motif du trajet"
                value={motif}
                onChange={(e) => setMotif(e.target.value)}
                placeholder="Ex. Entretien, formation"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {activeBons.length > 0 && (
                <SelectField
                  id="ride-bon"
                  label="Bon transport à appliquer"
                  value={effectiveBonCode}
                  onChange={(e) => setSelectedBonCode(e.target.value)}
                  options={activeBons.map((bon) => ({
                    value: bon.code_bon,
                    label: `${bon.code_bon} (${formatEuro(bon.montant_charge)})`,
                  }))}
                />
              )}
              <div className="flex items-end">
                <CheckboxField
                  label="Véhicule accessible PMR"
                  checked={besoinPmr}
                  onChange={setBesoinPmr}
                />
              </div>
            </div>

            {estimatedRest !== null && (
              <p className="text-sm font-semibold tabular-nums text-ink">
                Reste à charge estimé : {formatEuro(estimatedRest)}
              </p>
            )}

            <Button type="submit" variant="cta" fullWidth loading={pendingAction}>
              Confirmer ma demande de trajet
            </Button>
          </form>
        </CardContent>
      </Card>

      {showMap && (
        <MobiliteMap
          points={[]}
          itineraire={displayedRoute}
          routeKey={trackedTrajet ? `ride-${trackedTrajet.id_trajet}` : 'preview'}
          loadingRoute={resolvingRouteId !== null && resolvingRouteId === trackedTrajet?.id_trajet}
          statutTrajet={trackedTrajet?.statut_trajet}
          nomChauffeur={trackedTrajet?.nom_chauffeur}
          liveTracking={liveTracking}
          liveConnectionState={liveConnectionState}
        />
      )}

      {trackedTrajet &&
        (trackedTrajet.statut_trajet === 'en_attente' ||
          trackedTrajet.statut_trajet === 'confirmee' ||
          trackedTrajet.statut_trajet === 'en_cours') && (
          <Card
            surface="brand-soft"
            padding="sm"
            aria-label="Suivi de course en direct"
            className="space-y-2 border border-brand/30"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink">
                <Radio size={15} strokeWidth={2} className="text-brand" aria-hidden="true" />
                Suivi de course en direct
              </span>
              <div className="flex items-center gap-1.5">
                <Badge tone={liveConnectionState === 'live' ? 'success' : 'accent'}>
                  {liveConnectionState === 'live'
                    ? 'En direct'
                    : liveConnectionState === 'reconnecting'
                      ? 'Reconnexion…'
                      : STATUT_TRAJET_META[trackedTrajet.statut_trajet].label}
                </Badge>
                <Button variant="ghost" size="sm" onClick={() => setTrackedId(null)}>
                  Arrêter le suivi
                </Button>
              </div>
            </div>

            {liveTracking ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums text-ink">
                  <span>
                    {liveTracking.distance_restante_km.toFixed(1)} km restants · ~
                    {liveTracking.eta_minutes} min
                  </span>
                  <span className="font-semibold">{liveTracking.progression_pct}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-surface-100">
                  <div
                    className="h-full rounded-full bg-brand transition-[width] duration-300"
                    style={{ width: `${Math.min(Math.max(liveTracking.progression_pct, 4), 100)}%` }}
                  />
                </div>
                <p className="text-xs text-ink-muted">
                  {liveTracking.nom_chauffeur
                    ? `${liveTracking.nom_chauffeur}${liveTracking.vehicule_resume ? ` · ${liveTracking.vehicule_resume}` : ''}`
                    : 'Recherche d’un chauffeur solidaire disponible…'}
                </p>
              </>
            ) : (
              <p className="text-xs text-ink-muted">
                Connexion au flux temps réel de la course #{trackedTrajet.id_trajet}…
              </p>
            )}
          </Card>
        )}

      {trajets.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h3 className="typo-h3 text-ink">Mes trajets solidaires ({filteredTrajets.length})</h3>
            <div className="flex items-end gap-2">
              <TextField
                id="ride-filter-date"
                type="date"
                label="Filtrer par date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
              />
              {filterDate && (
                <Button variant="secondary" size="sm" onClick={() => setFilterDate('')}>
                  Toutes
                </Button>
              )}
            </div>
          </div>

          <ul className="space-y-2.5">
            {filteredTrajets.map((trajet) => {
              const meta = STATUT_TRAJET_META[trajet.statut_trajet];
              return (
                <li key={trajet.id_trajet}>
                  <Card surface="200" padding="sm" className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold tabular-nums text-ink">
                        {formatDateHeureTrajet(trajet.date_heure_depart)}
                      </span>
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                    </div>

                    <p className="text-sm text-ink">
                      {trajet.adresse_depart} → {trajet.adresse_arrivee}
                    </p>

                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs tabular-nums text-ink-muted">
                      <span>{formatEuro(trajet.tarif_total)}</span>
                      <span>Reste : {formatEuro(trajet.reste_a_charger_usager)}</span>
                      {trajet.nom_chauffeur && <span>{trajet.nom_chauffeur}</span>}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <Button
                        variant={trackedTrajetId === trajet.id_trajet ? 'primary' : 'secondary'}
                        size="sm"
                        onClick={() => setTrackedId(trajet.id_trajet)}
                      >
                        {trajet.statut_trajet === 'en_attente' ||
                        trajet.statut_trajet === 'confirmee' ||
                        trajet.statut_trajet === 'en_cours'
                          ? 'Suivre en direct'
                          : 'Voir le trajet du chauffeur sur la carte'}
                      </Button>

                      {(trajet.statut_trajet === 'en_attente' ||
                        trajet.statut_trajet === 'confirmee') && (
                        <Button
                          variant="danger"
                          size="sm"
                          disabled={pendingAction}
                          onClick={() => void onCancelTrajet(trajet.id_trajet)}
                        >
                          Annuler
                        </Button>
                      )}

                      {trajet.statut_trajet === 'terminee' &&
                        (trajet.note_evaluation ? (
                          <Badge tone="success" className="tabular-nums">
                            Note attribuée : {trajet.note_evaluation}/5
                          </Badge>
                        ) : (
                          <div
                            className="flex flex-wrap items-center gap-1"
                            role="group"
                            aria-label="Noter le trajet"
                          >
                            {[1, 2, 3, 4, 5].map((note) => (
                              <Button
                                key={note}
                                variant="secondary"
                                size="sm"
                                aria-label={`Noter ${note} sur 5`}
                                disabled={pendingAction}
                                onClick={() => void onRateTrajet(trajet.id_trajet, note)}
                              >
                                <Star size={14} strokeWidth={1.75} aria-hidden="true" />
                                <span className="tabular-nums">{note}</span>
                              </Button>
                            ))}
                          </div>
                        ))}
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
