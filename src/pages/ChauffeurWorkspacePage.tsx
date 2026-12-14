import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Car, ChevronDown, ChevronUp, Navigation, Radio, Shield } from 'lucide-react';
import { EspaceChauffeurSection } from '../components/mobilite/EspaceChauffeurSection';
import { MobiliteMap } from '../components/mobilite/MobiliteMap';
import { SupervisionAdminSection } from '../components/mobilite/SupervisionAdminSection';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CheckboxField,
  SegmentedControl,
  TextField,
} from '../components/ui';
import { useIsMobile } from '../hooks/useIsMobile';
import { useLiveRideTracking } from '../hooks/useLiveRideTracking';
import { useMobiliteTransport } from '../hooks/useMobiliteTransport';
import { useUserLocation } from '../hooks/useUserLocation';
import { mobiliteService } from '../services/mobiliteService';
import type { UserRead } from '../types/auth';
import type { PointMobilite, TrajetReservation } from '../types/mobilite';
import {
  STATUT_TRAJET_META,
  extractIsoDate,
  formatDateHeureTrajet,
  formatEuro,
} from '../utils/mobilite';

type WorkspaceMode = 'chauffeur' | 'admin';
type CourseScope = 'ALL' | 'PROPOSED' | 'ASSIGNED';

function courseToPickupPin(course: TrajetReservation): PointMobilite {
  return {
    id_point: course.id_trajet,
    nom: `Course #${course.id_trajet} — ${course.adresse_depart}`,
    categorie: 'transport_commun',
    description: `${course.adresse_depart} → ${course.adresse_arrivee}`,
    adresse: course.adresse_depart,
    commune: 'Seine-Saint-Denis',
    code_postal: '93000',
    latitude: course.itineraire.depart_lat,
    longitude: course.itineraire.depart_lon,
    accessible_pmr: course.besoin_pmr,
    horaires: formatDateHeureTrajet(course.date_heure_depart),
    lien_externe: null,
    created_by: course.id_usager,
  };
}

export interface ChauffeurWorkspacePageProps {
  user: UserRead;
  token: string;
  onBackToProfile: () => void;
}

