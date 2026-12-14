import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CookieConsentBanner } from './CookieConsentBanner';

describe('CookieConsentBanner', () => {
  const baseConsent = {
    version: '1.0',
    decided: false,
    decidedAt: null,
    essential: true as const,
    geolocation: false,
    externalMaps: false,
  };

  it('hides when consent is already decided', () => {
    const { container } = render(
      <CookieConsentBanner
        consent={{ ...baseConsent, decided: true }}
        onAcceptAll={vi.fn()}
        onRejectOptional={vi.fn()}
        onSavePreferences={vi.fn()}
        onOpenPrivacyPage={vi.fn()}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('triggers equal-prominence actions and granular customization', async () => {
    const user = userEvent.setup();
    const onAcceptAll = vi.fn();
    const onRejectOptional = vi.fn();
    const onSavePreferences = vi.fn();
    const onOpenPrivacyPage = vi.fn();

    render(
      <CookieConsentBanner
        consent={baseConsent}
        onAcceptAll={onAcceptAll}
        onRejectOptional={onRejectOptional}
        onSavePreferences={onSavePreferences}
        onOpenPrivacyPage={onOpenPrivacyPage}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Tout refuser' }));
    expect(onRejectOptional).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Tout accepter' }));
    expect(onAcceptAll).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Droits & RGPD' }));
    expect(onOpenPrivacyPage).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Personnaliser' }));
    const geoCheckbox = screen.getByLabelText(/Géolocalisation locale/i);
    expect(geoCheckbox).not.toBeChecked();
    await user.click(geoCheckbox);
    await user.click(screen.getByRole('button', { name: 'Enregistrer mes choix' }));
    expect(onSavePreferences).toHaveBeenCalledWith({ geolocation: true, externalMaps: false });
  });
});
