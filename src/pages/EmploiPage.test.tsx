import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { mockPartenaireUser, mockUsagerUser } from '../test/mobiliteFixtures';
import type { Offer } from '../types/offer';
import { EmploiPage } from './EmploiPage';

function makeOffer(index: number, createdBy = 3): Offer {
  return {
    id_offre: index,
    created_by: createdBy,
    intitule_poste: `Poste territorial ${index}`,
    description: 'Accompagnement et insertion locale.',
    type_contrat: index % 2 === 0 ? 'Alternance' : 'CDI',
    nom_entreprise: `Structure ${index}`,
    localisation: 'Bobigny (93)',
    salaire: '1 950 € brut',
    date_publication: '2026-12-01',
    statut: 'active',
    tags: ['Insertion'],
    updated_at: '2026-12-01T10:00:00',
  };
}

describe('EmploiPage', () => {
  it('filters offers, paginates over 10 items, and handles API errors', async () => {
    const user = userEvent.setup();
    const offers = Array.from({ length: 12 }, (_, idx) => makeOffer(idx + 1));

    render(
      <EmploiPage
        offers={offers}
        loading={false}
        error="Service indisponible"
        currentUser={mockUsagerUser}
        isFavorite={() => false}
        onToggleFavorite={vi.fn().mockResolvedValue(true)}
        onApplyOffer={vi.fn().mockResolvedValue(undefined)}
        onCreateOffer={vi.fn().mockResolvedValue(undefined)}
        onUpdateOffer={vi.fn().mockResolvedValue(undefined)}
        onDeleteOffer={vi.fn().mockResolvedValue(undefined)}
      />,
    );

    expect(screen.getByText('Erreur API :')).toBeInTheDocument();
    expect(screen.getByText('Service indisponible')).toBeInTheDocument();
    expect(screen.getByText('12 offres disponibles — Page 1 sur 2')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Page suivante' }));
    expect(screen.getByText('12 offres disponibles — Page 2 sur 2')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Alternance' }));
    expect(screen.getByText('6 offres disponibles')).toBeInTheDocument();
  });

  it('allows partenaire users to publish, edit, and delete offers', async () => {
    const user = userEvent.setup();
    const onCreateOffer = vi.fn().mockResolvedValue(undefined);
    const onUpdateOffer = vi.fn().mockResolvedValue(undefined);
    const onDeleteOffer = vi.fn().mockResolvedValue(undefined);

    render(
      <EmploiPage
        offers={[makeOffer(1, mockPartenaireUser.id_utilisateur)]}
        loading={false}
        error={null}
        currentUser={mockPartenaireUser}
        isFavorite={() => false}
        onToggleFavorite={vi.fn().mockResolvedValue(true)}
        onApplyOffer={vi.fn().mockResolvedValue(undefined)}
        onCreateOffer={onCreateOffer}
        onUpdateOffer={onUpdateOffer}
        onDeleteOffer={onDeleteOffer}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Publier une offre' }));
    await user.type(screen.getByLabelText(/Intitulé du poste/i), 'Médiateur numérique');
    await user.type(screen.getByLabelText(/Entreprise \/ Structure/i), 'Atelier 93');
    await user.type(screen.getByLabelText(/Localisation/i), 'Saint-Denis');
    await user.type(screen.getByLabelText(/Description/i), 'Accueil du public.');
    await user.click(screen.getByRole('button', { name: "Publier l'offre" }));
    expect(onCreateOffer).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Modifier Poste territorial 1' }));
    await user.click(screen.getByRole('button', { name: 'Enregistrer les modifications' }));
    expect(onUpdateOffer).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Supprimer Poste territorial 1' }));
    expect(onDeleteOffer).toHaveBeenCalledWith(1);
  });

  it('highlights and filters offers within 15 km crow-flies when userLocation is provided', async () => {
    const user = userEvent.setup();
    const farOffer: Offer = { ...makeOffer(1), intitule_poste: 'Poste Noisy-le-Grand', localisation: 'Noisy-le-Grand (93)' };
    const nearOffer: Offer = { ...makeOffer(2), intitule_poste: 'Poste Saint-Denis', localisation: 'Saint-Denis (93)' };

    render(
      <EmploiPage
        offers={[farOffer, nearOffer]}
        loading={false}
        error={null}
        currentUser={mockUsagerUser}
        userLocation={{
          latitude: 48.9362,
          longitude: 2.3574,
          address: '12 Rue de la République, 93200 Saint-Denis',
          updatedAt: 123456,
        }}
        isFavorite={() => false}
        onToggleFavorite={vi.fn().mockResolvedValue(true)}
        onApplyOffer={vi.fn().mockResolvedValue(undefined)}
        onCreateOffer={vi.fn().mockResolvedValue(undefined)}
        onUpdateOffer={vi.fn().mockResolvedValue(undefined)}
        onDeleteOffer={vi.fn().mockResolvedValue(undefined)}
      />,
    );

    expect(screen.getByText(/1 offre à moins de 15 km à vol d'oiseau/i)).toBeInTheDocument();
    const articles = screen.getAllByRole('article');
    expect(articles[0]).toHaveTextContent('Poste Saint-Denis');
    expect(articles[1]).toHaveTextContent('Poste Noisy-le-Grand');

    await user.click(screen.getByRole('button', { name: /À proximité \(≤ 15 km\)/i }));
    expect(screen.getAllByRole('article')).toHaveLength(1);
    expect(screen.getByText('Poste Saint-Denis')).toBeInTheDocument();
  });
});
