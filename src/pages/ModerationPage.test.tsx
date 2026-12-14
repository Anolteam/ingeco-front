import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mobiliteService } from '../services/mobiliteService';
import { roleRequestService } from '../services/roleRequestService';
import { mockPoints, mockUsagerUser } from '../test/mobiliteFixtures';
import type { RoleRequestRead, UserRead } from '../types/auth';
import type { Offer } from '../types/offer';
import { ModerationPage } from './ModerationPage';

vi.mock('../services/mobiliteService', () => ({
  mobiliteService: {
    getPointsForModeration: vi.fn(),
    moderatePoint: vi.fn(),
    deletePoint: vi.fn(),
  },
}));

vi.mock('../services/roleRequestService', () => ({
  roleRequestService: {
    listAll: vi.fn(),
    decide: vi.fn(),
  },
}));

const mockedMobilite = vi.mocked(mobiliteService);
const mockedRoleReq = vi.mocked(roleRequestService);

const mockModeratorUser: UserRead = {
  ...mockUsagerUser,
  id_utilisateur: 99,
  email: 'moderateur@ingeco.fr',
  type_profil: 'moderateur',
};

const mockOffer: Offer = {
  id_offre: 10,
  created_by: 4,
  intitule_poste: 'Agent territorial',
  description: 'Poste polyvalent en insertion.',
  type_contrat: 'CDI',
  nom_entreprise: 'Plaine Emploi',
  localisation: 'Saint-Denis (93)',
  statut: 'active',
  tags: ['Insertion'],
  date_publication: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-01T10:00:00Z',
};

const mockRoleRequest: RoleRequestRead = {
  id_demande: 7,
  id_utilisateur: 1,
  nom_utilisateur: 'Karim Benali',
  email_utilisateur: 'karim@ingeco.fr',
  role_actuel: 'usager',
  role_souhaite: 'chauffeur',
  motivation: 'Je souhaite conduire des usagers en situation de handicap sur Saint-Denis.',
  offre_proposee: 'Véhicule aménagé PMR disponible tous les matins.',
  structure_nom: 'Solidarité 93',
  statut: 'en_attente',
  date_creation: '2026-12-10T09:00:00Z',
};

describe('ModerationPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedMobilite.getPointsForModeration.mockResolvedValue([
      { ...mockPoints[0], statut_validation: 'en_attente' },
    ]);
    mockedMobilite.moderatePoint.mockResolvedValue({
      ...mockPoints[0],
      statut_validation: 'valide',
    });
    mockedMobilite.deletePoint.mockResolvedValue(undefined);
    mockedRoleReq.listAll.mockResolvedValue([mockRoleRequest]);
    mockedRoleReq.decide.mockResolvedValue({
      ...mockRoleRequest,
      statut: 'approuvee',
    });
  });

  it('denies access to usager accounts', () => {
    render(
      <ModerationPage
        token="tok"
        currentUser={mockUsagerUser}
        offers={[mockOffer]}
        onUpdateOffer={vi.fn()}
        onDeleteOffer={vi.fn()}
        onBack={vi.fn()}
      />,
    );
    expect(screen.getByText(/Accès réservé aux comptes Modérateur/i)).toBeInTheDocument();
  });

  it('moderates proposed POIs, employment offers, and role upgrade requests', async () => {
    const user = userEvent.setup();
    const onUpdateOffer = vi.fn().mockResolvedValue(undefined);
    const onDeleteOffer = vi.fn().mockResolvedValue(undefined);
    const onRefreshCatalog = vi.fn().mockResolvedValue(undefined);

    render(
      <ModerationPage
        token="mod-tok"
        currentUser={mockModeratorUser}
        offers={[mockOffer]}
        onUpdateOffer={onUpdateOffer}
        onDeleteOffer={onDeleteOffer}
        onRefreshMobilityCatalog={onRefreshCatalog}
        onBack={vi.fn()}
      />,
    );

    await waitFor(() =>
      expect(screen.getByText(mockPoints[0].nom)).toBeInTheDocument(),
    );

    await user.click(screen.getByRole('button', { name: 'Valider' }));
    await waitFor(() =>
      expect(mockedMobilite.moderatePoint).toHaveBeenCalledWith(
        mockPoints[0].id_point,
        { statut_validation: 'valide', motif_moderation: undefined },
        'mod-tok',
      ),
    );
    expect(onRefreshCatalog).toHaveBeenCalledTimes(1);

    await user.type(screen.getByLabelText(/Motif ou note de modération/i), 'Doublon');
    await user.click(screen.getByRole('button', { name: 'Refuser' }));
    await waitFor(() =>
      expect(mockedMobilite.moderatePoint).toHaveBeenCalledWith(
        mockPoints[0].id_point,
        { statut_validation: 'refuse', motif_moderation: 'Doublon' },
        'mod-tok',
      ),
    );

    await user.click(screen.getByRole('button', { name: 'Supprimer' }));
    await waitFor(() =>
      expect(mockedMobilite.deletePoint).toHaveBeenCalledWith(mockPoints[0].id_point, 'mod-tok'),
    );

    // Switch to Offres d'emploi tab
    await user.click(screen.getByRole('button', { name: /Offres d'emploi/i }));
    await user.click(screen.getByRole('button', { name: 'Fermer l’offre' }));
    expect(onUpdateOffer).toHaveBeenCalledWith(10, { statut: 'closed' });
    await user.click(screen.getByRole('button', { name: 'Supprimer' }));
    expect(onDeleteOffer).toHaveBeenCalledWith(10);

    // Switch to Demandes de rôle tab
    await user.click(screen.getByRole('button', { name: /Demandes de rôle/i }));
    expect(screen.getByText(/Karim Benali/i)).toBeInTheDocument();
    await user.type(screen.getByLabelText(/Commentaire de modération/i), 'Bienvenue');
    await user.click(screen.getByRole('button', { name: 'Refuser' }));
    await waitFor(() =>
      expect(mockedRoleReq.decide).toHaveBeenCalledWith('mod-tok', 7, {
        statut: 'refusee',
        commentaire_moderation: 'Bienvenue',
      }),
    );

    await user.click(screen.getByRole('button', { name: 'Retour' }));
  });
});
