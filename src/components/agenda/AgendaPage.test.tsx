import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AgendaPage } from './AgendaPage';
import { useActualites } from '../../hooks/useActualites';
import { useAgenda } from '../../hooks/useAgenda';
import { makeActualite, makeEvenement } from '../../test/agendaFixtures';
import type { UserRead } from '../../types/auth';

vi.mock('../../hooks/useAgenda', () => ({ useAgenda: vi.fn() }));
vi.mock('../../hooks/useActualites', () => ({ useActualites: vi.fn() }));

const mockedAgenda = vi.mocked(useAgenda);
const mockedActualites = vi.mocked(useActualites);

const TODAY = new Date(2026, 11, 1, 9);

const partner: UserRead = {
  id_utilisateur: 1,
  nom: 'Diallo',
  prenom: 'Amina',
  email: 'amina@example.com',
  type_profil: 'partenaire',
  date_creation: '2026-11-16',
};

const evenements = [
  makeEvenement(),
  makeEvenement({
    id_evenement: 2,
    titre: 'Soirée ciné-débat',
    type_evenement: 'culture',
    format_evenement: 'autre',
    date_debut: '2026-12-05T19:00:00',
    date_fin: null,
    lieu: 'Cinéma L’Écran',
    intervenants: ['PIJ'],
    created_by: 99,
  }),
  makeEvenement({
    id_evenement: 3,
    titre: 'Forum alternance',
    type_evenement: 'emploi',
    format_evenement: 'forum',
    date_debut: '2026-12-10T09:00:00',
    date_fin: null,
  }),
];

function setup(agendaOverrides: Partial<ReturnType<typeof useAgenda>> = {}) {
  const agenda: ReturnType<typeof useAgenda> = {
    evenements,
    inscriptions: [],
    registeredIds: new Set<number>(),
    loading: false,
    error: null,
    successMessage: null,
    pendingId: null,
    refresh: vi.fn(),
    register: vi.fn().mockResolvedValue(undefined),
    cancelRegistration: vi.fn().mockResolvedValue(undefined),
    addEvenement: vi.fn().mockResolvedValue(undefined),
    removeEvenement: vi.fn().mockResolvedValue(undefined),
    clearFeedback: vi.fn(),
    ...agendaOverrides,
  };
  const news: ReturnType<typeof useActualites> = {
    actualites: [makeActualite()],
    loading: false,
    error: null,
    refresh: vi.fn(),
    addActualite: vi.fn().mockResolvedValue(undefined),
    removeActualite: vi.fn().mockResolvedValue(undefined),
  };
  mockedAgenda.mockReturnValue(agenda);
  mockedActualites.mockReturnValue(news);
  return { agenda, news };
}

const cardTitles = () =>
  screen.queryAllByRole('article').map((card) => within(card).getByRole('heading').textContent);

