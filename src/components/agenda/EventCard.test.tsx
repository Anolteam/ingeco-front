import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EventCard, type EventCardProps } from './EventCard';
import { makeEvenement } from '../../test/agendaFixtures';

const NOW = new Date(2026, 11, 1, 9);

function renderCard(overrides: Partial<EventCardProps> = {}) {
  const props: EventCardProps = {
    evenement: makeEvenement(),
    isAuthenticated: true,
    isRegistered: false,
    now: NOW,
    onRegister: vi.fn(),
    onCancel: vi.fn(),
    onLoginRequest: vi.fn(),
    ...overrides,
  };
  render(<EventCard {...props} />);
  return props;
}

describe('EventCard', () => {
  it('shows access information, speakers and seats, and registers in one click', async () => {
    const props = renderCard();
    expect(screen.getByRole('article', { name: 'Atelier CV minute' })).toBeInTheDocument();
    expect(screen.getByText('Emploi')).toBeInTheDocument();
    expect(screen.getByText('Atelier')).toBeInTheDocument();
    expect(screen.getByText('Métro 13')).toBeInTheDocument();
    expect(screen.getByText('Équipe emploi INGECO')).toBeInTheDocument();
    expect(screen.getByText('12 places disponibles')).toBeInTheDocument();
    expect(screen.getByText(/mercredi 2 décembre, de 14:00 à 17:00/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: "Je m'inscris à Atelier CV minute" }));
    expect(props.onRegister).toHaveBeenCalledWith(1);
  });

  it('asks anonymous visitors to log in', async () => {
    const props = renderCard({ isAuthenticated: false });
    await userEvent.click(screen.getByRole('button', { name: "Se connecter pour s'inscrire" }));
    expect(props.onLoginRequest).toHaveBeenCalled();
  });

  it('lets registered users cancel', async () => {
    const props = renderCard({ isRegistered: true });
    expect(screen.getByText(/Vous êtes inscrit\(e\)/)).toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: 'Annuler mon inscription à Atelier CV minute' }),
    );
    expect(props.onCancel).toHaveBeenCalledWith(1);
  });

  it('handles full, started, finished and pending states', () => {
    const { unmount } = render(
      <EventCard
        evenement={makeEvenement({
          complet: true,
          places_restantes: 0,
          informations_acces: null,
          intervenants: [],
          description: null,
        })}
        isAuthenticated
        isRegistered={false}
        now={NOW}
        onRegister={vi.fn()}
        onCancel={vi.fn()}
        onLoginRequest={vi.fn()}
      />,
    );
    expect(screen.getByText('Complet : plus de place.')).toBeInTheDocument();
    unmount();

    const during = new Date(2026, 11, 2, 15);
    const second = render(
      <EventCard
        evenement={makeEvenement({ places_restantes: 1 })}
        isAuthenticated
        isRegistered={false}
        now={during}
        onRegister={vi.fn()}
        onCancel={vi.fn()}
        onLoginRequest={vi.fn()}
      />,
    );
    expect(screen.getByText("L'événement a commencé.")).toBeInTheDocument();
    expect(screen.getByText('1 place disponible')).toBeInTheDocument();
    second.unmount();

    const registeredDuring = render(
      <EventCard
        evenement={makeEvenement()}
        isAuthenticated
        isRegistered
        now={during}
        onRegister={vi.fn()}
        onCancel={vi.fn()}
        onLoginRequest={vi.fn()}
      />,
    );
    expect(screen.queryByRole('button', { name: /Annuler mon inscription/ })).toBeNull();
    registeredDuring.unmount();

    const finished = render(
      <EventCard
        evenement={makeEvenement()}
        isAuthenticated
        isRegistered={false}
        now={new Date(2026, 11, 3)}
        onRegister={vi.fn()}
        onCancel={vi.fn()}
        onLoginRequest={vi.fn()}
      />,
    );
    expect(screen.getByText('Événement terminé.')).toBeInTheDocument();
    finished.unmount();

    renderCard({ pending: true });
    expect(screen.getByRole('button', { name: "Je m'inscris à Atelier CV minute" })).toBeDisabled();
    expect(screen.getByText('Inscription…')).toBeInTheDocument();
  });

  it('offers deletion to authorised publishers', async () => {
    const onDelete = vi.fn();
    renderCard({ canDelete: true, onDelete });
    await userEvent.click(screen.getByRole('button', { name: 'Supprimer Atelier CV minute' }));
    expect(onDelete).toHaveBeenCalledWith(1);
  });
});
