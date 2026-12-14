import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { mockPoints } from '../test/mobiliteFixtures';
import { ServicesPage } from './ServicesPage';

vi.mock('../hooks/useProjects', () => ({
  useProjects: () => ({
    projects: [
      {
        id: '1',
        title: 'Atelier vélo Bobigny',
        description: 'Réparation solidaire',
        status: 'active',
        created_at: '2026-12-01',
        updated_at: '2026-12-01',
      },
    ],
    loading: false,
    error: null,
  }),
}));

describe('ServicesPage', () => {
  it('renders the 8 Figma spaces hub and routes to tabs or sub-views', async () => {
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

    await user.click(screen.getByRole('button', { name: /Service de proximité - Depann'Age/i }));
    expect(onSelectService).toHaveBeenCalledWith('depannage');
  });

  it('submits Direct DepannAge intervention and Formation pre-registration requests', async () => {
    const user = userEvent.setup();
    const onSubmitDemarche = vi.fn().mockResolvedValue(undefined);

    const { rerender } = render(
      <ServicesPage
        activeService="depannage"
        onSelectService={vi.fn()}
        onNavigateTab={vi.fn()}
        onOpenProfileOrAuth={vi.fn()}
        onSubmitDemarche={onSubmitDemarche}
      />,
    );

    await user.type(screen.getByLabelText(/Adresse d'intervention/i), '14 Rue Carnot, Aulnay');
    await user.type(screen.getByLabelText(/Disponibilités souhaitées/i), 'Mardi matin');
    await user.click(screen.getByRole('button', { name: /Valider ma demande/i }));

    expect(onSubmitDemarche).toHaveBeenCalledWith(
      'demande_depannage',
      'Courses de première nécessité — 14 Rue Carnot, Aulnay',
    );
    expect(screen.getByText(/En attente d'attribution d'intervenant/i)).toBeInTheDocument();

    rerender(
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

  it('submits Jeunesse, Numerique, and Entrepreneuriat forms', async () => {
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

    rerender(
      <ServicesPage
        activeService="entrepreneuriat"
        onSelectService={vi.fn()}
        onNavigateTab={vi.fn()}
        onOpenProfileOrAuth={vi.fn()}
        onSubmitDemarche={onSubmitDemarche}
      />,
    );

    expect(screen.getByText('Atelier vélo Bobigny')).toBeInTheDocument();
    await user.type(screen.getByLabelText(/Activité envisagée/i), 'Livraison vélo Montreuil');
    await user.type(screen.getByLabelText(/Votre besoin prioritaire/i), 'Financement');
    await user.click(screen.getByRole('button', { name: /Envoyer ma demande d'orientation/i }));
    expect(onSubmitDemarche).toHaveBeenCalledWith(
      'orientation_projet',
      expect.stringContaining('Livraison vélo Montreuil'),
    );
  });

  it('shows nearby points within 15 km crow-flies in DepannageView and pre-fills address', () => {
    const farPoint = {
      ...mockPoints[0],
      id_point: 55,
      nom: 'Point éloigné Noisy-le-Grand',
      commune: 'Noisy-le-Grand',
      latitude: 48.8398,
      longitude: 2.5504,
    };

    render(
      <ServicesPage
        activeService="depannage"
        onSelectService={vi.fn()}
        onNavigateTab={vi.fn()}
        onOpenProfileOrAuth={vi.fn()}
        onSubmitDemarche={vi.fn().mockResolvedValue(undefined)}
        userLocation={{
          latitude: 48.9362,
          longitude: 2.3574,
          address: '12 Rue de la République, Saint-Denis',
          updatedAt: 123456,
        }}
        points={[...mockPoints, farPoint]}
      />,
    );

    expect(
      screen.getByText(/Points de proximité dans un rayon de 15 km à vol d'oiseau/i),
    ).toBeInTheDocument();
    expect(screen.getByText('2 points')).toBeInTheDocument();
    expect(screen.getByText('Gare RER D Saint-Denis')).toBeInTheDocument();
    expect(screen.queryByText('Point éloigné Noisy-le-Grand')).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Adresse d'intervention/i)).toHaveValue(
      '12 Rue de la République, Saint-Denis',
    );
  });
});
