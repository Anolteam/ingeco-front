import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PwaInstallPrompt } from './PwaInstallPrompt';

describe('PwaInstallPrompt', () => {
  it('renders native install banner for Android/Chrome and triggers promptInstall', async () => {
    const user = userEvent.setup();
    const onPromptInstall = vi.fn().mockResolvedValue('accepted');
    const onDismiss = vi.fn();

    render(
      <PwaInstallPrompt
        canPromptNative
        canShowIosGuide={false}
        dismissed={false}
        onPromptInstall={onPromptInstall}
        onDismiss={onDismiss}
      />,
    );

    expect(screen.getByRole('region', { name: /Installer l'application INGECO/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Installer' }));
    expect(onPromptInstall).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: "Fermer la bannière d'installation" }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('opens iOS Safari installation guide modal with steps and closes cleanly', async () => {
    const user = userEvent.setup();
    render(
      <PwaInstallPrompt
        canPromptNative={false}
        canShowIosGuide
        dismissed={false}
        onPromptInstall={vi.fn().mockResolvedValue('unavailable')}
        onDismiss={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Installer sur iOS' }));
    expect(
      screen.getByRole('dialog', { name: /Installer INGECO sur iPhone \/ iPad/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Sur l'écran d'accueil/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Compris' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders nothing when dismissed or unavailable', () => {
    const { container } = render(
      <PwaInstallPrompt
        canPromptNative
        canShowIosGuide={false}
        dismissed
        onPromptInstall={vi.fn()}
        onDismiss={vi.fn()}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
