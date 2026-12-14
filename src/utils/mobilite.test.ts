import { describe, expect, it } from 'vitest';
import { mockItineraire } from '../test/mobiliteFixtures';
import {
  CARTO_BASE_TILE_URL,
  CARTO_DARK_TILE_URL,
  buildCartoTileUrl,
  computeDriverPosition,
  extractIsoDate,
  formatDateHeureTrajet,
  formatEuro,
} from './mobilite';

describe('mobilite utils', () => {
  it('formats euro values, ISO dates, and French date-times', () => {
    expect(formatEuro(2.5)).toBe('2,50 €');
    expect(formatEuro('10')).toBe('10,00 €');
    expect(extractIsoDate('2026-12-02T14:30:00')).toBe('2026-12-02');
    expect(formatDateHeureTrajet('2026-12-02T14:30:00')).toBe('02/12/2026 à 14h30');
    expect(formatDateHeureTrajet('invalid')).toBe('invalid');
  });

  it('computes driver position based on trip status', () => {
    expect(computeDriverPosition(mockItineraire, 'en_attente')).toBeNull();
    expect(computeDriverPosition(mockItineraire, 'confirmee')).toEqual({
      coords: [mockItineraire.depart_lat, mockItineraire.depart_lon],
      label: 'confirmé au départ',
    });
    expect(computeDriverPosition(mockItineraire, 'en_cours')?.label).toBe('en route');
    expect(computeDriverPosition(mockItineraire, 'terminee')).toEqual({
      coords: [mockItineraire.arrivee_lat, mockItineraire.arrivee_lon],
      label: 'arrivé à destination',
    });
  });

  it('builds CARTO tile URL for light and dark themes with optional API key', () => {
    expect(buildCartoTileUrl(null)).toBe(CARTO_BASE_TILE_URL);
    expect(buildCartoTileUrl('   ')).toBe(CARTO_BASE_TILE_URL);
    expect(buildCartoTileUrl('abc 123')).toBe(`${CARTO_BASE_TILE_URL}?key=abc%20123`);
    expect(buildCartoTileUrl(null, 'dark')).toBe(CARTO_DARK_TILE_URL);
    expect(buildCartoTileUrl('abc 123', 'dark')).toBe(`${CARTO_DARK_TILE_URL}?key=abc%20123`);
  });
});
