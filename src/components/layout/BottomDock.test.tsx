import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { BottomDock } from './BottomDock';

describe('BottomDock', () => {
  it('renders the 4 Figma primary navigation items and marks active route', async () => {
    const user = userEvent.setup();
    const onSelectTab = vi.fn();

    render(<BottomDock activeView="offers" onSelectTab={onSelectTab} />);

    const nav = screen.getByRole('navigation', { name: 'Navigation principale' });
    expect(nav).toBeInTheDocument();

    const espacesBtn = screen.getByRole('button', { name: 'Espaces' });
    expect(espacesBtn).toHaveAttribute('aria-current', 'page');
    expect(espacesBtn.className).toContain('shadow-pill');
    expect(screen.getByRole('button', { name: 'Accueil' })).not.toHaveAttribute('aria-current');

    await user.click(screen.getByRole('button', { name: 'Accueil' }));
    expect(onSelectTab).toHaveBeenCalledWith('accueil');

    await user.click(screen.getByRole('button', { name: 'Espaces' }));
    expect(onSelectTab).toHaveBeenCalledWith('services');

    await user.click(screen.getByRole('button', { name: 'Agenda' }));
    expect(onSelectTab).toHaveBeenCalledWith('agenda');

    await user.click(screen.getByRole('button', { name: 'Mon espace' }));
    expect(onSelectTab).toHaveBeenCalledWith('profil');
  });

  it('supports keyboard arrow, Home, and End focus navigation across dock buttons', async () => {
    const user = userEvent.setup();
    render(<BottomDock activeView="accueil" onSelectTab={vi.fn()} />);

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
});
