import { describe, expect, it } from 'vitest';
import { formatLongDate, getContactKind } from './offer-labels';

describe('formatLongDate', () => {
  it('writes the date in full French', () => {
    expect(formatLongDate('2026-11-16T10:00:00')).toBe('16 novembre 2026');
  });
});

describe('getContactKind', () => {
  it.each([
    ['recrutement@logi93.fr', 'email'],
    ['  rh@tech-insertion.fr  ', 'email'],
    ['01 48 13 00 00', 'phone'],
    ['+33 6 12 34 56 78', 'phone'],
    ['06.12.34.56.78', 'phone'],
    ['Mme Diallo, accueil de la Mission Locale', 'text'],
    ['rh@', 'text'],
    ['12 34', 'text'],
  ])('classifies %j as %s', (contact, expected) => {
    expect(getContactKind(contact)).toBe(expected);
  });
});