export function ChauffeurWorkspacePage({
  user,
  token,
  onBackToProfile,
}: ChauffeurWorkspacePageProps) {
  const isMobile = useIsMobile();
  const userLocation = useUserLocation();
  const transport = useMobiliteTransport(token, user);
  const isAdmin = user.type_profil === 'admin';
  const [mode, setMode] = useState<WorkspaceMode>('chauffeur');
  const [scope, setScope] = useState<CourseScope>('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const [adminSelectedTrajet, setAdminSelectedTrajet] = useState<TrajetReservation | null>(null);
  const [sheetOpen, setSheetOpen] = useState(true);
  const [sharingGps, setSharingGps] = useState(false);
  const [gpsConsentChecked, setGpsConsentChecked] = useState(false);
  const [gpsNotice, setGpsNotice] = useState<string | null>(null);
  const lastGpsPushAtRef = useRef<number>(0);
  const demoStepByCourseRef = useRef<Record<number, number>>({});

  const proposedCount = useMemo(
    () =>
      transport.courses.filter((c) => c.statut_trajet === 'en_attente' && c.id_chauffeur === null)
        .length,
    [transport.courses],
  );

  const filteredCourses = useMemo(() => {
    const base = transport.courses.filter((course) => {
      if (dateFilter && extractIsoDate(course.date_heure_depart) !== dateFilter) {
        return false;
      }
      if (scope === 'PROPOSED') {
        return course.statut_trajet === 'en_attente' && course.id_chauffeur === null;
      }
      if (scope === 'ASSIGNED') {
        return course.id_chauffeur !== null;
      }
      return true;
    });

    const priority = (statut: TrajetReservation['statut_trajet']) => {
      if (statut === 'en_cours') return 0;
      if (statut === 'confirmee') return 1;
      if (statut === 'en_attente') return 2;
      return 3;
    };

    return [...base].sort((a, b) => priority(a.statut_trajet) - priority(b.statut_trajet));
  }, [transport.courses, dateFilter, scope]);

  const selectedCourse = useMemo(
    () => filteredCourses.find((c) => c.id_trajet === selectedCourseId) ?? filteredCourses[0] ?? null,
    [filteredCourses, selectedCourseId],
  );

  const activeAdminTrajet = adminSelectedTrajet ?? transport.adminTrajets[0] ?? null;
  const resolveCourseRoute = transport.resolveCourseRoute;
  const watchedTrajet = mode === 'admin' ? activeAdminTrajet : selectedCourse;
  const isLiveWatchable = Boolean(
    watchedTrajet &&
      (watchedTrajet.statut_trajet === 'confirmee' || watchedTrajet.statut_trajet === 'en_cours'),
  );

  const live = useLiveRideTracking({
    trajetId: watchedTrajet?.id_trajet ?? null,
    token,
    enabled: isLiveWatchable,
    onStatusChange: () => {
      void transport.refresh?.();
    },
  });

  const refreshLive = live.refreshNow;
  const activeCourseId = selectedCourse?.id_trajet ?? null;

  useEffect(() => {
    if (!sharingGps || activeCourseId === null || !isLiveWatchable) return;
    if (
      typeof navigator === 'undefined' ||
      !('geolocation' in navigator) ||
      typeof navigator.geolocation?.watchPosition !== 'function'
    ) {
      setGpsNotice('Géolocalisation GPS indisponible sur cet appareil.');
      setSharingGps(false);
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const now = Date.now();
        if (now - lastGpsPushAtRef.current < 3000) return;
        lastGpsPushAtRef.current = now;
        const speedKmh =
          typeof pos.coords.speed === 'number' && pos.coords.speed >= 0
            ? Math.round(pos.coords.speed * 3.6)
            : undefined;
        void mobiliteService
          .updateTrajetPosition(
            activeCourseId,
            {
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
              heading: typeof pos.coords.heading === 'number' ? pos.coords.heading : undefined,
              speed_kmh: speedKmh,
            },
            token,
          )
          .then(() => {
            setGpsNotice(null);
            void refreshLive();
          })
          .catch(() => {});
      },
      () => {
        setGpsNotice('Impossible de lire la position GPS en direct.');
      },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 },
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [sharingGps, activeCourseId, isLiveWatchable, token, refreshLive]);

  const stopAndPurgeGps = async (trajetId: number) => {
    setSharingGps(false);
    try {
      await mobiliteService.clearTrajetPosition(trajetId, token);
      setGpsNotice('Partage GPS arrêté et dernière position effacée immédiatement.');
      await refreshLive();
    } catch {
      // Ignore network/404 cleanup failure while stopping local watch
    }
  };

  const handleAdvanceDemoPosition = async (course: TrajetReservation) => {
    const pts = course.itineraire.geometrie;
    if (pts.length === 0) return;
    const prevIdx = demoStepByCourseRef.current[course.id_trajet] ?? 0;
    const nextIdx = Math.min(prevIdx + 1, pts.length - 1);
    demoStepByCourseRef.current[course.id_trajet] = nextIdx;
    const [latitude, longitude] = pts[nextIdx];
    try {
      await mobiliteService.updateTrajetPosition(
        course.id_trajet,
        { latitude, longitude, speed_kmh: 28 },
        token,
      );
      setGpsNotice(null);
      await live.refreshNow();
    } catch {
      setGpsNotice("Impossible d'envoyer la position de démonstration.");
    }
  };

  useEffect(() => {
    if (mode !== 'chauffeur' || !selectedCourse || !resolveCourseRoute) return;
    if (
      selectedCourse.itineraire.source_calcul !== 'osrm' ||
      selectedCourse.itineraire.geometrie.length <= 6
    ) {
      void resolveCourseRoute(selectedCourse);
    }
  }, [mode, selectedCourse, resolveCourseRoute]);

  const coursePins = useMemo(() => filteredCourses.map(courseToPickupPin), [filteredCourses]);
  const mapRoute = mode === 'admin' ? activeAdminTrajet?.itineraire ?? null : selectedCourse?.itineraire ?? null;
  const mapStatus = mode === 'admin' ? activeAdminTrajet?.statut_trajet : selectedCourse?.statut_trajet;
  const mapDriverName =
    mode === 'admin'
      ? activeAdminTrajet?.nom_chauffeur
      : selectedCourse?.nom_chauffeur ?? `${user.prenom} ${user.nom}`;

  return (
    <section
      data-slot="chauffeur-workspace-page"
      aria-labelledby="chauffeur-workspace-heading"
      className="relative h-dvh w-screen overflow-hidden"
    >
      <h1 id="chauffeur-workspace-heading" className="sr-only">
        Mon Espace Chauffeur
      </h1>

      <MobiliteMap
        fullScreen
        hideZoomControl={isMobile}
        points={mode === 'chauffeur' && !selectedCourse ? coursePins : []}
        itineraire={mapRoute}
        routeKey={
          mode === 'admin'
            ? activeAdminTrajet
              ? `admin-${activeAdminTrajet.id_trajet}`
              : 'admin-empty'
            : selectedCourse
              ? `course-${selectedCourse.id_trajet}`
              : 'course-pins'
        }
        loadingRoute={
          mode === 'chauffeur' &&
          transport.resolvingRouteId !== null &&
          transport.resolvingRouteId === selectedCourse?.id_trajet
        }
        statutTrajet={mapStatus}
        nomChauffeur={mapDriverName}
        userLocation={userLocation.position}
        liveTracking={live.liveTracking}
        liveConnectionState={live.connectionState}
        mapAriaLabel={
          mode === 'admin'
            ? 'Carte de supervision admin'
            : 'Carte des courses chauffeur en Seine-Saint-Denis'
        }
      />

      {/* Contrôle flottant Uber Driver : Retour + En ligne / Hors ligne + bascule Admin */}
      <div className="pointer-events-none fixed inset-x-3 top-4 z-[var(--z-map-overlay)] sm:inset-x-5 lg:top-[84px]">
        <div className="pointer-events-auto mx-auto flex w-full max-w-md flex-col items-center gap-2">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={onBackToProfile}
              className="min-h-[44px] bg-surface-100"
            >
              <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
              <span>Retour</span>
            </Button>

            <EspaceChauffeurSection
              profil={transport.chauffeurProfil}
              pendingAction={transport.pendingAction}
              onToggleDisponibilite={transport.toggleDisponibilite}
            />
          </div>

          {isAdmin && (
            <div className="rounded-md border border-border bg-surface-100 p-1">
              <SegmentedControl
                ariaLabel="Mode espace dédié"
                value={mode}
                onChange={setMode}
                options={[
                  { value: 'chauffeur', label: 'Chauffeur', icon: Car },
                  { value: 'admin', label: 'Supervision Admin', icon: Shield },
                ]}
              />
            </div>
          )}

          {transport.error && (
            <div className="w-full">
              <AlertBanner tone="danger" title="Erreur" onDismiss={transport.clearFeedback}>
                {transport.error}
              </AlertBanner>
            </div>
          )}

          {transport.successMessage && (
            <div className="w-full">
              <AlertBanner tone="success" onDismiss={transport.clearFeedback}>
                {transport.successMessage}
              </AlertBanner>
            </div>
          )}

          {gpsNotice && (
            <div className="w-full">
              <AlertBanner tone="danger" onDismiss={() => setGpsNotice(null)}>
                {gpsNotice}
              </AlertBanner>
            </div>
          )}
        </div>
      </div>

      {/* Bottom-sheet minimaliste Chauffeur / Supervision Admin */}
      <div className="pointer-events-none fixed inset-x-3 bottom-[84px] z-[var(--z-map-overlay)] sm:inset-x-5 lg:bottom-5">
        <div className="pointer-events-auto mx-auto w-full max-w-xl overflow-hidden rounded-[var(--card-radius)] bg-surface-100 shadow-soft">
          <div className="flex items-center justify-between gap-2 border-b border-border/60 px-4 py-2">
            <span className="text-sm font-semibold tabular-nums text-ink">
              {mode === 'admin'
                ? `Supervision (${transport.adminTrajets.length})`
                : `Courses (${filteredCourses.length})`}
            </span>
            <Button
              variant="ghost"
              size="sm"
              aria-expanded={sheetOpen}
              onClick={() => setSheetOpen((prev) => !prev)}
              className="min-h-[36px]"
            >
              {sheetOpen ? (
                <>
                  <span>Réduire</span>
                  <ChevronDown size={16} strokeWidth={1.75} aria-hidden="true" />
                </>
              ) : (
                <>
                  <span>Afficher</span>
                  <ChevronUp size={16} strokeWidth={1.75} aria-hidden="true" />
                </>
              )}
            </Button>
          </div>

          {sheetOpen && (
            <div className="max-h-[44dvh] space-y-3 overflow-y-auto p-3.5 sm:p-4">
              {mode === 'admin' && isAdmin ? (
                <SupervisionAdminSection
                  trajets={transport.adminTrajets}
                  pendingAction={transport.pendingAction}
                  showMap={false}
                  onSelectTrajet={setAdminSelectedTrajet}
                  onCancelTrajet={transport.cancelTrajet}
                  onIssueBon={transport.issueBon}
                />
              ) : (
                <>
                  <div className="flex flex-wrap items-end justify-between gap-2">
                    <SegmentedControl
                      ariaLabel="Filtrer les courses chauffeur"
                      value={scope}
                      onChange={setScope}
                      options={[
                        { value: 'ALL', label: `Toutes (${transport.courses.length})` },
                        { value: 'PROPOSED', label: `Courses proposées (${proposedCount})` },
                        { value: 'ASSIGNED', label: 'Mes courses' },
                      ]}
                    />

                    <div className="flex items-end gap-2">
                      <TextField
                        id="chauffeur-filter-date"
                        type="date"
                        label="Filtrer par date"
                        value={dateFilter}
                        onChange={(e) => setDateFilter(e.target.value)}
                      />
                      {dateFilter && (
                        <Button variant="secondary" size="sm" onClick={() => setDateFilter('')}>
                          Toutes
                        </Button>
                      )}
                    </div>
                  </div>

                  <ul className="space-y-2.5">
                    {filteredCourses.map((course) => {
                      const meta = STATUT_TRAJET_META[course.statut_trajet];
                      const isSelected = selectedCourse?.id_trajet === course.id_trajet;
                      const isPending =
                        course.statut_trajet === 'en_attente' && course.id_chauffeur === null;
                      const isAssignedToMe = course.id_chauffeur === user.id_utilisateur;

                      return (
                        <li key={course.id_trajet}>
                          <Card
                            surface={isSelected ? 'brand-soft' : '200'}
                            padding="sm"
                            className="space-y-2.5"
                          >
                            <button
                              type="button"
                              onClick={() => setSelectedCourseId(course.id_trajet)}
                              className="w-full space-y-1 text-left"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold tabular-nums text-ink-muted">
                                  {formatDateHeureTrajet(course.date_heure_depart)}
                                </span>
                                <Badge tone={meta.tone}>{meta.label}</Badge>
                              </div>
                              <p className="text-sm font-semibold text-ink">
                                {course.adresse_depart} → {course.adresse_arrivee}
                              </p>
                              <p className="text-xs tabular-nums text-ink-muted">
                                {course.itineraire.distance_km.toFixed(1)} km ·{' '}
                                {course.itineraire.duree_minutes} min ·{' '}
                                {formatEuro(course.tarif_total)}
                              </p>
                            </button>

                            <div className="flex flex-wrap gap-2">
                              {isPending && (
                                <>
                                  <Button
                                    variant="cta"
                                    size="sm"
                                    disabled={transport.pendingAction}
                                    onClick={() => {
                                      setSelectedCourseId(course.id_trajet);
                                      void transport.acceptCourse(course.id_trajet);
                                    }}
                                  >
                                    Accepter
                                  </Button>
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    disabled={transport.pendingAction}
                                    onClick={() => void transport.refuseCourse(course.id_trajet)}
                                  >
                                    Refuser
                                  </Button>
                                </>
                              )}
                              {(isAssignedToMe || isAdmin) && course.statut_trajet === 'confirmee' && (
                                <Button
                                  variant="primary"
                                  size="sm"
                                  disabled={transport.pendingAction}
                                  onClick={() => void transport.startCourse(course.id_trajet)}
                                >
                                  Démarrer la course
                                </Button>
                              )}
                              {(isAssignedToMe || isAdmin) && course.statut_trajet === 'en_cours' && (
                                <Button
                                  variant="cta"
                                  size="sm"
                                  disabled={transport.pendingAction}
                                  onClick={() => void transport.finishCourse(course.id_trajet)}
                                >
                                  Terminer la course
                                </Button>
                              )}
                              {(isAssignedToMe || isAdmin) &&
                                (course.statut_trajet === 'confirmee' ||
                                  course.statut_trajet === 'en_cours') && (
                                  <div className="w-full space-y-2 border-t border-border/60 pt-2">
                                    <CheckboxField
                                      id={`gps-consent-${course.id_trajet}`}
                                      label="J'accepte le partage GPS en direct pour cette course (RGPD : mémoire temporaire 15 min max, effacée à l'arrêt)."
                                      checked={gpsConsentChecked}
                                      onChange={(checked) => {
                                        setGpsConsentChecked(checked);
                                        if (!checked && sharingGps && isSelected) {
                                          void stopAndPurgeGps(course.id_trajet);
                                        }
                                      }}
                                    />
                                    <div className="flex flex-wrap gap-2">
                                      <Button
                                        variant={sharingGps && isSelected ? 'primary' : 'secondary'}
                                        size="sm"
                                        onClick={() => {
                                          if (sharingGps && isSelected) {
                                            void stopAndPurgeGps(course.id_trajet);
                                            return;
                                          }
                                          if (!gpsConsentChecked) {
                                            setGpsNotice(
                                              'Cochez d’abord le consentement RGPD avant d’activer le partage GPS en direct.',
                                            );
                                            return;
                                          }
                                          setGpsNotice(null);
                                          setSelectedCourseId(course.id_trajet);
                                          setSharingGps(true);
                                        }}
                                      >
                                        <Radio size={14} strokeWidth={1.75} aria-hidden="true" />
                                        {sharingGps && isSelected
                                          ? 'Arrêter GPS live'
                                          : 'Partager ma position GPS'}
                                      </Button>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => {
                                          if (!gpsConsentChecked) {
                                            setGpsNotice(
                                              'Cochez d’abord le consentement RGPD avant d’envoyer une position sur le trajet.',
                                            );
                                            return;
                                          }
                                          setGpsNotice(null);
                                          setSelectedCourseId(course.id_trajet);
                                          void handleAdvanceDemoPosition(course);
                                        }}
                                      >
                                        <Navigation size={14} strokeWidth={1.75} aria-hidden="true" />
                                        Avancer sur le trajet
                                      </Button>
                                    </div>
                                  </div>
                                )}
                            </div>
                          </Card>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
