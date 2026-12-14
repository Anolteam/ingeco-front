import type {
  CategoriePointMobilite,
  Itineraire,
  NiveauFrein,
  StatutInsertionDiagnostic,
  StatutTrajet,
  TypeDispositifMobilite,
} from '../types/mobilite';

export type BadgeTone = 'neutral' | 'brand' | 'accent' | 'success' | 'danger';

export const CATEGORIE_POINT_META: Record<
  CategoriePointMobilite,
  { label: string; tone: BadgeTone; mapColor: string }
> = {
  transport_commun: {
    label: 'Transports en commun',
    tone: 'brand',
    mapColor: '#6699A1',
  },
  velo_partage: {
    label: 'Vélo partagé',
    tone: 'success',
    mapColor: '#5E9E8C',
  },
  aide_navigo: {
    label: 'Navigo Solidarité',
    tone: 'brand',
    mapColor: '#6699A1',
  },
  garage_solidaire: {
    label: 'Garage solidaire',
    tone: 'accent',
    mapColor: '#CFA390',
  },
  auto_ecole_solidaire: {
    label: 'Auto-école solidaire',
    tone: 'danger',
    mapColor: '#C86D5B',
  },
};

export const CATEGORIE_POINT_OPTIONS = Object.keys(
  CATEGORIE_POINT_META,
) as CategoriePointMobilite[];

export const TYPE_DISPOSITIF_META: Record<
  TypeDispositifMobilite,
  { label: string; tone: BadgeTone }
> = {
  aide_transport: { label: 'Aides transport (Navigo)', tone: 'brand' },
  aide_permis: { label: 'Aides au permis', tone: 'accent' },
  microcredit_vehicule: { label: 'Microcrédit véhicule', tone: 'success' },
  garage_solidaire: { label: 'Garages solidaires', tone: 'neutral' },
};

export const TYPE_DISPOSITIF_OPTIONS = Object.keys(
  TYPE_DISPOSITIF_META,
) as TypeDispositifMobilite[];

export const STATUT_INSERTION_LABELS: Record<StatutInsertionDiagnostic, string> = {
  rsa_ass: 'Bénéficiaire RSA / ASS',
  jeune_16_25: 'Jeune 16-25 ans (Mission Locale)',
  demandeur_emploi: "Personne en recherche d'emploi",
  salarie_insertion: 'Salarié·e en insertion',
  autre: 'Habitant·e du 93',
};

export const NIVEAU_FREIN_META: Record<NiveauFrein, { label: string; tone: BadgeTone }> = {
  faible: { label: 'Faible', tone: 'success' },
  modere: { label: 'Modéré', tone: 'accent' },
  eleve: { label: 'Élevé', tone: 'danger' },
};

export const STATUT_TRAJET_META: Record<StatutTrajet, { label: string; tone: BadgeTone }> = {
  en_attente: { label: 'En attente', tone: 'accent' },
  confirmee: { label: 'Confirmée', tone: 'brand' },
  en_cours: { label: 'En cours', tone: 'brand' },
  terminee: { label: 'Terminée', tone: 'success' },
  annulee: { label: 'Annulée', tone: 'neutral' },
};

export function formatEuro(value: string | number): string {
  const num = Number(value);
  return `${num.toFixed(2).replace('.', ',')} €`;
}

/** Extract YYYY-MM-DD prefix from an ISO date-time string. */
export function extractIsoDate(iso: string): string {
  return iso.slice(0, 10);
}

/** Deterministic FR date-time label (DD/MM/YYYY à HHhMM) from ISO string. */
export function formatDateHeureTrajet(iso: string): string {
  const datePart = iso.slice(0, 10);
  const parts = datePart.split('-');
  const timePart = iso.length >= 16 ? iso.slice(11, 16) : '00:00';
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]} à ${timePart.replace(':', 'h')}`;
}

export function computeDriverPosition(
  itineraire: Itineraire,
  statutTrajet?: StatutTrajet,
): { coords: [number, number]; label: string } | null {
  if (statutTrajet === 'confirmee') {
    return { coords: [itineraire.depart_lat, itineraire.depart_lon], label: 'confirmé au départ' };
  }
  if (statutTrajet === 'en_cours') {
    const pts = itineraire.geometrie;
    const mid = pts[Math.floor(pts.length / 2)] ?? [itineraire.depart_lat, itineraire.depart_lon];
    return { coords: mid, label: 'en route' };
  }
  if (statutTrajet === 'terminee') {
    return { coords: [itineraire.arrivee_lat, itineraire.arrivee_lon], label: 'arrivé à destination' };
  }
  return null;
}

export const CARTO_BASE_TILE_URL =
  'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';

export const CARTO_DARK_TILE_URL =
  'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';

/** Builds the CARTO basemap tile template URL for light or dark mode, appending `?key=` when configured. */
export function buildCartoTileUrl(
  apiKey: string | null = import.meta.env.VITE_CARTO_API_KEY ?? null,
  theme: 'light' | 'dark' = 'light',
): string {
  const baseUrl = theme === 'dark' ? CARTO_DARK_TILE_URL : CARTO_BASE_TILE_URL;
  const trimmed = apiKey?.trim();
  return trimmed ? `${baseUrl}?key=${encodeURIComponent(trimmed)}` : baseUrl;
}
