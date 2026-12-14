import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ServicesPage } from './ServicesPage';

describe('ServicesPage', () => {
  it('renders the 6 spaces hub and routes to tabs or sub-views', async () => {
    const user = userEvent.setup();
    const onSelectService = vi.fn();
    const onNavigateTab = vi.fn();
    const onOpenProfileOrAuth = vi.fn();

    render(
      <ServicesPage
        activeService={null}
        onSelectService={onSelectService}
        onNavigateTab={onNavigateTab}
        onOpenProfileOrAuth={onOpenProfileOrAuth}
        onSubmitDemarche={vi.fn().mockResolvedValue(undefined)}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Espaces' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Mon espace personnel' }));
    expect(onOpenProfileOrAuth).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /Emploi & opportunités/i }));
    expect(onNavigateTab).toHaveBeenCalledWith('offers');

    await user.click(screen.getByRole('button', { name: /Mobilité inclusive/i }));
    expect(onNavigateTab).toHaveBeenCalledWith('mobilite');

    await user.click(screen.getByRole('button', { name: /Agenda & actualités/i }));
    expect(onNavigateTab).toHaveBeenCalledWith('agenda');

    await user.click(screen.getByRole('button', { name: /Hub jeunesse/i }));
    expect(onSelectService).toHaveBeenCalledWith('jeunesse');

    expect(screen.queryByRole('button', { name: /Depann'Age/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Entrepreneuriat/i })).not.toBeInTheDocument();
  });

  it('submits a Formation pre-registration request', async () => {
    const user = userEvent.setup();
    const onSubmitDemarche = vi.fn().mockResolvedValue(undefined);

    render(
      <ServicesPage
        activeService="formation"
        onSelectService={vi.fn()}
        onNavigateTab={vi.fn()}
        onOpenProfileOrAuth={vi.fn()}
        onSubmitDemarche={onSubmitDemarche}
      />,
    );

    await user.type(screen.getByLabelText(/Votre commune/i), 'Bobigny');
    await user.click(screen.getByRole('button', { name: /Envoyer ma demande de préinscription/i }));
    expect(onSubmitDemarche).toHaveBeenCalledWith(
      'preinscription_formation',
      expect.stringContaining('Bobigny'),
    );
  });

  it('submits Jeunesse and Numerique forms', async () => {
    const user = userEvent.setup();
    const onSubmitDemarche = vi.fn().mockResolvedValue(undefined);

    const { rerender } = render(
      <ServicesPage
        activeService="jeunesse"
        onSelectService={vi.fn()}
        onNavigateTab={vi.fn()}
        onOpenProfileOrAuth={vi.fn()}
        onSubmitDemarche={onSubmitDemarche}
      />,
    );

    await user.type(screen.getByLabelText(/Commune ou quartier/i), 'Saint-Denis');
    await user.click(screen.getByRole('button', { name: /Confirmer mon intérêt/i }));
    expect(onSubmitDemarche).toHaveBeenCalledTimes(1);

    rerender(
      <ServicesPage
        activeService="numerique"
        onSelectService={vi.fn()}
        onNavigateTab={vi.fn()}
        onOpenProfileOrAuth={vi.fn()}
        onSubmitDemarche={onSubmitDemarche}
      />,
    );

    await user.type(screen.getByLabelText(/Date souhaitée/i), '2026-12-10');
    await user.click(screen.getByRole('button', { name: /Réserver ce créneau/i }));
    expect(onSubmitDemarche).toHaveBeenCalledWith(
      'reservation_espace',
      expect.stringContaining('2026-12-10'),
    );

  });

});
