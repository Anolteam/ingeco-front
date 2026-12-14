import { describe, expect, it } from 'vitest';
import {
  COMMUNE_COORDS,
  PROXIMITY_RADIUS_KM,
  computeDistanceKm,
  computeMinDistanceToCommunes,
  formatDistanceKm,
  isWithinProximity,
  partitionByProximity,
  resolveLocationCoords,
} from './proximity';

describe('proximity utilities (15 km crow-flies)', () => {
  const saintDenis = { latitude: 48.9362, longitude: 2.3574 };
  const bobigny = { latitude: 48.9086, longitude: 2.4452 };
  const noisyLeGrand = { latitude: 48.8398, longitude: 2.5504 };

  it('computes accurate crow-flies Haversine distance in kilometers', () => {
    expect(computeDistanceKm(saintDenis, saintDenis)).toBe(0);

    const sdToBobigny = computeDistanceKm(saintDenis, bobigny);
    expect(sdToBobigny).toBeGreaterThan(6.5);
    expect(sdToBobigny).toBeLessThan(7.8);

    const sdToNoisy = computeDistanceKm(saintDenis, noisyLeGrand);
    expect(sdToNoisy).toBeGreaterThan(PROXIMITY_RADIUS_KM);
  });

  it('checks 15 km proximity boundary accurately', () => {
    expect(PROXIMITY_RADIUS_KM).toBe(15);
    expect(isWithinProximity(0)).toBe(true);
    expect(isWithinProximity(15)).toBe(true);
    expect(isWithinProximity(15.01)).toBe(false);
    expect(isWithinProximity(4.2, 5)).toBe(true);
  });

  it('formats distances in meters under 1 km and kilometers with French comma', () => {
    expect(formatDistanceKm(0.45)).toBe('450 m');
    expect(formatDistanceKm(1)).toBe('1,0 km');
    expect(formatDistanceKm(7.34)).toBe('7,3 km');
    expect(formatDistanceKm(15)).toBe('15,0 km');
  });

  it('resolves commune names and 93 postal codes case- and accent-insensitively', () => {
    expect(Object.keys(COMMUNE_COORDS).length).toBeGreaterThanOrEqual(40);
    expect(resolveLocationCoords('Epinay-sur-Seine (93)')).toEqual(
      resolveLocationCoords('Épinay-sur-Seine'),
    );
    expect(resolveLocationCoords('Maison de Quartier, 93160 Noisy-le-Grand')).toEqual(
      COMMUNE_COORDS['noisy-le-grand'],
    );
    expect(resolveLocationCoords('Maison de Quartier, 93130 Noisy-le-Sec')).toEqual(
      COMMUNE_COORDS['noisy-le-sec'],
    );
    expect(resolveLocationCoords('14 rue inconnue, 93200')).toEqual(
      COMMUNE_COORDS['saint-denis'],
    );
    expect(resolveLocationCoords('Adresse inconnue hors zone')).toBeNull();
  });

  it('partitions items by 15 km crow-flies proximity without mutating input', () => {
    const items = [
      { id: 'far', coords: noisyLeGrand },
      { id: 'unknown', coords: null },
      { id: 'near-2', coords: bobigny },
      { id: 'near-1', coords: saintDenis },
    ];
    const snapshot = [...items];

    const noUserResult = partitionByProximity(items, null, (item) => item.coords);
    expect(noUserResult.nearby).toEqual([]);
    expect(noUserResult.other.map((entry) => entry.item.id)).toEqual([
      'far',
      'unknown',
      'near-2',
      'near-1',
    ]);

    const withUserResult = partitionByProximity(items, saintDenis, (item) => item.coords);
    expect(withUserResult.nearby.map((entry) => entry.item.id)).toEqual(['near-1', 'near-2']);
    expect(withUserResult.nearby[0].distanceKm).toBe(0);
    expect(withUserResult.other.map((entry) => entry.item.id)).toEqual(['far', 'unknown']);
    expect(withUserResult.other[1].distanceKm).toBeNull();
    expect(items).toEqual(snapshot);
  });

  it('computes minimum distance to covered communes including department-wide 93', () => {
    expect(computeMinDistanceToCommunes(saintDenis, ['Tout le département 93'])).toBeLessThan(1);
    expect(computeMinDistanceToCommunes(saintDenis, ['93'])).toBeLessThan(1);
    expect(
      computeMinDistanceToCommunes(saintDenis, ['Noisy-le-Grand', 'Bobigny']),
    ).toBeCloseTo(computeDistanceKm(saintDenis, bobigny), 5);
    expect(computeMinDistanceToCommunes(saintDenis, ['Zone inconnue'])).toBeNull();
  });
});
