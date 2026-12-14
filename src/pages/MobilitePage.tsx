import { type TouchEvent, useMemo, useRef, useState } from 'react';
import { Car, ChevronUp, Compass, HandHelping, LocateFixed, Map } from 'lucide-react';
import { AddressAutocompleteInput } from '../components/mobilite/AddressAutocompleteInput';
import { DiagnosticMobiliteSection } from '../components/mobilite/DiagnosticMobiliteSection';
import { DispositifsSolidairesSection } from '../components/mobilite/DispositifsSolidairesSection';
import { InfosMobilitesSection } from '../components/mobilite/InfosMobilitesSection';
import { MobiliteMap } from '../components/mobilite/MobiliteMap';
import { ReservationUsagerSection } from '../components/mobilite/ReservationUsagerSection';
import {
  AlertBanner,
  BackCircleButton,
  Badge,
  Button,
  Card,
  SegmentedControl,
} from '../components/ui';
import { useIsMobile } from '../hooks/useIsMobile';
import { useLiveRideTracking } from '../hooks/useLiveRideTracking';
import { useMobiliteCatalog } from '../hooks/useMobiliteCatalog';
import { useMobiliteTransport } from '../hooks/useMobiliteTransport';
import { useUserLocation } from '../hooks/useUserLocation';
import type { UserRead } from '../types/auth';
import type { PointMobilite } from '../types/mobilite';
import { PROXIMITY_RADIUS_KM, partitionByProximity } from '../utils/proximity';

type MobiliteTab = 'infos' | 'dispositifs' | 'diagnostic' | 'transport';

export interface MobilitePageProps {
  user: UserRead | null;
  token: string | null;
  onLoginRequest: () => void;
  isHome?: boolean;
  onBack?: () => void;
  userLocationState?: ReturnType<typeof useUserLocation>;
  catalogState?: ReturnType<typeof useMobiliteCatalog>;
}

