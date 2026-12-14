import type { AdresseSuggestion, Itineraire } from '../types/mobilite';
import { mergeAddressSuggestions } from './addressCatalog';

interface GeoPoint {
  lat: number;
  lon: number;
  label: string;
}

interface OsrmManeuver {
  type?: string;
  modifier?: string;
  exit?: number;
}

interface OsrmStep {
  name?: string;
  distance?: number;
  maneuver?: OsrmManeuver;
}

interface OsrmRoute {
  distance?: number;
  duration?: number;
  geometry?: { coordinates?: [number, number][] };
  legs?: { steps?: OsrmStep[] }[];
}

const BAN_SEARCH_URL = 'https://api-adresse.data.gouv.fr/search/';
const BAN_REVERSE_URL = 'https://api-adresse.data.gouv.fr/reverse/';
const OSRM_ROUTE_URL = 'https://router.project-osrm.org/route/v1/driving';
const REQUEST_TIMEOUT_MS = 5000;
const routeCache = new Map<string, Itineraire>();

const MODIFIER_LABELS: Record<string, string> = {
  right: 'Tourner à droite',
  'sharp right': 'Tourner fortement à droite',
  'slight right': 'Serrer à droite',
  left: 'Tourner à gauche',
  'sharp left': 'Tourner fortement à gauche',
  'slight left': 'Serrer à gauche',
  straight: 'Continuer tout droit',
  uturn: 'Faire demi-tour',
};

export function cleanSyntheticPostalCode(address: string): string {
  const trimmed = address.trim();
  if (trimmed.includes('93000') && !trimmed.toLowerCase().includes('bobigny')) {
    return trimmed
      .replace(/\b93000\b\s*/g, '')
      .replace(/,\s*,+/g, ',')
      .replace(/\s{2,}/g, ' ')
      .replace(/^[,\s]+|[,\s]+$/g, '');
  }
  return trimmed;
}

