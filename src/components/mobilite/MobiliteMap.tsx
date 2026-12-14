import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Accessibility, Car, Radio, Route } from 'lucide-react';
import { useResolvedTheme } from '../../hooks/useTheme';
import type {
  Itineraire,
  LiveConnectionState,
  PointMobilite,
  StatutTrajet,
  TrajetSuiviLive,
  UserGeoPosition,
} from '../../types/mobilite';
import {
  CATEGORIE_POINT_META,
  buildCartoTileUrl,
  computeDriverPosition,
  formatEuro,
} from '../../utils/mobilite';
import {
  PROXIMITY_RADIUS_KM,
  computeDistanceKm,
  formatDistanceKm,
  isWithinProximity,
  partitionByProximity,
} from '../../utils/proximity';
import { Badge, Card } from '../ui';

export interface MobiliteMapProps {
  points: PointMobilite[];
  selectedPoint?: PointMobilite | null;
  onSelectPoint?: (point: PointMobilite) => void;
  itineraire?: Itineraire | null;
  routeKey?: string | number;
  loadingRoute?: boolean;
  statutTrajet?: StatutTrajet;
  nomChauffeur?: string | null;
  userLocation?: UserGeoPosition | null;
  proximityRadiusKm?: number;
  liveTracking?: TrajetSuiviLive | null;
  liveConnectionState?: LiveConnectionState;
  tileApiKey?: string;
  mapAriaLabel?: string;
  fullScreen?: boolean;
  hideZoomControl?: boolean;
  showPointsList?: boolean;
}

