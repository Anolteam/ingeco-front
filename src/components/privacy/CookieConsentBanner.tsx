import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import type { PrivacyConsentState } from '../../hooks/usePrivacyConsent';
import { Button, Card, CheckboxField } from '../ui';

export interface CookieConsentBannerProps {
  consent: PrivacyConsentState;
  onAcceptAll: () => void;
  onRejectOptional: () => void;
  onSavePreferences: (prefs: { geolocation: boolean; externalMaps: boolean }) => void;
  onOpenPrivacyPage: () => void;
}

export function CookieConsentBanner({
  consent,
  onAcceptAll,
  onRejectOptional,
  onSavePreferences,
  onOpenPrivacyPage,
}: CookieConsentBannerProps) {
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [geoChoice, setGeoChoice] = useState(consent.geolocation);
  const [mapsChoice, setMapsChoice] = useState(consent.externalMaps);

  if (consent.decided) {
    return null;
  }

  return (
    <aside
      aria-label="Gestion des cookies et de la confidentialité"
      data-testid="cookie-consent-banner"
      className="fixed inset-x-3 bottom-[84px] z-[var(--z-toast)] sm:left-auto sm:right-5 sm:max-w-lg lg:bottom-5"
    >
      <Card surface="100" padding="md" className="space-y-3 border border-border shadow-soft">
        <div className="flex items-start gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
            <ShieldCheck size={17} strokeWidth={1.75} aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-ink">
              Respect de votre vie privée &amp; Cookies (RGPD)
            </p>
            <p className="text-xs leading-relaxed text-ink-muted">
              Les traceurs essentiels assurent votre session et votre thème sans publicité.
              Choisissez si vous autorisez la géolocalisation à 15 km et les services
              cartographiques tiers.
            </p>
          </div>
        </div>

        {customizeOpen && (
          <div className="space-y-2 rounded-[var(--radius-sm)] border border-border bg-surface-200 p-3">
            <p className="text-xs font-semibold text-ink">Préférences granulaires</p>
            <p className="text-[11px] text-ink-muted">
              • Cookies et stockages essentiels (session JWT, thème, consentement) : toujours actifs.
            </p>
            <CheckboxField
              id="cookie-pref-geo"
              label="Géolocalisation locale & proximité (rayon 15 km à vol d'oiseau)"
              checked={geoChoice}
              onChange={setGeoChoice}
            />
            <CheckboxField
              id="cookie-pref-maps"
              label="Cartographie & itinéraires externes (OpenStreetMap / CARTO / BAN / OSRM)"
              checked={mapsChoice}
              onChange={setMapsChoice}
            />
            <div className="flex justify-end pt-1">
              <Button
                variant="primary"
                size="sm"
                onClick={() =>
                  onSavePreferences({ geolocation: geoChoice, externalMaps: mapsChoice })
                }
              >
                Enregistrer mes choix
              </Button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onOpenPrivacyPage}
            className="text-xs font-medium text-brand underline underline-offset-2 hover:text-brand-hover"
          >
            Droits &amp; RGPD
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" onClick={onRejectOptional}>
              Tout refuser
            </Button>
            <Button
              variant="secondary"
              size="sm"
              aria-expanded={customizeOpen}
              onClick={() => setCustomizeOpen((prev) => !prev)}
            >
              Personnaliser
            </Button>
            <Button variant="secondary" size="sm" onClick={onAcceptAll}>
              Tout accepter
            </Button>
          </div>
        </div>
      </Card>
    </aside>
  );
}
