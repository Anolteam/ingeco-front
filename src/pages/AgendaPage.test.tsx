import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { makeActualite, makeEvenement } from '../test/agendaFixtures';
import { mockPartenaireUser, mockUsagerUser } from '../test/mobiliteFixtures';
import { AgendaPage } from './AgendaPage';

const registerFn = vi.fn().mockResolvedValue(undefined);
const cancelFn = vi.fn().mockResolvedValue(undefined);
const addEventFn = vi.fn().mockResolvedValue(undefined);
const removeEventFn = vi.fn().mockResolvedValue(undefined);
const addNewsFn = vi.fn().mockResolvedValue(undefined);

vi.mock('../hooks/useAgenda', () => ({
  useAgenda: () => ({
    evenements: [
      makeEvenement({
        id_evenement: 1,
        titre: 'Atelier CV Saint-Denis',
        type_evenement: 'emploi',
        date_debut: '2099-12-02T14:00:00',
        date_fin: '2099-12-02T17:00:00',
        created_by: mockPartenaireUser.id_utilisateur,
      }),
      makeEvenement({
        id_evenement: 2,
        titre: 'Exposition locale',
        type_evenement: 'culture',
        date_debut: '2099-12-02T14:00:00',
        date_fin: '2099-12-02T17:00:00',
      }),
    ],
    inscriptions: [],
    registeredIds: new Set<number>(),
    loading: false,
    error: null,
    successMessage: null,
    pendingId: null,
    refresh: vi.fn(),
    register: registerFn,
    cancelRegistration: cancelFn,
    addEvenement: addEventFn,
    removeEvenement: removeEventFn,
    clearFeedback: vi.fn(),
  }),
}));

vi.mock('../hooks/useActualites', () => ({
  useActualites: () => ({
    actualites: [makeActualite()],
    loading: false,
    error: null,
    refresh: vi.fn(),
    addActualite: addNewsFn,
    removeActualite: vi.fn(),
  }),
}));

describe('AgendaPage', () => {
  it('filters calendar events, switches to week view, and registers in one click', async () => {
    const user = userEvent.setup();
    render(
      <AgendaPage
        user={mockUsagerUser}
        token="jwt-token"
        onLoginRequest={vi.fn()}
        initialDate={new Date(2099, 11, 1)}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Agenda et actualités' })).toBeInTheDocument();
    expect(screen.getByRole('article', { name: 'Atelier CV Saint-Denis' })).toBeInTheDocument();

    await user.type(screen.getByLabelText('Rechercher un événement'), 'Exposition');
    expect(screen.getByRole('article', { name: 'Exposition locale' })).toBeInTheDocument();
    await user.clear(screen.getByLabelText('Rechercher un événement'));

    await user.click(screen.getByRole('button', { name: 'Culture' }));
    expect(screen.queryByRole('article', { name: 'Atelier CV Saint-Denis' })).not.toBeInTheDocument();
    expect(screen.getByRole('article', { name: 'Exposition locale' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: "Je m'inscris à Exposition locale" }));
    expect(registerFn).toHaveBeenCalledWith(2);

    await user.click(screen.getByRole('button', { name: 'Mois suivant' }));
    await user.click(screen.getByRole('button', { name: 'Mois précédent' }));
    await user.click(screen.getByRole('button', { name: "Aujourd'hui" }));
    await user.click(screen.getAllByRole('button', { name: /^1 \(/ })[0]);
    await user.click(screen.getByRole('button', { name: 'Afficher toute la période' }));

    await user.click(screen.getByRole('button', { name: 'Vue semaine' }));
    expect(screen.getByRole('heading', { name: /^Semaine du/ })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Actualités$/ }));
    expect(screen.getByRole('heading', { name: 'Actualités du territoire' })).toBeInTheDocument();
  });

  it('allows partenaire users to publish and delete events', async () => {
    const user = userEvent.setup();
    render(
      <AgendaPage
        user={mockPartenaireUser}
        token="jwt-token"
        onLoginRequest={vi.fn()}
        initialDate={new Date(2099, 11, 1)}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Publier un événement' }));
    await user.click(screen.getByRole('button', { name: 'Annuler' }));
    await user.click(screen.getByRole('button', { name: 'Publier un événement' }));

    await user.type(screen.getByLabelText(/Titre de l'événement/i), 'Forum Emploi 93');
    await user.selectOptions(screen.getByLabelText('Thème'), 'formation');
    await user.selectOptions(screen.getByLabelText('Format'), 'forum');
    await user.type(screen.getByLabelText('Date', { exact: true }), '2026-12-10');
    await user.clear(screen.getByLabelText('Début'));
    await user.type(screen.getByLabelText('Début'), '09:30');
    await user.clear(screen.getByLabelText('Fin'));
    await user.type(screen.getByLabelText('Fin'), '11:30');
    await user.type(screen.getByLabelText('Lieu (adresse)'), 'Bobigny');
    await user.clear(screen.getByLabelText('Places'));
    await user.type(screen.getByLabelText('Places'), '20');
    await user.selectOptions(screen.getByLabelText('Public concerné'), 'jeunes');
    await user.type(
      screen.getByLabelText('Intervenant·e·s (séparé·e·s par une virgule)'),
      'Amina, Karim',
    );
    await user.type(screen.getByLabelText('Description'), 'Session collective.');
    await user.click(screen.getByRole('button', { name: "Publier l'événement" }));

    expect(addEventFn).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Supprimer Atelier CV Saint-Denis' }));
    expect(removeEventFn).toHaveBeenCalledWith(1);
  });

  it('highlights and filters events within 15 km crow-flies when userLocation is provided', async () => {
    const user = userEvent.setup();
    render(
      <AgendaPage
        user={mockUsagerUser}
        token="jwt-token"
        onLoginRequest={vi.fn()}
        initialDate={new Date(2099, 11, 1)}
        userLocation={{
          latitude: 48.8398,
          longitude: 2.5504,
          address: 'Noisy-le-Grand',
          updatedAt: 123456,
        }}
      />,
    );

    // Default fixture lieu is Saint-Denis (> 15 km from Noisy-le-Grand)
    expect(screen.getByText(/0 événement à moins de 15 km à vol d'oiseau/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /À proximité \(≤ 15 km\)/i }));
    expect(screen.getByText('Aucun événement sur cette période')).toBeInTheDocument();
  });
});