function formatDistanceFr(meters: number): string {
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(1)} km`;
  }
  return `${Math.max(Math.round(meters), 50)} m`;
}

function formatSteps(route: OsrmRoute, departLabel: string, arriveeLabel: string): string[] {
  const rawSteps = route.legs?.[0]?.steps ?? [];
  const formatted: string[] = [];

  for (const step of rawSteps) {
    const mType = step.maneuver?.type ?? '';
    const modifier = step.maneuver?.modifier ?? '';
    const road = (step.name ?? '').trim();
    const distTxt = formatDistanceFr(Number(step.distance ?? 0));

    if (mType === 'depart') {
      formatted.push(`Départ de ${departLabel}${road ? ` sur ${road}` : ''}.`);
    } else if (mType === 'arrive') {
      formatted.push(`Arrivée à ${arriveeLabel}.`);
    } else if (mType === 'roundabout' || mType === 'rotary') {
      const exitNum = step.maneuver?.exit;
      const exitTxt = exitNum ? `prendre la ${exitNum}e sortie` : 'traverser le rond-point';
      formatted.push(`Au rond-point, ${exitTxt}${road ? ` vers ${road}` : ''} (${distTxt}).`);
    } else {
      const action = MODIFIER_LABELS[modifier] ?? 'Continuer';
      if (road) {
        formatted.push(`${action} sur ${road} (${distTxt}).`);
      }
    }
  }

  if (formatted.length === 0) {
    return [`Départ de ${departLabel}.`, `Arrivée à ${arriveeLabel}.`];
  }
  return formatted.slice(0, 12);
}

function computeSolidarityFare(distanceKm: number): string {
  const raw = 3.0 + Math.round(distanceKm * 100) / 100 * 0.6;
  return raw.toFixed(2);
}

async function fetchJsonWithTimeout<T>(url: string): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function geocodeAddress(address: string, fallback: GeoPoint): Promise<GeoPoint> {
  const q = cleanSyntheticPostalCode(address);
  const url = `${BAN_SEARCH_URL}?q=${encodeURIComponent(q)}&limit=1&lat=48.915&lon=2.435`;
  const data = await fetchJsonWithTimeout<{
    features?: { geometry?: { coordinates?: number[] }; properties?: { label?: string } }[];
  }>(url);
  const first = data?.features?.[0];
  const coords = first?.geometry?.coordinates;
  if (!coords || coords.length < 2) {
    return fallback;
  }
  return {
    lat: Number(coords[1]),
    lon: Number(coords[0]),
    label: first?.properties?.label || fallback.label,
  };
}

export async function fetchBrowserRoadRoute(
  adresseDepart: string,
  adresseArrivee: string,
  fallback: Itineraire,
  options?: { force?: boolean },
): Promise<Itineraire> {
  if (import.meta.env.MODE === 'test' && !options?.force) {
    return fallback;
  }

  const cacheKey = `${adresseDepart.trim().toLowerCase()}->${adresseArrivee.trim().toLowerCase()}`;
  const cached = routeCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const [origin, destination] = await Promise.all([
    geocodeAddress(adresseDepart, {
      lat: fallback.depart_lat,
      lon: fallback.depart_lon,
      label: fallback.adresse_depart_resolue,
    }),
    geocodeAddress(adresseArrivee, {
      lat: fallback.arrivee_lat,
      lon: fallback.arrivee_lon,
      label: fallback.adresse_arrivee_resolue,
    }),
  ]);

  const osrmUrl = `${OSRM_ROUTE_URL}/${origin.lon},${origin.lat};${destination.lon},${destination.lat}?overview=full&geometries=geojson&steps=true`;
  const payload = await fetchJsonWithTimeout<{ code?: string; routes?: OsrmRoute[] }>(osrmUrl);
  const best = payload?.code === 'Ok' ? payload.routes?.[0] : undefined;
  const coords = best?.geometry?.coordinates ?? [];
  if (!best || coords.length < 2) {
    return fallback;
  }

  const distanceKm = Math.max(Math.round((Number(best.distance ?? 0) / 1000) * 100) / 100, 0.2);
  const dureeMinutes = Math.max(Math.round(Number(best.duration ?? 0) / 60), 1);
  const roadRoute: Itineraire = {
    adresse_depart_resolue: origin.label,
    adresse_arrivee_resolue: destination.label,
    depart_lat: origin.lat,
    depart_lon: origin.lon,
    arrivee_lat: destination.lat,
    arrivee_lon: destination.lon,
    distance_km: distanceKm,
    duree_minutes: dureeMinutes,
    geometrie: coords.map(([lon, lat]) => [Number(lat), Number(lon)]),
    etapes: formatSteps(best, origin.label, destination.label),
    tarif_solidaire_estime: computeSolidarityFare(distanceKm),
    source_calcul: 'osrm',
  };

  if (routeCache.size >= 256) {
    routeCache.clear();
  }
  routeCache.set(cacheKey, roadRoute);
  return roadRoute;
}

interface BanAutocompleteResponse {
  features?: {
    geometry?: { coordinates?: number[] };
    properties?: { label?: string; city?: string; postcode?: string; context?: string };
  }[];
}

export async function fetchBrowserAddressSuggestions(
  query: string,
  fallback: AdresseSuggestion[],
  limit = 8,
  options?: { force?: boolean },
): Promise<AdresseSuggestion[]> {
  const cleaned = cleanSyntheticPostalCode(query);
  if (cleaned.length < 2) {
    return fallback;
  }
  if (import.meta.env.MODE === 'test' && !options?.force) {
    return fallback;
  }

  const url = `${BAN_SEARCH_URL}?q=${encodeURIComponent(cleaned)}&limit=${limit}&lat=48.915&lon=2.435`;
  const data = await fetchJsonWithTimeout<BanAutocompleteResponse>(url);
  const features = data?.features ?? [];
  const banHits: AdresseSuggestion[] = [];

  for (const feat of features) {
    const coords = feat.geometry?.coordinates;
    const label = (feat.properties?.label ?? '').trim();
    if (coords && coords.length >= 2 && label) {
      banHits.push({
        label,
        commune: (feat.properties?.city ?? '').trim() || 'Île-de-France',
        code_postal: (feat.properties?.postcode ?? '').trim(),
        latitude: Number(coords[1]),
        longitude: Number(coords[0]),
        contexte: (feat.properties?.context ?? '').trim() || '93, Seine-Saint-Denis, Île-de-France',
        source: 'ban',
      });
    }
  }

  return mergeAddressSuggestions(banHits, fallback, limit);
}

export async function fetchBrowserReverseGeocode(
  latitude: number,
  longitude: number,
  fallback: AdresseSuggestion,
  options?: { force?: boolean },
): Promise<AdresseSuggestion> {
  if (import.meta.env.MODE === 'test' && !options?.force) {
    return fallback;
  }

  const url = `${BAN_REVERSE_URL}?lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}`;
  const data = await fetchJsonWithTimeout<BanAutocompleteResponse>(url);
  const first = data?.features?.[0];
  const label = (first?.properties?.label ?? '').trim();
  if (!label) {
    return fallback;
  }

  return {
    label,
    commune: (first?.properties?.city ?? '').trim() || fallback.commune,
    code_postal: (first?.properties?.postcode ?? '').trim() || fallback.code_postal,
    latitude,
    longitude,
    contexte: (first?.properties?.context ?? '').trim() || fallback.contexte,
    source: 'ban',
  };
}