export function MobilitePage({
  user,
  token,
  onLoginRequest,
  isHome = false,
  onBack,
  userLocationState,
  catalogState,
}: MobilitePageProps) {
  const isMobile = useIsMobile();
  const internalUserLocation = useUserLocation({ autoLocate: !userLocationState });
  const userLocation = userLocationState ?? internalUserLocation;
  const [tab, setTab] = useState<MobiliteTab>('infos');
  const [sheetOpen, setSheetOpen] = useState(!isHome);
  const touchStartYRef = useRef<number | null>(null);
  const [overlaySearch, setOverlaySearch] = useState('');
  const [selectedPoint, setSelectedPoint] = useState<PointMobilite | null>(null);
  const [filteredMapPoints, setFilteredMapPoints] = useState<PointMobilite[] | null>(null);
  const [trackedTrajetId, setTrackedTrajetId] = useState<number | null>(null);
  const [trackingDismissed, setTrackingDismissed] = useState(false);
  const [bookingPrefill, setBookingPrefill] = useState<{
    depart: string;
    arrivee: string;
    motif: string;
  } | null>(null);

  const internalCatalog = useMobiliteCatalog(token, !catalogState);
  const catalog = catalogState ?? internalCatalog;
  const transport = useMobiliteTransport(token, user);

  const mapPoints = useMemo(
    () => (tab === 'infos' ? (filteredMapPoints ?? catalog.points) : []),
    [tab, filteredMapPoints, catalog.points],
  );
  const nearbyCount = useMemo(() => {
    if (!userLocation.position) return 0;
    return partitionByProximity(
      mapPoints,
      userLocation.position,
      (pt) => ({ latitude: pt.latitude, longitude: pt.longitude }),
      PROXIMITY_RADIUS_KM,
    ).nearby.length;
  }, [mapPoints, userLocation.position]);

  const canPublish =
    user?.type_profil === 'admin' ||
    user?.type_profil === 'partenaire' ||
    user?.type_profil === 'moderateur';
  const activeError = catalog.error ?? transport.error;
  const activeSuccess = catalog.successMessage ?? transport.successMessage;

  const clearFeedback = () => {
    catalog.clearFeedback();
    transport.clearFeedback();
  };

  const trackedTrajet = useMemo(
    () => transport.trajets.find((t) => t.id_trajet === trackedTrajetId) ?? null,
    [transport.trajets, trackedTrajetId],
  );

  const autoActiveTrajet = useMemo(() => {
    if (trackingDismissed) return null;
    return (
      transport.trajets.find(
        (t) => t.statut_trajet === 'en_cours' || t.statut_trajet === 'confirmee',
      ) ?? null
    );
  }, [transport.trajets, trackingDismissed]);

  const effectiveTrackedTrajet = trackedTrajet ?? autoActiveTrajet;

  const live = useLiveRideTracking({
    trajetId: effectiveTrackedTrajet?.id_trajet ?? null,
    token,
    enabled: Boolean(
      token &&
        effectiveTrackedTrajet &&
        effectiveTrackedTrajet.statut_trajet !== 'terminee' &&
        effectiveTrackedTrajet.statut_trajet !== 'annulee',
    ),
    onStatusChange: () => {
      void transport.refresh?.();
    },
  });

  const handleSelectTrackedTrajet = (nextId: number | null) => {
    if (nextId === null) {
      setTrackedTrajetId(null);
      setTrackingDismissed(true);
    } else {
      setTrackedTrajetId(nextId);
      setTrackingDismissed(false);
    }
  };

  const latestDiagnostic = catalog.latestDiagnostic ?? catalog.myDiagnostics[0] ?? null;

  const activeRoute = useMemo(() => {
    if (tab === 'diagnostic') {
      return latestDiagnostic?.itineraire ?? null;
    }
    if (tab === 'transport') {
      return effectiveTrackedTrajet ? effectiveTrackedTrajet.itineraire : transport.previewedRoute;
    }
    if (
      tab === 'infos' &&
      effectiveTrackedTrajet &&
      (effectiveTrackedTrajet.statut_trajet === 'en_cours' ||
        effectiveTrackedTrajet.statut_trajet === 'confirmee')
    ) {
      return effectiveTrackedTrajet.itineraire;
    }
    return null;
  }, [tab, latestDiagnostic, effectiveTrackedTrajet, transport.previewedRoute]);

  const openDestinationInTransport = (address: string) => {
    setBookingPrefill((prev) => ({
      depart: prev?.depart || userLocation.defaultAddress || '',
      arrivee: address,
      motif: prev?.motif ?? '',
    }));
    setTab('transport');
    setSheetOpen(true);
  };

  const handleSheetTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    touchStartYRef.current = event.touches[0]?.clientY ?? null;
  };

  const handleSheetTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const startY = touchStartYRef.current;
    const endY = event.changedTouches[0]?.clientY;
    touchStartYRef.current = null;
    if (startY === null || endY === undefined) return;
    const deltaY = endY - startY;
    if (deltaY < -24) {
      setSheetOpen(true);
    } else if (deltaY > 24) {
      setSheetOpen(false);
    }
  };

  const sheetTitle =
    tab === 'transport'
      ? 'Trajet solidaire'
      : tab === 'diagnostic'
        ? 'Diagnostic trajet'
        : tab === 'dispositifs'
          ? 'Aides et dispositifs'
          : 'Solutions autour de vous';

  return (
    <section
      data-slot="mobilite-page"
      aria-labelledby="mobilite-heading"
      className="relative h-dvh w-screen overflow-hidden"
    >
      <h1 id="mobilite-heading" className="sr-only">
        Mobilité inclusive &amp; transport solidaire
      </h1>

      <MobiliteMap
        fullScreen
        hideZoomControl={isMobile}
        points={mapPoints}
        selectedPoint={tab === 'infos' ? selectedPoint : null}
        onSelectPoint={(pt) => {
          setSelectedPoint(pt);
          setSheetOpen(true);
        }}
        itineraire={activeRoute}
        routeKey={effectiveTrackedTrajet ? `ride-${effectiveTrackedTrajet.id_trajet}` : tab}
        loadingRoute={
          transport.resolvingRouteId !== null &&
          transport.resolvingRouteId === effectiveTrackedTrajet?.id_trajet
        }
        statutTrajet={effectiveTrackedTrajet?.statut_trajet}
        nomChauffeur={effectiveTrackedTrajet?.nom_chauffeur}
        userLocation={userLocation.position}
        proximityRadiusKm={PROXIMITY_RADIUS_KM}
        liveTracking={live.liveTracking}
        liveConnectionState={live.connectionState}
      />

      {/* Barre de recherche flottante épurée au-dessus de la carte */}
      <div className="pointer-events-none fixed inset-x-3 top-4 z-[var(--z-map-overlay)] sm:inset-x-5 lg:top-[88px]">
        <div className="pointer-events-auto mx-auto w-full max-w-lg space-y-2">
          <div className="flex items-center gap-2">
            {!isHome && onBack && (
              <div className="shrink-0">
                <BackCircleButton label="Retour aux espaces" onClick={onBack} />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <AddressAutocompleteInput
                id="uber-destination-search"
                label="Où allez-vous ?"
                hideLabel
                leadingSearchIcon
                overlayStyle
                value={overlaySearch}
                placeholder="Où allez-vous ?"
                onChange={(val) => {
                  setOverlaySearch(val);
                }}
                onSelectSuggestion={(suggestion) => {
                  setOverlaySearch(suggestion.label);
                  openDestinationInTransport(suggestion.label);
                }}
              />
            </div>
            <button
              type="button"
              aria-label="Me localiser"
              title="Me localiser"
              disabled={userLocation.status === 'locating'}
              onClick={() => void userLocation.locate()}
              className="flex h-[var(--field-height)] w-[var(--field-height)] shrink-0 items-center justify-center rounded-full border border-border bg-surface-100 text-ink shadow-soft transition-colors hover:bg-surface-200 disabled:opacity-60"
            >
              <LocateFixed
                size={18}
                strokeWidth={1.75}
                className={userLocation.status === 'ready' ? 'text-brand' : 'text-ink'}
                aria-hidden="true"
              />
            </button>
          </div>

          {userLocation.defaultAddress && (
            <div className="flex items-center justify-center">
              <button
                type="button"
                onClick={() => void userLocation.locate()}
                className="max-w-full truncate rounded-full border border-border/80 bg-surface-100/95 px-3 py-1 text-xs font-medium text-ink shadow-soft backdrop-blur-sm hover:bg-surface-200"
              >
                Départ : {userLocation.defaultAddress}
              </button>
            </div>
          )}

          {userLocation.error && (
            <AlertBanner tone="info" onDismiss={userLocation.clearError}>
              {userLocation.error}
            </AlertBanner>
          )}

          {activeError && (
            <AlertBanner tone="danger" title="Erreur" onDismiss={clearFeedback}>
              {activeError}
            </AlertBanner>
          )}

          {activeSuccess && (
            <AlertBanner tone="success" onDismiss={clearFeedback}>
              {activeSuccess}
            </AlertBanner>
          )}
        </div>
      </div>

      {/* Bottom-sheet animé avec pastilles de rubriques regroupées */}
      <div className="pointer-events-none fixed inset-x-3 bottom-[84px] z-[var(--z-map-overlay)] sm:inset-x-5 lg:bottom-5">
        <div
          data-testid="mobilite-bottom-sheet"
          data-open={sheetOpen ? 'true' : 'false'}
          className="ingeco-sheet-card pointer-events-auto mx-auto w-full max-w-xl overflow-hidden rounded-[var(--card-radius)] bg-surface-100 shadow-soft"
        >
          <div
            onTouchStart={handleSheetTouchStart}
            onTouchEnd={handleSheetTouchEnd}
            className="touch-none border-b border-border/60 px-4 pb-2 pt-2"
          >
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                aria-label={sheetOpen ? `Réduire ${sheetTitle}` : `Afficher ${sheetTitle}`}
                onClick={() => setSheetOpen((prev) => !prev)}
                className="flex min-w-0 flex-1 flex-col items-start text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
              >
                <span
                  aria-hidden="true"
                  className="ingeco-sheet-handle mx-auto mb-1.5 block h-1 w-10 rounded-full bg-border"
                />
                <span className="truncate text-sm font-semibold text-ink">{sheetTitle}</span>
              </button>

              {tab === 'infos' && userLocation.position && (
                <Badge tone="brand" className="shrink-0">
                  ≤ {PROXIMITY_RADIUS_KM} km · {nearbyCount}
                </Badge>
              )}

              <Button
                variant="ghost"
                size="sm"
                aria-expanded={sheetOpen}
                onClick={() => setSheetOpen((prev) => !prev)}
                className="min-h-[36px] shrink-0"
              >
                <span>{sheetOpen ? 'Réduire' : 'Afficher'}</span>
                <ChevronUp
                  size={16}
                  strokeWidth={1.75}
                  aria-hidden="true"
                  className={
                    sheetOpen ? 'rotate-180 transition-transform duration-300 ease-out' : 'rotate-0'
                  }
                />
              </Button>
            </div>
          </div>

          <div
            data-testid="mobilite-sheet-body"
            data-open={sheetOpen ? 'true' : 'false'}
            aria-hidden={!sheetOpen}
            className="ingeco-sheet-body"
          >
            <div className="ingeco-sheet-inner">
              <div className="ingeco-sheet-content max-h-[48dvh] space-y-3.5 overflow-y-auto p-3.5 sm:p-4">
                <SegmentedControl
                  ariaLabel="Rubriques mobilité"
                  value={tab}
                  onChange={(nextTab) => {
                    setTab(nextTab);
                    setSheetOpen(true);
                  }}
                  options={[
                    { value: 'infos', label: 'Cartographie & Infos', icon: Map },
                    { value: 'transport', label: 'Transport Solidaire', icon: Car },
                    { value: 'diagnostic', label: 'Diagnostic Mobilité', icon: Compass },
                    { value: 'dispositifs', label: 'Aides & Dispositifs', icon: HandHelping },
                  ]}
                />

                {tab === 'infos' && (
                  <InfosMobilitesSection
                    points={catalog.points}
                    loading={catalog.loading}
                    canPublish={canPublish}
                    canPropose={Boolean(token && user)}
                    myProposedPoints={catalog.myProposedPoints}
                    pendingAction={catalog.pendingAction}
                    showMap={false}
                    selectedPoint={selectedPoint}
                    userLocation={userLocation.position}
                    proximityRadiusKm={PROXIMITY_RADIUS_KM}
                    onRequestLocation={() => void userLocation.locate()}
                    onLoginRequest={onLoginRequest}
                    onFilteredPointsChange={setFilteredMapPoints}
                    onSelectPoint={setSelectedPoint}
                    onChooseDestination={openDestinationInTransport}
                    onCreatePoint={catalog.addPoint}
                    onProposePoint={catalog.proposePoint}
                  />
                )}

                {tab === 'dispositifs' && (
                  <DispositifsSolidairesSection
                    dispositifs={catalog.dispositifs}
                    canPublish={canPublish}
                    pendingAction={catalog.pendingAction}
                    userLocation={userLocation.position}
                    proximityRadiusKm={PROXIMITY_RADIUS_KM}
                    onCreateDispositif={catalog.addDispositif}
                    onOpenDiagnostic={() => setTab('diagnostic')}
                    onOpenTransport={() => setTab('transport')}
                  />
                )}

                {tab === 'diagnostic' && (
                  <DiagnosticMobiliteSection
                    latestDiagnostic={catalog.latestDiagnostic}
                    myDiagnostics={catalog.myDiagnostics}
                    pendingAction={catalog.pendingAction}
                    showMap={false}
                    defaultDepartAddress={userLocation.defaultAddress}
                    onUseMyLocation={() => void userLocation.locate()}
                    onRunDiagnostic={catalog.runDiagnostic}
                    onBookForDiagnostic={(depart, arrivee, formation) => {
                      setBookingPrefill({ depart, arrivee, motif: `Formation : ${formation}` });
                      setTab('transport');
                    }}
                  />
                )}

                {tab === 'transport' && (
                  <>
                    {!token || !user ? (
                      <Card surface="200" padding="md" className="space-y-3 text-center">
                        <p className="text-sm font-semibold text-ink">
                          Connectez-vous pour réserver un trajet solidaire.
                        </p>
                        <div className="flex justify-center">
                          <Button variant="cta" onClick={onLoginRequest}>
                            Se connecter / Créer un compte
                          </Button>
                        </div>
                      </Card>
                    ) : (
                      <ReservationUsagerSection
                        bons={transport.bons}
                        trajets={transport.trajets}
                        previewedRoute={transport.previewedRoute}
                        resolvingRouteId={transport.resolvingRouteId}
                        pendingAction={transport.pendingAction}
                        prefill={bookingPrefill}
                        defaultDepartAddress={userLocation.defaultAddress}
                        locatingUser={userLocation.status === 'locating'}
                        onUseMyLocation={() => void userLocation.locate()}
                        liveTracking={live.liveTracking}
                        liveConnectionState={live.connectionState}
                        showMap={false}
                        trackedTrajetId={effectiveTrackedTrajet?.id_trajet ?? null}
                        onSelectTrackedTrajet={handleSelectTrackedTrajet}
                        onPreviewRoute={transport.previewRoute}
                        onResolveRoute={transport.resolveCourseRoute}
                        onBookTrajet={transport.bookTrajet}
                        onCancelTrajet={transport.cancelTrajet}
                        onRateTrajet={transport.rateTrajet}
                      />
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
