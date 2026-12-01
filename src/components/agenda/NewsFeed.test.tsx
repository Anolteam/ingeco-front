import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { NewsFeed } from './NewsFeed';
import { makeActualite } from '../../test/agendaFixtures';
import type { UserRead } from '../../types/auth';

const longText = 'Les conseillers de la Mission Locale viennent dans les quartiers. '.repeat(5);

const actualites = [
  makeActualite(),
  makeActualite({
    id_actualite: 2,
    titre: 'Navigo Solidarité',
    contenu: longText,
    categorie: 'nouveaute_partenaire',
    source: null,
    image_url: 'https://example.org/navigo.jpg',
    created_by: 7,
  }),
];

const makeUser = (type_profil: UserRead['type_profil'], id = 1): UserRead => ({
  id_utilisateur: id,
  nom: 'Test',
  prenom: 'User',
  email: 'user@example.com',
  type_profil,
  date_creation: '2026-11-16',
});

describe('NewsFeed', () => {
  it('filters by category and expands long articles', async () => {
    const user = userEvent.setup();
    render(
      <NewsFeed
        actualites={actualites}
        loading={false}
        currentUser={null}
        onCreate={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.getAllByRole('article')).toHaveLength(2);
    expect(screen.queryByRole('button', { name: 'Publier une actualité' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Supprimer/ })).toBeNull();

    const toggle = screen.getByRole('button', { name: 'Lire la suite' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await user.click(toggle);
    expect(screen.getByRole('button', { name: 'Réduire' })).toHaveAttribute('aria-expanded', 'true');
    await user.click(screen.getByRole('button', { name: 'Réduire' }));

    await user.click(screen.getByRole('button', { name: 'On recrute' }));
    expect(screen.getAllByRole('article')).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Article' }));
    expect(screen.getByText('Aucune actualité pour le moment.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Toutes' }));
    expect(screen.getAllByRole('article')).toHaveLength(2);
  });

  it('shows a loading state', () => {
    render(
      <NewsFeed actualites={[]} loading currentUser={null} onCreate={vi.fn()} onDelete={vi.fn()} />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Chargement des actualités');
  });

  it('lets partners publish and delete their own news, admins delete any', async () => {
    const onCreate = vi.fn().mockResolvedValue(undefined);
    const onDelete = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    const { rerender } = render(
      <NewsFeed
        actualites={actualites}
        loading={false}
        currentUser={makeUser('partenaire', 1)}
        onCreate={onCreate}
        onDelete={onDelete}
      />,
    );

    expect(screen.getAllByRole('button', { name: /Supprimer l'actualité/ })).toHaveLength(1);
    await user.click(
      screen.getByRole('button', { name: "Supprimer l'actualité La logistique recrute à Saint-Denis" }),
    );
    expect(onDelete).toHaveBeenCalledWith(1);

    await user.click(screen.getByRole('button', { name: 'Publier une actualité' }));
    await user.click(screen.getByRole('button', { name: 'Annuler' }));
    await user.click(screen.getByRole('button', { name: 'Publier une actualité' }));
    await user.type(screen.getByLabelText("Titre de l'actualité"), 'Forum emploi');
    await user.selectOptions(screen.getByLabelText('Catégorie'), 'alerte_recrutement');
    await user.type(screen.getByLabelText('Source (partenaire)'), 'Mairie');
    await user.type(screen.getByLabelText('Texte (phrases courtes)'), 'Venez nombreux.');
    await user.click(screen.getByRole('button', { name: "Publier l'actualité" }));
    expect(onCreate).toHaveBeenCalledWith({
      titre: 'Forum emploi',
      contenu: 'Venez nombreux.',
      categorie: 'alerte_recrutement',
      source: 'Mairie',
    });
    expect(screen.queryByRole('form', { name: 'Publier une actualité' })).toBeNull();

    onCreate.mockRejectedValueOnce(new Error('403'));
    await user.click(screen.getByRole('button', { name: 'Publier une actualité' }));
    await user.type(screen.getByLabelText("Titre de l'actualité"), 'Titre');
    await user.type(screen.getByLabelText('Texte (phrases courtes)'), 'Texte');
    await user.click(screen.getByRole('button', { name: "Publier l'actualité" }));
    expect(onCreate).toHaveBeenLastCalledWith(expect.objectContaining({ source: null }));
    expect(screen.getByRole('form', { name: 'Publier une actualité' })).toBeInTheDocument();

    rerender(
      <NewsFeed
        actualites={actualites}
        loading={false}
        currentUser={makeUser('admin', 50)}
        onCreate={onCreate}
        onDelete={onDelete}
      />,
    );
    expect(screen.getAllByRole('button', { name: /Supprimer l'actualité/ })).toHaveLength(2);
  });
});