describe('AgendaPage', () => {
  beforeEach(() => {
    mockedAgenda.mockReset();
    mockedActualites.mockReset();
  });

  it('shows the month calendar and the events of the month', () => {
    setup();
    render(<AgendaPage user={null} token={null} onLoginRequest={vi.fn()} initialDate={TODAY} />);

    expect(screen.getByRole('heading', { name: 'Agenda et actualités' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'décembre 2026' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'mercredi 2 décembre, 1 événement' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'mardi 1 décembre, aucun événement' })).toHaveAttribute(
      'aria-current',
      'date',
    );
    expect(cardTitles()).toEqual(['Atelier CV minute', 'Soirée ciné-débat', 'Forum alternance']);
  });

  it('filters by theme and by keyword, and selects a day', async () => {
    setup();
    const user = userEvent.setup();
    render(<AgendaPage user={null} token={null} onLoginRequest={vi.fn()} initialDate={TODAY} />);

    await user.click(screen.getByRole('button', { name: 'Culture' }));
    expect(cardTitles()).toEqual(['Soirée ciné-débat']);
    await user.click(screen.getByRole('button', { name: 'Tous les thèmes' }));

    await user.type(screen.getByLabelText('Rechercher un événement'), 'forum');
    expect(cardTitles()).toEqual(['Forum alternance']);
    await user.clear(screen.getByLabelText('Rechercher un événement'));

    await user.click(screen.getByRole('button', { name: 'samedi 5 décembre, 1 événement' }));
    expect(screen.getByRole('heading', { name: /Événements du samedi 5 décembre/ })).toBeInTheDocument();
    expect(cardTitles()).toEqual(['Soirée ciné-débat']);

    await user.click(screen.getByRole('button', { name: 'lundi 7 décembre, aucun événement' }));
    expect(screen.getByText(/Aucun événement à cette date/)).toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: 'Voir le prochain événement (jeudi 10 décembre)' }),
    );
    expect(cardTitles()).toEqual(['Forum alternance']);
    await user.click(screen.getByRole('button', { name: 'vendredi 11 décembre, aucun événement' }));
    expect(screen.queryByRole('button', { name: /Voir le prochain événement/ })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Voir toute la période' }));
    expect(cardTitles()).toHaveLength(3);
  });

  it('navigates between months and weeks', async () => {
    setup();
    const user = userEvent.setup();
    render(<AgendaPage user={null} token={null} onLoginRequest={vi.fn()} initialDate={TODAY} />);

    await user.click(screen.getByRole('button', { name: 'Mois suivant' }));
    expect(screen.getByRole('heading', { name: 'janvier 2027' })).toBeInTheDocument();
    expect(cardTitles()).toEqual([]);
    await user.click(screen.getByRole('button', { name: 'Mois précédent' }));
    await user.click(screen.getByRole('button', { name: 'Mois précédent' }));
    expect(screen.getByRole('heading', { name: 'novembre 2026' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'mercredi 2 décembre, 1 événement' }));
    expect(screen.getByRole('heading', { name: 'décembre 2026' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Vue semaine' }));
    expect(
      screen.getByRole('heading', { name: 'Semaine du 30 novembre au 6 décembre' }),
    ).toBeInTheDocument();
    expect(cardTitles()).toEqual(['Atelier CV minute', 'Soirée ciné-débat']);
    await user.click(screen.getByRole('button', { name: 'Semaine suivante' }));
    expect(cardTitles()).toEqual(['Forum alternance']);
    await user.click(screen.getByRole('button', { name: 'Semaine précédente' }));
    await user.click(screen.getByRole('button', { name: 'mercredi 2 décembre, 1 événement' }));
    expect(cardTitles()).toEqual(['Atelier CV minute']);
    await user.click(screen.getByRole('button', { name: 'mercredi 2 décembre, 1 événement' }));
    expect(cardTitles()).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: "Aujourd'hui" }));
    expect(screen.getByRole('heading', { name: /Événements du mardi 1 décembre/ })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Vue mois' }));
    expect(screen.getByRole('heading', { name: 'décembre 2026' })).toBeInTheDocument();
  });

  it('registers, cancels and asks anonymous users to log in', async () => {
    const onLoginRequest = vi.fn();
    const { agenda } = setup({ registeredIds: new Set([2]), successMessage: 'Votre inscription est confirmée.' });
    const user = userEvent.setup();
    const { rerender } = render(
      <AgendaPage user={partner} token="jwt" onLoginRequest={onLoginRequest} initialDate={TODAY} />,
    );

    expect(screen.getByText('Votre inscription est confirmée.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Fermer' }));
    expect(agenda.clearFeedback).toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: "Je m'inscris à Atelier CV minute" }));
    expect(agenda.register).toHaveBeenCalledWith(1);
    await user.click(
      screen.getByRole('button', { name: 'Annuler mon inscription à Soirée ciné-débat' }),
    );
    expect(agenda.cancelRegistration).toHaveBeenCalledWith(2);

    await user.click(screen.getByRole('button', { name: 'Supprimer Atelier CV minute' }));
    expect(agenda.removeEvenement).toHaveBeenCalledWith(1);
    expect(screen.queryByRole('button', { name: 'Supprimer Soirée ciné-débat' })).toBeNull();

    setup({ error: 'Cet événement est complet.' });
    rerender(<AgendaPage user={null} token={null} onLoginRequest={onLoginRequest} initialDate={TODAY} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Cet événement est complet.');
    await user.click(screen.getAllByRole('button', { name: "Se connecter pour s'inscrire" })[0]);
    expect(onLoginRequest).toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Publier un événement' })).toBeNull();
  });

  it('lets partners publish an event', async () => {
    const { agenda } = setup();
    const user = userEvent.setup();
    render(<AgendaPage user={partner} token="jwt" onLoginRequest={vi.fn()} initialDate={TODAY} />);

    await user.click(screen.getByRole('button', { name: 'Publier un événement' }));
    await user.click(screen.getByRole('button', { name: 'Annuler' }));
    await user.click(screen.getByRole('button', { name: 'Publier un événement' }));

    await user.type(screen.getByLabelText("Titre de l'événement"), 'Masterclass IA');
    await user.selectOptions(screen.getByLabelText('Thème'), 'numerique');
    await user.selectOptions(screen.getByLabelText('Format'), 'masterclass');
    await user.type(screen.getByLabelText('Date'), '2026-12-18');
    await user.clear(screen.getByLabelText('Début'));
    await user.type(screen.getByLabelText('Début'), '18:00');
    await user.type(screen.getByLabelText('Fin'), '17:00');
    await user.type(screen.getByLabelText('Lieu (adresse)'), 'Tiers-lieu, Montreuil');
    await user.type(screen.getByLabelText('Comment venir (transports, accessibilité)'), 'Métro 9');
    await user.type(screen.getByLabelText('Intervenants (séparés par des virgules)'), 'Adie, , BGE');
    await user.clear(screen.getByLabelText('Places'));
    await user.type(screen.getByLabelText('Places'), '30');
    await user.selectOptions(screen.getByLabelText('Public'), 'porteurs_projets');
    await user.type(screen.getByLabelText('Description courte'), 'Lancer son activité.');

    await user.click(screen.getByRole('button', { name: "Publier l'événement" }));
    expect(screen.getByRole('alert')).toHaveTextContent("L'heure de fin doit être après");
    expect(agenda.addEvenement).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText('Fin'));
    await user.type(screen.getByLabelText('Fin'), '20:00');
    await user.click(screen.getByRole('button', { name: "Publier l'événement" }));
    expect(agenda.addEvenement).toHaveBeenCalledWith({
      titre: 'Masterclass IA',
      type_evenement: 'numerique',
      format_evenement: 'masterclass',
      date_debut: '2026-12-18T18:00:00',
      date_fin: '2026-12-18T20:00:00',
      lieu: 'Tiers-lieu, Montreuil',
      informations_acces: 'Métro 9',
      intervenants: ['Adie', 'BGE'],
      nb_places_max: 30,
      public_cible: 'porteurs_projets',
      description: 'Lancer son activité.',
    });
    expect(screen.queryByRole('form', { name: 'Publier un événement' })).toBeNull();
  }, 15_000);

  it('keeps the form open when publication fails and shows loading states', async () => {
    const { agenda } = setup({ addEvenement: vi.fn().mockRejectedValue(new Error('403')) });
    const user = userEvent.setup();
    const { rerender } = render(
      <AgendaPage user={partner} token="jwt" onLoginRequest={vi.fn()} initialDate={TODAY} />,
    );
    await user.click(screen.getByRole('button', { name: 'Publier un événement' }));
    await user.type(screen.getByLabelText("Titre de l'événement"), 'Atelier');
    await user.type(screen.getByLabelText('Date'), '2026-12-18');
    await user.type(screen.getByLabelText('Lieu (adresse)'), 'Bondy');
    await user.click(screen.getByRole('button', { name: "Publier l'événement" }));
    expect(agenda.addEvenement).toHaveBeenCalledWith(
      expect.objectContaining({ date_fin: null, informations_acces: null, description: null }),
    );
    expect(screen.getByRole('form', { name: 'Publier un événement' })).toBeInTheDocument();

    setup({ loading: true });
    rerender(<AgendaPage user={null} token={null} onLoginRequest={vi.fn()} initialDate={TODAY} />);
    expect(screen.getByText("Chargement de l'agenda…")).toBeInTheDocument();
  });

  it('switches to the news tab', async () => {
    const { news } = setup();
    mockedActualites.mockReturnValue({ ...news, error: 'Actualités indisponibles' });
    const user = userEvent.setup();
    render(<AgendaPage user={null} token={null} onLoginRequest={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Actualités' }));
    expect(screen.getByRole('heading', { name: 'Actualités du territoire' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Actualités indisponibles');
    expect(screen.getByText('La logistique recrute à Saint-Denis')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Agenda' }));
    expect(screen.getByLabelText('Rechercher un événement')).toBeInTheDocument();
  });
});
