import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  mockDispositifs,
  mockPoints,
  mockTrajetTermine,
} from '../../test/mobiliteFixtures';
import type { TrajetReservation } from '../../types/mobilite';
import { DispositifsSolidairesSection } from './DispositifsSolidairesSection';
import { InfosMobilitesSection } from './InfosMobilitesSection';
import { SupervisionAdminSection } from './SupervisionAdminSection';

vi.mock('./MobiliteMap', () => ({
  MobiliteMap: () => <div data-testid="mock-mobilite-map" />,
}));

describe('Mobilite secondary sections', () => {
  it('DispositifsSolidairesSection filters and submits a new dispositif', async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn().mockResolvedValue(mockDispositifs[0]);
    const onOpenDiag = vi.fn();
    const onOpenTransport = vi.fn();

    render(
      <DispositifsSolidairesSection
        dispositifs={mockDispositifs}
        canPublish
        pendingAction={false}
        onCreateDispositif={onCreate}
        onOpenDiagnostic={onOpenDiag}
        onOpenTransport={onOpenTransport}
      />,
    );

    await user.type(screen.getByLabelText('Rechercher une aide mobilité'), 'Navigo');
    expect(screen.getAllByText(/Navigo Solidarité/i).length).toBeGreaterThan(0);

    await user.clear(screen.getByLabelText('Rechercher une aide mobilité'));
    await user.click(screen.getByRole('button', { name: 'Aides transport (Navigo)' }));

    await user.click(screen.getAllByRole('button', { name: 'Tester mon trajet' })[0]);
    expect(onOpenDiag).toHaveBeenCalledTimes(1);
    await user.click(screen.getAllByRole('button', { name: 'Réserver un trajet solidaire' })[0]);
    expect(onOpenTransport).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Publier un dispositif' }));
    await user.type(screen.getByLabelText('Nom du dispositif'), 'Aide vélo');
    await user.selectOptions(screen.getByLabelText("Type d'aide"), 'microcredit_vehicule');
    await user.type(screen.getByLabelText('Organisme'), 'CD93');
    await user.type(screen.getByLabelText('Montant / Avantage'), '200 €');
    await user.type(screen.getByLabelText('Qui peut en bénéficier ?'), 'Tout public 93');
    await user.type(screen.getByLabelText('Explication simple'), 'Subvention achat vélo.');
    await user.click(screen.getByRole('button', { name: 'Publier le dispositif' }));

    expect(onCreate).toHaveBeenCalledTimes(1);
  });

  it('InfosMobilitesSection filters points and adds a new mobility point', async () => {
    const user = userEvent.setup();
    const onCreatePoint = vi.fn().mockResolvedValue(mockPoints[0]);

    render(
      <InfosMobilitesSection
        points={mockPoints}
        loading={false}
        canPublish
        pendingAction={false}
        onCreatePoint={onCreatePoint}
      />,
    );

    await user.type(screen.getByLabelText('Rechercher une solution de mobilité'), 'Saint-Denis');
    await user.click(screen.getByLabelText('Accessible PMR uniquement'));
    await user.click(screen.getByLabelText('Accessible PMR uniquement'));
    await user.click(screen.getByRole('button', { name: 'Transports en commun' }));

    await user.click(screen.getByRole('button', { name: 'Ajouter un point mobilité' }));
    await user.type(screen.getByLabelText('Nom du point'), 'Gare de Bobigny');
    await user.selectOptions(screen.getByLabelText('Catégorie'), 'velo_partage');
    await user.type(screen.getByLabelText('Adresse'), '10 avenue Paul Vaillant');
    await user.type(screen.getByLabelText('Commune'), 'Bobigny');
    await user.clear(screen.getByLabelText('Code postal'));
    await user.type(screen.getByLabelText('Code postal'), '93000');
    await user.type(screen.getByLabelText('Description (optionnelle)'), 'Station vélos libre-service.');
    await user.click(screen.getByRole('button', { name: 'Enregistrer le point mobilité' }));

    expect(onCreatePoint).toHaveBeenCalledTimes(1);
  });

  it('allows usager to propose a POI without description and displays moderation status', async () => {
    const user = userEvent.setup();
    const onProposePoint = vi.fn().mockResolvedValue({
      ...mockPoints[0],
      id_point: 99,
      nom: 'Point vélo mairie',
      description: '',
      statut_validation: 'en_attente',
    });

    render(
      <InfosMobilitesSection
        points={mockPoints}
        loading={false}
        canPublish={false}
        canPropose
        myProposedPoints={[
          {
            ...mockPoints[0],
            id_point: 98,
            nom: 'Arrêt bus solidaire',
            statut_validation: 'en_attente',
          },
        ]}
        pendingAction={false}
        onCreatePoint={vi.fn()}
        onProposePoint={onProposePoint}
      />,
    );

    expect(screen.getByText(/Arrêt bus solidaire/)).toBeInTheDocument();
    expect(screen.getByText('En attente de validation')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: "Proposer un point d'intérêt" }));
    await user.type(screen.getByLabelText('Nom du point'), 'Point vélo mairie');
    await user.type(screen.getByLabelText('Adresse'), '1 Place Salvador Allende');
    await user.type(screen.getByLabelText('Commune'), 'Bobigny');
    await user.click(screen.getByRole('button', { name: 'Envoyer la proposition' }));

    expect(onProposePoint).toHaveBeenCalledWith(
      expect.objectContaining({
        nom: 'Point vélo mairie',
        description: undefined,
        commune: 'Bobigny',
      }),
    );
  });

  it('SupervisionAdminSection filters rides and issues transport vouchers', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn().mockResolvedValue(mockTrajetTermine);
    const onIssueBon = vi.fn().mockResolvedValue({ id_bon: 99 });
    const pendingTrajet: TrajetReservation = {
      ...mockTrajetTermine,
      id_trajet: 22,
      statut_trajet: 'en_attente',
    };

    render(
      <SupervisionAdminSection
        trajets={[pendingTrajet, mockTrajetTermine]}
        pendingAction={false}
        onCancelTrajet={onCancel}
        onIssueBon={onIssueBon}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Attribuer un bon transport' }));
    await user.clear(screen.getByLabelText('ID usager'));
    await user.type(screen.getByLabelText('ID usager'), '4');
    await user.clear(screen.getByLabelText('Montant pris en charge (€)'));
    await user.type(screen.getByLabelText('Montant pris en charge (€)'), '15');
    await user.click(screen.getByRole('button', { name: 'Émettre le bon transport' }));
    expect(onIssueBon).toHaveBeenCalledTimes(1);

    await user.selectOptions(screen.getByLabelText('Filtrer par statut'), 'en_attente');
    await user.type(screen.getByLabelText('Filtrer par date de course'), '2026-12-01');
  });

  it('highlights all points and dispositifs within 15 km crow-flies of userLocation', () => {
    const saintDenisLocation = {
      latitude: 48.9362,
      longitude: 2.3574,
      address: '12 Rue de la République, 93200 Saint-Denis',
      updatedAt: 123456,
    };

    const farPoint = {
      ...mockPoints[0],
      id_point: 88,
      nom: 'Point éloigné Noisy-le-Grand',
      commune: 'Noisy-le-Grand',
      code_postal: '93160',
      latitude: 48.8398,
      longitude: 2.5504,
    };

    const onFilteredPointsChange = vi.fn();

    render(
      <div>
        <InfosMobilitesSection
          points={[farPoint, ...mockPoints]}
          loading={false}
          canPublish={false}
          pendingAction={false}
          showMap={false}
          userLocation={saintDenisLocation}
          onFilteredPointsChange={onFilteredPointsChange}
          onCreatePoint={vi.fn().mockResolvedValue(undefined)}
        />
        <DispositifsSolidairesSection
          dispositifs={[
            {
              ...mockDispositifs[1],
              id_dispositif: 99,
              titre: 'Aide locale Noisy-le-Grand',
              communes_couvertes: ['Noisy-le-Grand'],
            },
            mockDispositifs[0],
          ]}
          canPublish={false}
          pendingAction={false}
          userLocation={saintDenisLocation}
          onCreateDispositif={vi.fn().mockResolvedValue(undefined)}
          onOpenDiagnostic={vi.fn()}
          onOpenTransport={vi.fn()}
        />
      </div>,
    );

    const nearbySection = screen.getByTestId('nearby-points-section');
    expect(nearbySection).toHaveTextContent('À proximité (≤ 15 km à vol d\'oiseau)');
    expect(nearbySection).toHaveTextContent('2 points');
    expect(nearbySection).toHaveTextContent('Gare RER D Saint-Denis');
    expect(nearbySection).toHaveTextContent("Station Vélib' Basilique");
    expect(nearbySection).toHaveTextContent('Au-delà de 15 km (1)');
    expect(nearbySection).toHaveTextContent('Point éloigné Noisy-le-Grand');
    expect(onFilteredPointsChange).toHaveBeenCalled();

    expect(screen.getByText('1 aide')).toBeInTheDocument();
    expect(screen.getByText('Autres dispositifs (> 15 km)')).toBeInTheDocument();
  });
});
