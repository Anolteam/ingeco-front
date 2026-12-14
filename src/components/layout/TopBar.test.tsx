import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { mockChauffeurUser, mockUsagerUser } from '../../test/mobiliteFixtures';
import { TopBar } from './TopBar';

describe('TopBar', () => {
  const baseProps = {
    activeView: 'accueil' as const,
    isMobile: false,
    user: null,
    theme: 'system' as const,
    resolvedTheme: 'light' as const,
    onCycleTheme: vi.fn(),
    onSelectTab: vi.fn(),
    onGoHome: vi.fn(),
    onOpenAuth: vi.fn(),
    onOpenProfile: vi.fn(),
    onOpenChauffeurWorkspace: vi.fn(),
    onLogout: vi.fn(),
  };

  it('renders desktop pill navigation, skip link, brand button, theme toggle, and auth CTA for visitors', async () => {
    const user = userEvent.setup();
    render(<TopBar {...baseProps} />);

    expect(screen.getByRole('link', { name: 'Aller au contenu principal' })).toHaveAttribute(
      'href',
      '#main-content',
    );

    const nav = screen.getByRole('navigation', { name: 'Navigation principale' });
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Accueil' })).toHaveAttribute('aria-current', 'page');

    await user.click(screen.getByRole('button', { name: 'Espaces' }));
    expect(baseProps.onSelectTab).toHaveBeenCalledWith('services');

    await user.click(screen.getByRole('button', { name: /Retour à l'accueil/i }));
    expect(baseProps.onGoHome).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /Connexion/i }));
    expect(baseProps.onOpenAuth).toHaveBeenCalledTimes(1);
  });

  it('opens moderator and RGPD entries from user menu and visitor bar', async () => {
    const user = userEvent.setup();
    const onOpenPrivacy = vi.fn();
    const onOpenModeration = vi.fn();

    const { rerender } = render(
      <TopBar {...baseProps} onOpenPrivacy={onOpenPrivacy} />,
    );
    await user.click(screen.getByRole('button', { name: 'Droits RGPD et cookies' }));
    expect(onOpenPrivacy).toHaveBeenCalledTimes(1);

    rerender(
      <TopBar
        {...baseProps}
        user={{ ...mockChauffeurUser, type_profil: 'moderateur' }}
        onOpenPrivacy={onOpenPrivacy}
        onOpenModeration={onOpenModeration}
      />,
    );
    await user.click(screen.getByRole('button', { name: /Moussa Diallo \(moderateur\)/i }));
    await user.click(screen.getByRole('menuitem', { name: 'Espace modération' }));
    expect(onOpenModeration).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /Moussa Diallo \(moderateur\)/i }));
    await user.click(screen.getByRole('menuitem', { name: 'Droits & RGPD' }));
    expect(onOpenPrivacy).toHaveBeenCalledTimes(2);
  });

  it('supports keyboard navigation across desktop navigation tabs', async () => {
    const user = userEvent.setup();
    render(<TopBar {...baseProps} />);

    const accueilBtn = screen.getByRole('button', { name: 'Accueil' });
    const espacesBtn = screen.getByRole('button', { name: 'Espaces' });
    const monEspaceBtn = screen.getByRole('button', { name: 'Mon espace' });

    accueilBtn.focus();
    await user.keyboard('{ArrowRight}');
    expect(espacesBtn).toHaveFocus();

    await user.keyboard('{End}');
    expect(monEspaceBtn).toHaveFocus();

    await user.keyboard('{Home}');
    expect(accueilBtn).toHaveFocus();

    await user.keyboard('{ArrowLeft}');
    expect(monEspaceBtn).toHaveFocus();
  });

  it('opens user dropdown menu and navigates to profile or logs out', async () => {
    const user = userEvent.setup();
    render(<TopBar {...baseProps} user={mockUsagerUser} />);

    const accountBtn = screen.getByRole('button', { name: /Karim Benali \(usager\)/i });
    await user.click(accountBtn);

    expect(screen.getByRole('menu', { name: 'Menu utilisateur' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Mon Espace Chauffeur' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('menuitem', { name: 'Afficher le profil' }));
    expect(baseProps.onOpenProfile).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Déconnexion' }));
    expect(baseProps.onLogout).toHaveBeenCalledTimes(1);
  });

  it('exposes driver workspace item for chauffeur and closes on Escape', async () => {
    const user = userEvent.setup();
    render(<TopBar {...baseProps} user={mockChauffeurUser} />);

    await user.click(screen.getByRole('button', { name: /Moussa Diallo \(chauffeur\)/i }));
    expect(screen.getByRole('menuitem', { name: 'Mon Espace Chauffeur' })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Moussa Diallo \(chauffeur\)/i }));
    await user.click(screen.getByRole('menuitem', { name: 'Mon Espace Chauffeur' }));
    expect(baseProps.onOpenChauffeurWorkspace).toHaveBeenCalledTimes(1);
  });

  it('uses fixed pointer-events-none floating layout over fullscreen map on mobile', () => {
    const { container } = render(<TopBar {...baseProps} isMobile floating />);
    const header = container.querySelector('header');
    expect(header?.className).toContain('fixed');
    expect(header?.className).toContain('pointer-events-none');
    expect(screen.queryByRole('navigation', { name: 'Navigation principale' })).not.toBeInTheDocument();
  });
});
