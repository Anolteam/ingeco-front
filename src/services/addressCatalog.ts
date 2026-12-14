import type { AdresseSuggestion } from '../types/mobilite';

export const LOCAL_93_ADDRESSES: AdresseSuggestion[] = [
  {
    label: '12 Rue de la République, 93200 Saint-Denis',
    commune: 'Saint-Denis',
    code_postal: '93200',
    latitude: 48.9362,
    longitude: 2.3574,
    contexte: '93, Seine-Saint-Denis, Île-de-France',
    source: 'catalogue_93',
  },
  {
    label: 'Place du Caquet (Gare RER D), 93200 Saint-Denis',
    commune: 'Saint-Denis',
    code_postal: '93200',
    latitude: 48.9355,
    longitude: 2.3458,
    contexte: '93, Seine-Saint-Denis, Île-de-France',
    source: 'catalogue_93',
  },
  {
    label: '3 Esplanade Jean Moulin (Préfecture), 93000 Bobigny',
    commune: 'Bobigny',
    code_postal: '93000',
    latitude: 48.9086,
    longitude: 2.4452,
    contexte: '93, Seine-Saint-Denis, Île-de-France',
    source: 'catalogue_93',
  },
  {
    label: '125 Avenue de Stalingrad (Hôpital Avicenne), 93000 Bobigny',
    commune: 'Bobigny',
    code_postal: '93000',
    latitude: 48.9145,
    longitude: 2.4241,
    contexte: '93, Seine-Saint-Denis, Île-de-France',
    source: 'catalogue_93',
  },
  {
    label: '24 Rue de Paris (Croix de Chavaux), 93100 Montreuil',
    commune: 'Montreuil',
    code_postal: '93100',
    latitude: 48.8583,
    longitude: 2.4357,
    contexte: '93, Seine-Saint-Denis, Île-de-France',
    source: 'catalogue_93',
  },
  {
    label: '1 Place Jean Jaurès (Mairie), 93100 Montreuil',
    commune: 'Montreuil',
    code_postal: '93100',
    latitude: 48.8638,
    longitude: 2.4485,
    contexte: '93, Seine-Saint-Denis, Île-de-France',
    source: 'catalogue_93',
  },
  {
    label: '18 Avenue de la Gare, 93600 Aulnay-sous-Bois',
    commune: 'Aulnay-sous-Bois',
    code_postal: '93600',
    latitude: 48.9322,
    longitude: 2.4956,
    contexte: '93, Seine-Saint-Denis, Île-de-France',
    source: 'catalogue_93',
  },
  {
    label: 'Zone Paris Nord 2 — 22 Avenue des Nations, 93420 Villepinte',
    commune: 'Villepinte',
    code_postal: '93420',
    latitude: 48.9718,
    longitude: 2.5174,
    contexte: '93, Seine-Saint-Denis, Île-de-France',
    source: 'catalogue_93',
  },
  {
    label: '2 Rue de la Commune de Paris, 93300 Aubervilliers',
    commune: 'Aubervilliers',
    code_postal: '93300',
    latitude: 48.9147,
    longitude: 2.3832,
    contexte: '93, Seine-Saint-Denis, Île-de-France',
    source: 'catalogue_93',
  },
  {
    label: '84 Avenue Jean Lolive, 93500 Pantin',
    commune: 'Pantin',
    code_postal: '93500',
    latitude: 48.8948,
    longitude: 2.4017,
    contexte: '93, Seine-Saint-Denis, Île-de-France',
    source: 'catalogue_93',
  },
  {
    label: 'Esplanade Claude Fuzier, 93140 Bondy',
    commune: 'Bondy',
    code_postal: '93140',
    latitude: 48.9022,
    longitude: 2.4828,
    contexte: '93, Seine-Saint-Denis, Île-de-France',
    source: 'catalogue_93',
  },
  {
    label: '28 Avenue du Général Leclerc, 93270 Sevran',
    commune: 'Sevran',
    code_postal: '93270',
    latitude: 48.9408,
    longitude: 2.5256,
    contexte: '93, Seine-Saint-Denis, Île-de-France',
    source: 'catalogue_93',
  },
  {
    label: "200 Boulevard du Mont d'Est (RER A), 93160 Noisy-le-Grand",
    commune: 'Noisy-le-Grand',
    code_postal: '93160',
    latitude: 48.8398,
    longitude: 2.5504,
    contexte: '93, Seine-Saint-Denis, Île-de-France',
    source: 'catalogue_93',
  },
  {
    label: '16 Avenue du Général de Gaulle (Rosny 2), 93110 Rosny-sous-Bois',
    commune: 'Rosny-sous-Bois',
    code_postal: '93110',
    latitude: 48.8806,
    longitude: 2.4813,
    contexte: '93, Seine-Saint-Denis, Île-de-France',
    source: 'catalogue_93',
  },
];

function stripAccents(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function filterLocalAddresses(query: string, limit = 8): AdresseSuggestion[] {
  const normalized = stripAccents(query);
  if (!normalized) {
    return LOCAL_93_ADDRESSES.slice(0, limit);
  }
  const tokens = normalized.split(/\s+/).filter(Boolean);
  return LOCAL_93_ADDRESSES.filter((item) => {
    const haystack = stripAccents(`${item.label} ${item.commune} ${item.code_postal}`);
    return tokens.every((tok) => haystack.includes(tok));
  }).slice(0, limit);
}

export function mergeAddressSuggestions(
  primary: AdresseSuggestion[],
  secondary: AdresseSuggestion[],
  limit = 8,
): AdresseSuggestion[] {
  const seen = new Set<string>();
  const merged: AdresseSuggestion[] = [];
  for (const item of [...primary, ...secondary]) {
    const key = stripAccents(item.label);
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(item);
      if (merged.length >= limit) break;
    }
  }
  return merged;
}