function makePinIcon(
  color: string,
  label: string,
  selected = false,
  borderColor = '#FBFBFA',
  isNearby = false,
  isOutOfRange = false,
): L.DivIcon {
  const size = selected ? 28 : isNearby ? 24 : 22;
  const shadowStyle = isNearby
    ? 'box-shadow:0 0 0 4px rgba(102,153,161,0.34),0 2px 6px rgba(0,0,0,0.28);'
    : '';
  const opacityStyle = isOutOfRange ? 'opacity:0.45;' : '';
  return L.divIcon({
    className: 'ingeco-map-pin',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<span title="${label}" style="display:flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;border-radius:9999px;background:${color};border:2px solid ${borderColor};${shadowStyle}${opacityStyle}"></span>`,
  });
}

function makeUserLocationIcon(): L.DivIcon {
  return L.divIcon({
    className: 'ingeco-user-location-pin',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    html: '<span title="Ma position" style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:9999px;background:rgba(37,99,235,0.22);"><span class="ingeco-user-location-dot" style="display:block;width:14px;height:14px;border-radius:9999px;background:#2563EB;border:3px solid #FFFFFF;box-shadow:0 1px 4px rgba(0,0,0,0.35);"></span></span>',
  });
}

export function MobiliteMap({
  points,
  selectedPoint = null,
  onSelectPoint,
  itineraire = null,
  routeKey,
  loadingRoute = false,
  statutTrajet,
  nomChauffeur = null,
  userLocation = null,
  proximityRadiusKm = PROXIMITY_RADIUS_KM,
  liveTracking = null,
  liveConnectionState = 'idle',
  tileApiKey,
  mapAriaLabel = 'Carte interactive des mobilités en Seine-Saint-Denis',
  fullScreen = false,
  hideZoomControl = false,
  showPointsList = !fullScreen,
}: MobiliteMapProps) {
  const resolvedTheme = useResolvedTheme();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const userLocationLayerRef = useRef<L.LayerGroup | null>(null);
  const onSelectPointRef = useRef(onSelectPoint);
  onSelectPointRef.current = onSelectPoint;
  const userLocationRef = useRef(userLocation);
  userLocationRef.current = userLocation;
  const lastFittedViewKeyRef = useRef<string>('');
  const lastCenteredFocusKeyRef = useRef<string>('');

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const initialLoc = userLocationRef.current;
    const map = L.map(el, {
      center: initialLoc ? [initialLoc.latitude, initialLoc.longitude] : [48.915, 2.435],
      zoom: initialLoc ? 15 : 12,
      zoomControl: !fullScreen && !hideZoomControl,
    });
    if (initialLoc) {
      lastCenteredFocusKeyRef.current = `${initialLoc.focusSeq ?? 0}:${initialLoc.updatedAt}`;
    }
    if (fullScreen && !hideZoomControl && typeof L.control?.zoom === 'function') {
      L.control.zoom({ position: 'bottomright' }).addTo(map);
    }

    const tileLayer = L.tileLayer(buildCartoTileUrl(tileApiKey, resolvedTheme), {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      maxZoom: 19,
    }).addTo(map);
    const group = L.layerGroup().addTo(map);
    const userGroup = L.layerGroup().addTo(map);

    mapRef.current = map;
    tileLayerRef.current = tileLayer;
    layerGroupRef.current = group;
    userLocationLayerRef.current = userGroup;

    if (typeof map.invalidateSize === 'function') {
      map.invalidateSize({ pan: false });
    }

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      layerGroupRef.current = null;
      userLocationLayerRef.current = null;
    };
    // Initialize Leaflet map once per layout mode; theme changes swap tile URL in place
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fullScreen, hideZoomControl]);

  useEffect(() => {
    const layer = tileLayerRef.current;
    if (!layer || typeof layer.setUrl !== 'function') return;
    layer.setUrl(buildCartoTileUrl(tileApiKey, resolvedTheme));
  }, [resolvedTheme, tileApiKey]);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    const el = containerRef.current;
    if (!map || !group || !el) return;

    group.clearLayers();
    const bounds: L.LatLngTuple[] = [];

    const pinBorderColor = resolvedTheme === 'dark' ? '#172324' : '#FBFBFA';

    points.forEach((pt) => {
      const meta = CATEGORIE_POINT_META[pt.categorie];
      const isSelected = selectedPoint?.id_point === pt.id_point;
      const distanceKm = userLocation ? computeDistanceKm(userLocation, pt) : null;
      const isNearby =
        distanceKm !== null && isWithinProximity(distanceKm, proximityRadiusKm);
      const isOutOfRange = distanceKm !== null && !isNearby;
      const marker = L.marker([pt.latitude, pt.longitude], {
        icon: makePinIcon(
          meta.mapColor,
          pt.nom,
          isSelected,
          pinBorderColor,
          isNearby,
          isOutOfRange,
        ),
        ...(isNearby || isSelected ? { zIndexOffset: isSelected ? 400 : 250 } : {}),
      });
      const distancePopup =
        distanceKm !== null
          ? `<br/><span>${isNearby ? `À proximité (≤ ${proximityRadiusKm} km) · ` : ''}${formatDistanceKm(distanceKm)} à vol d'oiseau</span>`
          : '';
      marker.bindPopup(
        `<strong>${pt.nom}</strong><br/>${pt.adresse}, ${pt.commune}${distancePopup}`,
      );
      marker.on('click', () => onSelectPointRef.current?.(pt));
      marker.addTo(group);
      bounds.push([pt.latitude, pt.longitude]);
    });

    if (itineraire) {
      L.polyline(itineraire.geometrie, {
        color: pinBorderColor,
        weight: 8,
        opacity: 0.9,
      }).addTo(group);

      L.polyline(itineraire.geometrie, {
        color: '#6699A1',
        weight: 5,
        opacity: 0.95,
        dashArray: itineraire.source_calcul === 'osrm' ? undefined : '8 6',
      }).addTo(group);

      L.marker([itineraire.depart_lat, itineraire.depart_lon], {
        icon: makePinIcon('#5E9E8C', 'Départ', true, pinBorderColor),
      })
        .bindPopup(`<strong>Départ :</strong> ${itineraire.adresse_depart_resolue}`)
        .addTo(group);

      L.marker([itineraire.arrivee_lat, itineraire.arrivee_lon], {
        icon: makePinIcon('#C86D5B', 'Arrivée', true, pinBorderColor),
      })
        .bindPopup(`<strong>Arrivée :</strong> ${itineraire.adresse_arrivee_resolue}`)
        .addTo(group);

      if (liveTracking && liveTracking.statut_trajet !== 'en_attente') {
        const driverLabel = liveTracking.nom_chauffeur ?? nomChauffeur ?? 'Chauffeur solidaire';
        L.marker([liveTracking.latitude, liveTracking.longitude], {
          icon: makePinIcon('#CFA390', 'Position chauffeur en direct', true, pinBorderColor),
        })
          .bindPopup(
            `<strong>${driverLabel}</strong> · ~${liveTracking.eta_minutes} min (${liveTracking.distance_restante_km.toFixed(1)} km)`,
          )
          .addTo(group);
      } else {
        const driverPos = computeDriverPosition(itineraire, statutTrajet);
        if (driverPos) {
          L.marker(driverPos.coords, {
            icon: makePinIcon('#CFA390', 'Position chauffeur', true, pinBorderColor),
          })
            .bindPopup(
              `<strong>${nomChauffeur ?? 'Chauffeur solidaire'}</strong> (${driverPos.label})`,
            )
            .addTo(group);
        }
      }

      itineraire.geometrie.forEach((pt) => bounds.push(pt));
    }

    const viewKey = [
      String(routeKey ?? ''),
      selectedPoint?.id_point ?? '',
      points.length,
      itineraire
        ? `${itineraire.depart_lat},${itineraire.depart_lon}->${itineraire.arrivee_lat},${itineraire.arrivee_lon}`
        : 'no-route',
    ].join('|');

    if (el.clientWidth > 0 && bounds.length > 0 && viewKey !== lastFittedViewKeyRef.current) {
      lastFittedViewKeyRef.current = viewKey;
      map.invalidateSize({ pan: false });
      if (selectedPoint && !itineraire) {
        map.stop();
        map.flyTo([selectedPoint.latitude, selectedPoint.longitude], 14, { duration: 0.4 });
      } else if (itineraire || !userLocationRef.current) {
        map.stop();
        map.fitBounds(L.latLngBounds(bounds), {
          padding: fullScreen ? [88, 120] : [36, 36],
          maxZoom: 15,
          animate: false,
        });
      }
    }
  }, [
    points,
    selectedPoint,
    itineraire,
    routeKey,
    statutTrajet,
    nomChauffeur,
    userLocation,
    proximityRadiusKm,
    liveTracking,
    fullScreen,
    resolvedTheme,
  ]);

  useEffect(() => {
    const map = mapRef.current;
    const userGroup = userLocationLayerRef.current;
    if (!map || !userGroup) return;

    userGroup.clearLayers();
    if (!userLocation) return;

    if (typeof L.circle === 'function') {
      L.circle([userLocation.latitude, userLocation.longitude], {
        radius: proximityRadiusKm * 1000,
        color: '#6699A1',
        weight: 1.5,
        dashArray: '6 6',
        fillColor: '#6699A1',
        fillOpacity: resolvedTheme === 'dark' ? 0.1 : 0.06,
        interactive: false,
      }).addTo(userGroup);
    }

    L.marker([userLocation.latitude, userLocation.longitude], {
      icon: makeUserLocationIcon(),
      zIndexOffset: 1000,
    })
      .bindPopup(`<strong>Votre position</strong><br/>${userLocation.address}`)
      .addTo(userGroup);

    const focusKey = `${userLocation.focusSeq ?? 0}:${userLocation.updatedAt}`;
    if (
      !itineraire &&
      !selectedPoint &&
      focusKey !== lastCenteredFocusKeyRef.current &&
      typeof map.flyTo === 'function'
    ) {
      lastCenteredFocusKeyRef.current = focusKey;
      if (typeof map.invalidateSize === 'function') {
        map.invalidateSize({ pan: false });
      }
      map.flyTo([userLocation.latitude, userLocation.longitude], 15, { duration: 0.45 });
    }
  }, [userLocation, proximityRadiusKm, resolvedTheme, itineraire, selectedPoint]);

  const driverPos = itineraire ? computeDriverPosition(itineraire, statutTrajet) : null;
  const computedRouteKey =
    routeKey ??
    (itineraire
      ? `${itineraire.depart_lat},${itineraire.depart_lon}-${itineraire.arrivee_lat},${itineraire.arrivee_lon}`
      : 'empty');

  const liveBadgeLabel =
    liveConnectionState === 'live'
      ? 'En direct'
      : liveConnectionState === 'reconnecting'
        ? 'Reconnexion…'
        : liveConnectionState === 'polling'
          ? 'Actualisation…'
          : null;

  const routeSummaryCard = itineraire ? (
    <Card
      surface={fullScreen ? '100' : 'brand-soft'}
      padding="sm"
      aria-label="Résumé de l'itinéraire calculé"
      data-route-key={String(computedRouteKey)}
      data-route-points={itineraire.geometrie.length}
      className={
        fullScreen
          ? 'pointer-events-auto mx-auto w-full max-w-md space-y-1.5'
          : 'space-y-2'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold tabular-nums text-ink">
          {liveTracking
            ? `${liveTracking.distance_restante_km.toFixed(1)} km restants · ~${liveTracking.eta_minutes} min`
            : `${itineraire.distance_km.toFixed(1)} km · ${itineraire.duree_minutes} min · ${formatEuro(itineraire.tarif_solidaire_estime)}`}
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {liveBadgeLabel && (
            <Badge tone={liveConnectionState === 'live' ? 'success' : 'accent'}>
              <Radio size={13} strokeWidth={2} aria-hidden="true" />
              {liveBadgeLabel}
            </Badge>
          )}
          {loadingRoute ? (
            <Badge tone="brand">Calcul…</Badge>
          ) : itineraire.source_calcul === 'osrm' ? (
            <Badge tone="success">
              <Route size={14} strokeWidth={1.75} aria-hidden="true" />
              OSRM
            </Badge>
          ) : null}
          {liveTracking ? (
            <Badge tone="accent">
              <Car size={14} strokeWidth={1.75} aria-hidden="true" />
              {liveTracking.nom_chauffeur ?? nomChauffeur ?? 'Chauffeur'} ({liveTracking.progression_pct}%)
            </Badge>
          ) : (
            driverPos && (
              <Badge tone="accent">
                <Car size={14} strokeWidth={1.75} aria-hidden="true" />
                {nomChauffeur ?? 'Chauffeur'} {driverPos.label}
              </Badge>
            )
          )}
        </div>
      </div>
      {liveTracking && (
        <div
          aria-label="Progression de la course en direct"
          className="h-1.5 w-full overflow-hidden rounded-full bg-surface-300"
        >
          <div
            className="h-full rounded-full bg-brand transition-[width] duration-300"
            style={{ width: `${Math.min(Math.max(liveTracking.progression_pct, 4), 100)}%` }}
          />
        </div>
      )}
      <p className="truncate text-xs text-ink-muted">
        {itineraire.adresse_depart_resolue} → {itineraire.adresse_arrivee_resolue}
      </p>
    </Card>
  ) : null;

  if (fullScreen) {
    return (
      <div
        data-map-theme={resolvedTheme}
        className="ingeco-map-fullscreen relative isolate z-[var(--z-map)] h-dvh w-screen overflow-hidden bg-surface-300"
      >
        <div
          ref={containerRef}
          data-testid="mobilite-map-canvas"
          aria-label={mapAriaLabel}
          className="h-full w-full bg-surface-300"
        />

        {routeSummaryCard && (
          <div className="pointer-events-none fixed inset-x-3 top-[74px] z-[var(--z-map-overlay)] lg:top-[150px]">
            {routeSummaryCard}
          </div>
        )}
      </div>
    );
  }

  return (
    <div data-map-theme={resolvedTheme} className="space-y-3">
      <div className="isolate z-[var(--z-map)] overflow-hidden rounded-md border border-border bg-surface-300">
        <div
          ref={containerRef}
          data-testid="mobilite-map-canvas"
          aria-label={mapAriaLabel}
          className="h-72 w-full bg-surface-300 sm:h-80"
        />
      </div>

      {routeSummaryCard}

      {showPointsList && points.length > 0 && (() => {
        const partitioned = partitionByProximity(
          points,
          userLocation,
          (pt) => ({ latitude: pt.latitude, longitude: pt.longitude }),
          proximityRadiusKm,
        );
        const orderedEntries = userLocation
          ? [
              ...partitioned.nearby.map((entry) => ({ ...entry, isNearby: true })),
              ...partitioned.other.map((entry) => ({ ...entry, isNearby: false })),
            ]
          : points.map((pt) => ({ item: pt, distanceKm: null as number | null, isNearby: false }));

        return (
          <ul aria-label="Points de mobilité sur la carte" className="grid auto-rows-fr grid-cols-1 gap-2 sm:grid-cols-2">
            {orderedEntries.map(({ item: pt, distanceKm, isNearby }) => {
              const meta = CATEGORIE_POINT_META[pt.categorie];
              const isSelected = selectedPoint?.id_point === pt.id_point;
              return (
                <li key={pt.id_point} className="h-full">
                  <button
                    type="button"
                    onClick={() => onSelectPoint?.(pt)}
                    aria-pressed={isSelected}
                    className={[
                      'flex h-full min-h-[88px] w-full flex-col justify-between gap-2 rounded-md border p-3 text-left transition-colors duration-[var(--transition-duration)]',
                      isSelected
                        ? 'border-brand bg-brand-soft'
                        : isNearby
                          ? 'border-brand/50 bg-brand-soft/40 hover:bg-brand-soft/60'
                          : 'border-border bg-surface-100 hover:bg-surface-200',
                    ].join(' ')}
                  >
                    <div className="flex w-full items-start justify-between gap-2">
                      <span title={pt.nom} className="line-clamp-2 text-sm font-semibold text-ink">
                        {pt.nom}
                      </span>
                      <div className="flex flex-wrap items-center justify-end gap-1">
                        {distanceKm !== null && (
                          <Badge tone={isNearby ? 'brand' : 'neutral'}>
                            {isNearby
                              ? `À proximité · ${formatDistanceKm(distanceKm)}`
                              : formatDistanceKm(distanceKm)}
                          </Badge>
                        )}
                        <Badge tone={meta.tone} className="shrink-0">
                          {meta.label}
                        </Badge>
                      </div>
                    </div>
                    <p className="flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
                      <span>
                        {pt.adresse}, {pt.code_postal} {pt.commune}
                      </span>
                      {pt.accessible_pmr && (
                        <span className="inline-flex items-center gap-1 font-medium text-ink">
                          <Accessibility size={13} strokeWidth={1.75} aria-hidden="true" />
                          PMR
                        </span>
                      )}
                    </p>
                  </button>
                </li>
              );
            })}
          </ul>
        );
      })()}
    </div>
  );
}
