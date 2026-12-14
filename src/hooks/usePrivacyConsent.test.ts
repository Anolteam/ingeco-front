import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { PRIVACY_CONSENT_STORAGE_KEY, usePrivacyConsent } from './usePrivacyConsent';

describe('usePrivacyConsent', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('starts undecided with optional trackers disabled by default', () => {
    const { result } = renderHook(() => usePrivacyConsent());
    expect(result.current.consent).toEqual({
      version: '1.0',
      decided: false,
      decidedAt: null,
      essential: true,
      geolocation: false,
      externalMaps: false,
    });
  });

  it('persists acceptAll and rejects/clears location on rejectOptional', () => {
    window.sessionStorage.setItem(
      'ingeco:user-location',
      JSON.stringify({ latitude: 48.9, longitude: 2.3 }),
    );
    const { result } = renderHook(() => usePrivacyConsent());

    act(() => {
      result.current.acceptAll();
    });
    expect(result.current.consent.decided).toBe(true);
    expect(result.current.consent.geolocation).toBe(true);
    expect(result.current.consent.externalMaps).toBe(true);
    expect(window.localStorage.getItem(PRIVACY_CONSENT_STORAGE_KEY)).toContain('"decided":true');

    act(() => {
      result.current.rejectOptional();
    });
    expect(result.current.consent.geolocation).toBe(false);
    expect(result.current.consent.externalMaps).toBe(false);
    expect(window.sessionStorage.getItem('ingeco:user-location')).toBeNull();
  });

  it('saves custom preferences and resets back to undecided', () => {
    const { result } = renderHook(() => usePrivacyConsent());

    act(() => {
      result.current.savePreferences({ geolocation: true, externalMaps: false });
    });
    expect(result.current.consent.geolocation).toBe(true);
    expect(result.current.consent.externalMaps).toBe(false);

    act(() => {
      result.current.resetConsent();
    });
    expect(result.current.consent.decided).toBe(false);
    expect(result.current.consent.geolocation).toBe(false);
  });
});
