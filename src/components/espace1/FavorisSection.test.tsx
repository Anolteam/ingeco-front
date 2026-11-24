import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { FavoriRead } from '../../types/favori';
import { FavorisSection } from './FavorisSection';

const sampleFavoris: FavoriRead[] = [
  {
    id_favori: 1,
    id_utilisateur: 1,
    type_entite: 'emploi',
    id_entite: 10,
    date_ajout: '2026-11-20T10:00:00Z',
  },
  {
    id_favori: 2,
    id_utilisateur: 1,
    type_entite: 'formation',
    id_entite: 5,
    date_ajout: '2026-11-22T14:30:00Z',
  },
  {
    id_favori: 3,
    id_utilisateur: 1,
    type_entite: 'guide_pratique',
    id_entite: 8,
    date_ajout: '2026-11-24T09:00:00Z',
  },
];

describe('FavorisSection', () => {
  it('renders favorites with fr-FR formatted dates, resolved titles, and removes a favorite', async () => {
    const onRemoveFavori = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();

    render(
      <FavorisSection
        favoris={sampleFavoris}
        offerTitleById={{ 10: 'Préparateur de commandes' }}
        onRemoveFavori={onRemoveFavori}
      />,
    );

    expect(screen.getByText('Préparateur de commandes')).toBeInTheDocument();
    expect(screen.getByText('Formation #5')).toBeInTheDocument();
    expect(screen.getByText('Guide pratique #8')).toBeInTheDocument();
    expect(screen.getByText(/20\/11\/2026/)).toBeInTheDocument();

    const removeBtn = screen.getByRole('button', {
      name: 'Retirer Préparateur de commandes des favoris',
    });
    expect(removeBtn).toHaveAttribute('type', 'button');
    await user.click(removeBtn);

    await waitFor(() => expect(onRemoveFavori).toHaveBeenCalledWith(1));
  });

  it('filters by TypeEntiteFavori pills locally and notifies onFilterChange', async () => {
    const onFilterChange = vi.fn();
    const user = userEvent.setup();

    render(
      <FavorisSection
        favoris={sampleFavoris}
        onFilterChange={onFilterChange}
        onRemoveFavori={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Formations' }));
    expect(onFilterChange).toHaveBeenCalledWith('formation');
    expect(screen.getByText('Formation #5')).toBeInTheDocument();
    expect(screen.queryByText('Guide pratique #8')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Tous' }));
    expect(onFilterChange).toHaveBeenCalledWith('');
    expect(screen.getByText('Guide pratique #8')).toBeInTheDocument();
  });

  it('supports adding a favorite when onAddFavori is provided and validates resource ID', async () => {
    const onAddFavori = vi.fn().mockResolvedValue(sampleFavoris[1]);
    const user = userEvent.setup();

    render(
      <FavorisSection
        favoris={[]}
        onAddFavori={onAddFavori}
        onRemoveFavori={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Ajouter aux favoris' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Veuillez saisir un identifiant de ressource positif.',
    );
    expect(onAddFavori).not.toHaveBeenCalled();

    await user.selectOptions(screen.getByLabelText('Catégorie'), 'atelier');
    await user.type(screen.getByLabelText('Numéro de ressource'), '15');
    await user.click(screen.getByRole('button', { name: 'Ajouter aux favoris' }));

    await waitFor(() =>
      expect(onAddFavori).toHaveBeenCalledWith({ type_entite: 'atelier', id_entite: 15 }),
    );
    expect(screen.getByLabelText('Numéro de ressource')).toHaveValue(null);
  });

  it('displays loading, empty, and error states', () => {
    const { rerender } = render(
      <FavorisSection favoris={[]} loading onRemoveFavori={vi.fn()} />,
    );
    expect(screen.getByText('Chargement de vos favoris...')).toBeInTheDocument();

    rerender(
      <FavorisSection favoris={[]} error="Erreur réseau favoris" onRemoveFavori={vi.fn()} />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Erreur réseau favoris');
    expect(screen.getByText('Aucun favori enregistré dans cette catégorie.')).toBeInTheDocument();
  });
});
