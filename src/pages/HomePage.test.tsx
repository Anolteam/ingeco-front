import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { makeEvenement } from '../test/agendaFixtures';
import { mockDispositifs } from '../test/mobiliteFixtures';
import type { Offer } from '../types/offer';
import { HomePage } from './HomePage';

const sampleOffers: Offer[] = [
  {
    id_offre: 1,
    created_by: 1,
    intitule_poste: 'Médiateur numérique',
    description: 'Accompagnement aux démarches.',
    type_contrat: 'CDI',
    nom_entreprise: 'Atelier 93',
    localisation: 'Bobigny (93)',
    date_publication: '2026-12-01',
    statut: 'active',
    tags: ['Numérique'],
    updated_at: '2026-12-01T10:00:00',
  },
];

describe('HomePage', () => {
  it('filters across spaces, offers, events, and mobility devices and navigates on click', async () => {
    const user = userEvent.setup();
    const onNavigateTab = vi.fn();
    const onOpenService = vi.fn();

    render(
      <HomePage
        offers={sampleOffers}
        evenements={[makeEvenement()]}
        dispositifs={mockDispositifs}
        onNavigateTab={onNavigateTab}
        onOpenService={onOpenService}
      />,
    );

    expect(
      screen.getByRole('heading', { name: 'Vos démarches et services en Seine-Saint-Denis' }),
    ).toBeInTheDocument();

    const heroBanner = document.querySelector('[data-slot="desktop-hero-banner"]');
    expect(heroBanner).toBeInTheDocument();
    expect(heroBanner?.className).toContain('hidden lg:grid');

    await user.click(screen.getByRole('button', { name: 'Commander un trajet' }));
    expect(onNavigateTab).toHaveBeenCalledWith('mobilite');

    await user.click(screen.getByRole('button', { name: 'Explorer les services' }));
    expect(onNavigateTab).toHaveBeenCalledWith('services');

    const searchInput = screen.getByLabelText('Rechercher un service, une offre ou un atelier');
    await user.type(searchInput, 'Médiateur');

    const resultBtn = screen.getByRole('button', { name: /Médiateur numérique/i });
    await user.click(resultBtn);
    expect(onNavigateTab).toHaveBeenCalledWith('offers');

    await user.clear(searchInput);
    await user.type(searchInput, 'Atelier');
    await user.click(screen.getAllByRole('button', { name: /Atelier CV minute/i })[0]);
    expect(onNavigateTab).toHaveBeenCalledWith('agenda');

    await user.clear(searchInput);
    await user.type(searchInput, 'Navigo');
    await user.click(screen.getByRole('button', { name: /75 % \/ Gratuité/i }));
    expect(onNavigateTab).toHaveBeenCalledWith('mobilite');

    await user.clear(searchInput);
    await user.type(searchInput, 'Formation');
    await user.click(screen.getByRole('button', { name: /Formation - Potentiel réussite/i }));
    expect(onOpenService).toHaveBeenCalledWith('formation');

    await user.clear(searchInput);
    await user.type(searchInput, 'Erasmus');
    await user.click(screen.getByRole('button', { name: /Hub jeunesse/i }));
    expect(onOpenService).toHaveBeenCalledWith('jeunesse');

    await user.clear(searchInput);
    await user.type(searchInput, 'Depann');
    expect(screen.queryByRole('button', { name: /Depann'Age/i })).not.toBeInTheDocument();

    await user.clear(searchInput);
    await user.type(searchInput, 'inexistantxyz');
    expect(screen.getByText(/Aucun résultat direct/i)).toBeInTheDocument();

    expect(screen.getByRole('heading', { name: 'Cette semaine' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Tout voir' }));
    expect(onNavigateTab).toHaveBeenCalledWith('agenda');

    await user.click(screen.getByRole('button', { name: /Atelier CV minute/i }));
    expect(onNavigateTab).toHaveBeenCalledWith('agenda');
  });

  it('shows employment fallback card when no upcoming event is present', async () => {
    const user = userEvent.setup();
    const onNavigateTab = vi.fn();
    render(
      <HomePage
        offers={sampleOffers}
        evenements={[]}
        dispositifs={[]}
        onNavigateTab={onNavigateTab}
        onOpenService={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: "Ouvrir l'espace emploi" }));
    expect(onNavigateTab).toHaveBeenCalledWith('offers');
  });
});
