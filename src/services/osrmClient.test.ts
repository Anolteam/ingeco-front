import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AdresseSuggestion, Itineraire } from '../types/mobilite';
import {
  cleanSyntheticPostalCode,
  fetchBrowserAddressSuggestions,
  fetchBrowserReverseGeocode,
  fetchBrowserRoadRoute,
} from './osrmClient';

const FALLBACK_ROUTE: Itineraire = {
  adresse_depart_resolue: '24 rue de Paris, 93000 Montreuil',
  adresse_arrivee_resolue: '18 avenue de la Gare, 93000 Aulnay-sous-Bois',
  depart_lat: 48.8638,
  depart_lon: 2.4485,
  arrivee_lat: 48.9386,
  arrivee_lon: 2.4906,
  distance_km: 12.1,
  duree_minutes: 25,
  geometrie: [
    [48.8638, 2.4485],
    [48.9386, 2.4906],
  ],
  etapes: ['Estimation locale'],
  tarif_solidaire_estime: '10.26',
  source_calcul: 'estimation_locale',
};

describe('osrmClient', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('strips conflicting 93000 postal codes for non-Bobigny communes', () => {
    expect(cleanSyntheticPostalCode('24 rue de Paris, 93000 Montreuil')).toBe(
      '24 rue de Paris, Montreuil',
    );
    expect(cleanSyntheticPostalCode('3 Esplanade Jean Moulin, 93000 Bobigny')).toBe(
      '3 Esplanade Jean Moulin, 93000 Bobigny',
    );
  });

  it('fetches BAN geocoding and OSRM road geometry with French maneuver steps', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('api-adresse.data.gouv.fr')) {
        const isMontreuil = url.includes('Montreuil');
        return new Response(
          JSON.stringify({
            features: [
              {
                geometry: { coordinates: isMontreuil ? [2.4485, 48.8638] : [2.4906, 48.9386] },
                properties: {
                  label: isMontreuil ? '24 Rue de Paris, Montreuil' : '18 Avenue de la Gare, Aulnay',
                },
              },
            ],
          }),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify({
          code: 'Ok',
          routes: [
            {
              distance: 14200,
              duration: 1560,
              geometry: {
                coordinates: [
                  [2.4485, 48.8638],
                  [2.4601, 48.8912],
                  [2.478, 48.918],
                  [2.4906, 48.9386],
                ],
              },
              legs: [
                {
                  steps: [
                    { name: 'Rue de Paris', maneuver: { type: 'depart' }, distance: 400 },
                    {
                      name: 'Avenue Jean Jaurès',
                      maneuver: { type: 'turn', modifier: 'right' },
                      distance: 5200,
                    },
                    {
                      name: 'Boulevard de Strasbourg',
                      maneuver: { type: 'roundabout', exit: 2 },
                      distance: 150,
                    },
                    { name: '', maneuver: { type: 'arrive' }, distance: 0 },
                  ],
                },
              ],
            },
          ],
        }),
        { status: 200 },
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const route = await fetchBrowserRoadRoute(
      '24 rue de Paris, 93000 Montreuil',
      '18 avenue de la Gare, 93000 Aulnay-sous-Bois',
      FALLBACK_ROUTE,
      { force: true },
    );

    expect(route.source_calcul).toBe('osrm');
    expect(route.distance_km).toBe(14.2);
    expect(route.duree_minutes).toBe(26);
    expect(route.geometrie).toHaveLength(4);
    expect(route.geometrie[0]).toEqual([48.8638, 2.4485]);
    expect(route.etapes.some((s) => s.includes('Tourner à droite sur Avenue Jean Jaurès'))).toBe(
      true,
    );
    expect(route.etapes.some((s) => s.toLowerCase().includes('rond-point'))).toBe(true);
  });

  it('still calls OSRM using fallback coordinates when BAN returns empty, and recovers if OSRM fails', async () => {
    const emptyBanThenOsrm = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('api-adresse.data.gouv.fr')) {
        return new Response(JSON.stringify({ features: [] }), { status: 200 });
      }
      return new Response(
        JSON.stringify({
          code: 'Ok',
          routes: [
            {
              distance: 9800,
              duration: 1140,
              geometry: {
                coordinates: [
                  [2.4485, 48.8638],
                  [2.47, 48.9],
                  [2.4906, 48.9386],
                ],
              },
              legs: [{ steps: [] }],
            },
          ],
        }),
        { status: 200 },
      );
    });
    vi.stubGlobal('fetch', emptyBanThenOsrm);

    const routed = await fetchBrowserRoadRoute(
      'Adresse A unique',
      'Adresse B unique',
      FALLBACK_ROUTE,
      { force: true },
    );
    expect(routed.source_calcul).toBe('osrm');
    expect(routed.geometrie).toHaveLength(3);

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    const degraded = await fetchBrowserRoadRoute(
      'Adresse C offline',
      'Adresse D offline',
      FALLBACK_ROUTE,
      { force: true },
    );
    expect(degraded).toEqual(FALLBACK_ROUTE);
  });

  it('fetches browser BAN address autocomplete suggestions with fallback merge', async () => {
    const fallbackItems: AdresseSuggestion[] = [
      {
        label: '3 Esplanade Jean Moulin (Préfecture), 93000 Bobigny',
        commune: 'Bobigny',
        code_postal: '93000',
        latitude: 48.9086,
        longitude: 2.4452,
        contexte: '93, Seine-Saint-Denis, Île-de-France',
        source: 'catalogue_93',
      },
    ];
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            features: [
              {
                geometry: { coordinates: [2.4452, 48.9086] },
                properties: {
                  label: '3 Esplanade Jean Moulin, 93000 Bobigny',
                  city: 'Bobigny',
                  postcode: '93000',
                  context: '93, Seine-Saint-Denis, Île-de-France',
                },
              },
            ],
          }),
          { status: 200 },
        ),
      ),
    );

    const hits = await fetchBrowserAddressSuggestions('Bobigny', fallbackItems, 6, {
      force: true,
    });
    expect(hits[0].source).toBe('ban');
    expect(hits[0].label).toBe('3 Esplanade Jean Moulin, 93000 Bobigny');
    expect(hits).toHaveLength(2);
  });

  it('reverse geocodes coordinates via BAN with fallback on failure', async () => {
    const fallback: AdresseSuggestion = {
      label: '12 Rue de la République, 93200 Saint-Denis',
      commune: 'Saint-Denis',
      code_postal: '93200',
      latitude: 48.9362,
      longitude: 2.3574,
      contexte: '93, Seine-Saint-Denis, Île-de-France',
      source: 'catalogue_93',
    };

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            features: [
              {
                properties: {
                  label: '10 Rue Gabriel Péri, 93200 Saint-Denis',
                  city: 'Saint-Denis',
                  postcode: '93200',
                  context: '93, Seine-Saint-Denis, Île-de-France',
                },
              },
            ],
          }),
          { status: 200 },
        ),
      ),
    );

    const hit = await fetchBrowserReverseGeocode(48.9362, 2.3574, fallback, { force: true });
    expect(hit.source).toBe('ban');
    expect(hit.label).toBe('10 Rue Gabriel Péri, 93200 Saint-Denis');

    vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new Error('offline')));
    const recovered = await fetchBrowserReverseGeocode(48.9362, 2.3574, fallback, { force: true });
    expect(recovered).toEqual(fallback);
  });
});
