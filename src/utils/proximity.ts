export const PROXIMITY_RADIUS_KM = 15;

export interface GeoCoords {
  latitude: number;
  longitude: number;
}

export interface ProximityEntry<T> {
  item: T;
  distanceKm: number | null;
}

export interface ProximityPartition<T> {
  nearby: Array<{ item: T; distanceKm: number }>;
  other: ProximityEntry<T>[];
}

const EARTH_RADIUS_KM = 6371;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/** Computes exact crow-flies Haversine distance in kilometers between two coordinates. */
export function computeDistanceKm(from: GeoCoords, to: GeoCoords): number {
  const dLat = toRadians(to.latitude - from.latitude);
  const dLon = toRadians(to.longitude - from.longitude);
  const lat1 = toRadians(from.latitude);
  const lat2 = toRadians(to.latitude);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

/** Returns true when a crow-flies distance lies within the proximity radius (default 15 km). */
export function isWithinProximity(
  distanceKm: number,
  radiusKm = PROXIMITY_RADIUS_KM,
): boolean {
  return distanceKm <= radiusKm;
}

/** Formats crow-flies distance in meters (< 1 km) or kilometers with French decimal comma. */
export function formatDistanceKm(distanceKm: number): string {
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} m`;
  }
  return `${distanceKm.toFixed(1).replace('.', ',')} km`;
}

function normalizeLookupText(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const SEINE_SAINT_DENIS_COORDS: Record<string, GeoCoords> = {
  'aubervilliers': { latitude: 48.9147, longitude: 2.3832 },
  'aulnay-sous-bois': { latitude: 48.9322, longitude: 2.4956 },
  'bagnolet': { latitude: 48.8692, longitude: 2.4181 },
  'bobigny': { latitude: 48.9086, longitude: 2.4452 },
  'bondy': { latitude: 48.9022, longitude: 2.4828 },
  'clichy-sous-bois': { latitude: 48.9125, longitude: 2.5514 },
  'coubron': { latitude: 48.9154, longitude: 2.5784 },
  'drancy': { latitude: 48.9234, longitude: 2.4451 },
  'dugny': { latitude: 48.9537, longitude: 2.4167 },
  'epinay-sur-seine': { latitude: 48.9553, longitude: 2.3091 },
  'gagny': { latitude: 48.8834, longitude: 2.5364 },
  'gournay-sur-marne': { latitude: 48.8606, longitude: 2.5778 },
  'l ile-saint-denis': { latitude: 48.9359, longitude: 2.3396 },
  'la courneuve': { latitude: 48.9317, longitude: 2.3963 },
  'le blanc-mesnil': { latitude: 48.9383, longitude: 2.4638 },
  'le bourget': { latitude: 48.9358, longitude: 2.4264 },
  'le pre-saint-gervais': { latitude: 48.8836, longitude: 2.4041 },
  'le raincy': { latitude: 48.8989, longitude: 2.5177 },
  'les lilas': { latitude: 48.8805, longitude: 2.4201 },
  'les pavillons-sous-bois': { latitude: 48.9056, longitude: 2.5106 },
  'livry-gargan': { latitude: 48.9189, longitude: 2.5361 },
  'montfermeil': { latitude: 48.8992, longitude: 2.5673 },
  'montreuil': { latitude: 48.8638, longitude: 2.4485 },
  'neuilly-plaisance': { latitude: 48.8617, longitude: 2.5071 },
  'neuilly-sur-marne': { latitude: 48.8568, longitude: 2.5308 },
  'noisy-le-grand': { latitude: 48.8398, longitude: 2.5504 },
  'noisy-le-sec': { latitude: 48.8899, longitude: 2.4526 },
  'pantin': { latitude: 48.8948, longitude: 2.4017 },
  'pierrefitte-sur-seine': { latitude: 48.9648, longitude: 2.3612 },
  'romainville': { latitude: 48.8851, longitude: 2.4357 },
  'rosny-sous-bois': { latitude: 48.8806, longitude: 2.4813 },
  'saint-denis': { latitude: 48.9362, longitude: 2.3574 },
  'saint-ouen-sur-seine': { latitude: 48.9124, longitude: 2.3342 },
  'sevran': { latitude: 48.9408, longitude: 2.5256 },
  'stains': { latitude: 48.9532, longitude: 2.3811 },
  'tremblay-en-france': { latitude: 48.9536, longitude: 2.5612 },
  'vaujours': { latitude: 48.9347, longitude: 2.5736 },
  'villemomble': { latitude: 48.8838, longitude: 2.5122 },
  'villepinte': { latitude: 48.9718, longitude: 2.5174 },
  'villetaneuse': { latitude: 48.9609, longitude: 2.3452 },
};

export const COMMUNE_COORDS: Record<string, GeoCoords> = {
  ...SEINE_SAINT_DENIS_COORDS,
  'saint-ouen': SEINE_SAINT_DENIS_COORDS['saint-ouen-sur-seine'],
  'epinay': SEINE_SAINT_DENIS_COORDS['epinay-sur-seine'],
  'pierrefitte': SEINE_SAINT_DENIS_COORDS['pierrefitte-sur-seine'],
  'tremblay': SEINE_SAINT_DENIS_COORDS['tremblay-en-france'],
  'paris': { latitude: 48.8566, longitude: 2.3522 },
  'clichy': { latitude: 48.9044, longitude: 2.3064 },
  'argenteuil': { latitude: 48.9472, longitude: 2.2467 },
  'sarcelles': { latitude: 48.9974, longitude: 2.3802 },
  'gonesse': { latitude: 48.9869, longitude: 2.4488 },
  'fontenay-sous-bois': { latitude: 48.8517, longitude: 2.4774 },
  'vincennes': { latitude: 48.8473, longitude: 2.4376 },
  'chelles': { latitude: 48.8789, longitude: 2.5931 },
};

const SORTED_COMMUNE_KEYS = Object.keys(COMMUNE_COORDS).sort((a, b) => b.length - a.length);

export const POSTAL_CODE_COORDS: Record<string, GeoCoords> = {
  '93000': SEINE_SAINT_DENIS_COORDS['bobigny'],
  '93100': SEINE_SAINT_DENIS_COORDS['montreuil'],
  '93110': SEINE_SAINT_DENIS_COORDS['rosny-sous-bois'],
  '93120': SEINE_SAINT_DENIS_COORDS['la courneuve'],
  '93130': SEINE_SAINT_DENIS_COORDS['noisy-le-sec'],
  '93140': SEINE_SAINT_DENIS_COORDS['bondy'],
  '93150': SEINE_SAINT_DENIS_COORDS['le blanc-mesnil'],
  '93160': SEINE_SAINT_DENIS_COORDS['noisy-le-grand'],
  '93170': SEINE_SAINT_DENIS_COORDS['bagnolet'],
  '93190': SEINE_SAINT_DENIS_COORDS['livry-gargan'],
  '93200': SEINE_SAINT_DENIS_COORDS['saint-denis'],
  '93210': SEINE_SAINT_DENIS_COORDS['saint-denis'],
  '93220': SEINE_SAINT_DENIS_COORDS['gagny'],
  '93230': SEINE_SAINT_DENIS_COORDS['romainville'],
  '93240': SEINE_SAINT_DENIS_COORDS['stains'],
  '93250': SEINE_SAINT_DENIS_COORDS['villemomble'],
  '93260': SEINE_SAINT_DENIS_COORDS['les lilas'],
  '93270': SEINE_SAINT_DENIS_COORDS['sevran'],
  '93290': SEINE_SAINT_DENIS_COORDS['tremblay-en-france'],
  '93300': SEINE_SAINT_DENIS_COORDS['aubervilliers'],
  '93310': SEINE_SAINT_DENIS_COORDS['le pre-saint-gervais'],
  '93320': SEINE_SAINT_DENIS_COORDS['les pavillons-sous-bois'],
  '93330': SEINE_SAINT_DENIS_COORDS['neuilly-sur-marne'],
  '93340': SEINE_SAINT_DENIS_COORDS['le raincy'],
  '93350': SEINE_SAINT_DENIS_COORDS['le bourget'],
  '93360': SEINE_SAINT_DENIS_COORDS['neuilly-plaisance'],
  '93370': SEINE_SAINT_DENIS_COORDS['montfermeil'],
  '93380': SEINE_SAINT_DENIS_COORDS['pierrefitte-sur-seine'],
  '93390': SEINE_SAINT_DENIS_COORDS['clichy-sous-bois'],
  '93400': SEINE_SAINT_DENIS_COORDS['saint-ouen-sur-seine'],
  '93410': SEINE_SAINT_DENIS_COORDS['vaujours'],
  '93420': SEINE_SAINT_DENIS_COORDS['villepinte'],
  '93430': SEINE_SAINT_DENIS_COORDS['villetaneuse'],
  '93440': SEINE_SAINT_DENIS_COORDS['dugny'],
  '93450': SEINE_SAINT_DENIS_COORDS['l ile-saint-denis'],
  '93460': SEINE_SAINT_DENIS_COORDS['gournay-sur-marne'],
  '93470': SEINE_SAINT_DENIS_COORDS['coubron'],
  '93500': SEINE_SAINT_DENIS_COORDS['pantin'],
  '93600': SEINE_SAINT_DENIS_COORDS['aulnay-sous-bois'],
  '93700': SEINE_SAINT_DENIS_COORDS['drancy'],
  '93800': SEINE_SAINT_DENIS_COORDS['epinay-sur-seine'],
};

/** Resolves approximate coordinates from a commune name, address, or 93 postal code. */
export function resolveLocationCoords(text: string): GeoCoords | null {
  const normalized = normalizeLookupText(text);
  if (!normalized) return null;

  for (const key of SORTED_COMMUNE_KEYS) {
    if (normalized.includes(key)) {
      return COMMUNE_COORDS[key];
    }
  }

  const postalMatch = text.match(/\b(93\d{3})\b/);
  if (postalMatch) {
    return POSTAL_CODE_COORDS[postalMatch[1]] ?? null;
  }

  return null;
}

/**
 * Splits items into those within radiusKm (sorted ascending by crow-flies distance)
 * and remaining items without mutating the source array.
 */
export function partitionByProximity<T>(
  items: readonly T[],
  userLocation: GeoCoords | null | undefined,
  getCoords: (item: T) => GeoCoords | null,
  radiusKm = PROXIMITY_RADIUS_KM,
): ProximityPartition<T> {
  if (!userLocation) {
    return {
      nearby: [],
      other: items.map((item) => ({ item, distanceKm: null })),
    };
  }

  const nearby: Array<{ item: T; distanceKm: number }> = [];
  const otherWithDistance: Array<{ item: T; distanceKm: number }> = [];
  const otherUnknown: ProximityEntry<T>[] = [];

  for (const item of items) {
    const coords = getCoords(item);
    if (!coords) {
      otherUnknown.push({ item, distanceKm: null });
      continue;
    }
    const distanceKm = computeDistanceKm(userLocation, coords);
    if (isWithinProximity(distanceKm, radiusKm)) {
      nearby.push({ item, distanceKm });
    } else {
      otherWithDistance.push({ item, distanceKm });
    }
  }

  nearby.sort((a, b) => a.distanceKm - b.distanceKm);
  otherWithDistance.sort((a, b) => a.distanceKm - b.distanceKm);

  return {
    nearby,
    other: [...otherWithDistance, ...otherUnknown],
  };
}

/** Computes minimum crow-flies distance from userLocation to any covered commune. */
export function computeMinDistanceToCommunes(
  userLocation: GeoCoords,
  communes: readonly string[],
): number | null {
  let minDistance: number | null = null;
  const all93Coords = Object.values(SEINE_SAINT_DENIS_COORDS);

  for (const commune of communes) {
    const normalized = normalizeLookupText(commune);
    if (!normalized) continue;

    if (normalized.includes('tout le departement') || /\b93\b/.test(normalized)) {
      for (const coords of all93Coords) {
        const d = computeDistanceKm(userLocation, coords);
        if (minDistance === null || d < minDistance) {
          minDistance = d;
        }
      }
      continue;
    }

    const coords = resolveLocationCoords(commune);
    if (!coords) continue;
    const d = computeDistanceKm(userLocation, coords);
    if (minDistance === null || d < minDistance) {
      minDistance = d;
    }
  }

  return minDistance;
}
