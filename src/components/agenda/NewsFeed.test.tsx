import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { makeActualite } from '../../test/agendaFixtures';
import { mockAdminUser, mockUsagerUser } from '../../test/mobiliteFixtures';
import { NewsFeed } from './NewsFeed';

describe('NewsFeed', () => {
  it('filters news by category and handles loading/empty states', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <NewsFeed
        actualites={[
          makeActualite({ id_actualite: 1, titre: 'Salon emploi 93', categorie: 'alerte_recrutement' }),
          makeActualite({ id_actualite: 2, titre: 'Fête territoriale', categorie: 'article' }),
        ]}
        loading={false}
        canPublish={false}
        user={mockUsagerUser}
        onAddActualite={vi.fn()}
        onDeleteActualite={vi.fn()}
      />,
    );

    expect(screen.getByText('Salon emploi 93')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'On recrute' }));
    expect(screen.queryByText('Fête territoriale')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Partenaires' }));
    expect(screen.getByText('Aucune actualité dans cette catégorie')).toBeInTheDocument();

    rerender(
      <NewsFeed
        actualites={[]}
        loading
        canPublish={false}
        user={null}
        onAddActualite={vi.fn()}
        onDeleteActualite={vi.fn()}
      />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Chargement des actualités');
  });

  it('allows authorized users to publish and delete actualites', async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn().mockResolvedValue(undefined);
    const onDelete = vi.fn().mockResolvedValue(undefined);

    render(
      <NewsFeed
        actualites={[makeActualite({ id_actualite: 7, titre: 'Alerte transport', categorie: 'article' })]}
        loading={false}
        canPublish
        user={mockAdminUser}
        onAddActualite={onAdd}
        onDeleteActualite={onDelete}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Publier une actualité' }));
    await user.type(screen.getByLabelText(/Titre de l'actualité/i), 'Nouveau forum');
    await user.selectOptions(screen.getByLabelText('Catégorie'), 'alerte_recrutement');
    await user.type(screen.getByLabelText('Partenaire ou source'), 'Mission Locale');
    await user.type(screen.getByLabelText('Contenu'), 'Rendez-vous jeudi matin.');
    await user.click(screen.getByRole('button', { name: "Publier l'actualité" }));

    expect(onAdd).toHaveBeenCalledWith({
      titre: 'Nouveau forum',
      categorie: 'alerte_recrutement',
      source: 'Mission Locale',
      contenu: 'Rendez-vous jeudi matin.',
    });

    await user.click(screen.getByRole('button', { name: 'Supprimer' }));
    expect(onDelete).toHaveBeenCalledWith(7);
  });
});
