import { useCallback, useState } from 'react';

export const PRIVACY_CONSENT_STORAGE_KEY = 'ingeco_privacy_consent';
const USER_LOCATION_STORAGE_KEY = 'ingeco:user-location';

export interface PrivacyConsentState {
  version: string;
  decided: boolean;
  decidedAt: string | null;
  essential: true;
  geolocation: boolean;
  externalMaps: boolean;
}

const DEFAULT_CONSENT: PrivacyConsentState = {
  version: '1.0',
  decided: false,
  decidedAt: null,
  essential: true,
  geolocation: false,
  externalMaps: false,
};

function readStoredConsent(): PrivacyConsentState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return DEFAULT_CONSENT;
    }
    const raw = window.localStorage.getItem(PRIVACY_CONSENT_STORAGE_KEY);
    if (!raw) return DEFAULT_CONSENT;
    const parsed = JSON.parse(raw) as Partial<PrivacyConsentState>;
    if (typeof parsed.decided !== 'boolean') {
      return DEFAULT_CONSENT;
    }
    return {
      version: typeof parsed.version === 'string' ? parsed.version : '1.0',
      decided: parsed.decided,
      decidedAt: typeof parsed.decidedAt === 'string' ? parsed.decidedAt : null,
      essential: true,
      geolocation: Boolean(parsed.geolocation),
      externalMaps: Boolean(parsed.externalMaps),
    };
  } catch {
    return DEFAULT_CONSENT;
  }
}

function persistConsent(next: PrivacyConsentState): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(PRIVACY_CONSENT_STORAGE_KEY, JSON.stringify(next));
    }
    if (!next.geolocation && typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.removeItem(USER_LOCATION_STORAGE_KEY);
    }
  } catch {
    // Ignore restricted storage mode errors
  }
}

export function usePrivacyConsent() {
  const [consent, setConsent] = useState<PrivacyConsentState>(() => readStoredConsent());

  const savePreferences = useCallback(
    (prefs: { geolocation: boolean; externalMaps: boolean }) => {
      const next: PrivacyConsentState = {
        version: '1.0',
        decided: true,
        decidedAt: new Date().toISOString(),
        essential: true,
        geolocation: prefs.geolocation,
        externalMaps: prefs.externalMaps,
      };
      persistConsent(next);
      setConsent(next);
    },
    [],
  );

  const acceptAll = useCallback(() => {
    savePreferences({ geolocation: true, externalMaps: true });
  }, [savePreferences]);

  const rejectOptional = useCallback(() => {
    savePreferences({ geolocation: false, externalMaps: false });
  }, [savePreferences]);

  const resetConsent = useCallback(() => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(PRIVACY_CONSENT_STORAGE_KEY);
      }
      if (typeof window !== 'undefined' && window.sessionStorage) {
        window.sessionStorage.removeItem(USER_LOCATION_STORAGE_KEY);
      }
    } catch {
      // Ignore storage access errors
    }
    setConsent(DEFAULT_CONSENT);
  }, []);

  return {
    consent,
    acceptAll,
    rejectOptional,
    savePreferences,
    resetConsent,
  };
}
