import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { mockChauffeurUser, mockUsagerUser } from '../test/mobiliteFixtures';
import { ProfilePage } from './ProfilePage';

describe('ProfilePage', () => {
  it('displays usager profile, procedures, bookmarks, and mobility shortcut', async () => {
    const user = userEvent.setup();
    const onOpenMobilite = vi.fn();

    render(
      <ProfilePage
        user={mockUsagerUser}
        demarches={[
          {
            id_demarche: 1,
            id_utilisateur: 1,
            type_demarche: 'preinscription_formation',
            statut_demarche: 'en_attente',
            date_mise_a_jour: '2026-12-01T10:00:00',
            label: 'Remise à niveau numérique',
          },
        ]}
        favoris={[
          {
            id_favori: 1,
            id_utilisateur: 1,
            type_entite: 'emploi',
            id_entite: 4,
            date_ajout: '2026-12-01T10:00:00',
          },
        ]}
        onBack={vi.fn()}
        onOpenWorkspace={vi.fn()}
        onOpenMobilite={onOpenMobilite}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Karim Benali' })).toBeInTheDocument();
    expect(screen.getByText('Remise à niveau numérique')).toBeInTheDocument();
    expect(screen.getByText("Offre d'emploi #4")).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Aller vers Mobilité inclusive' }));
    expect(onOpenMobilite).toHaveBeenCalledTimes(1);
  });

  it('displays chauffeur workspace action for chauffeur and admin users and handles logout', async () => {
    const user = userEvent.setup();
    const onOpenWorkspace = vi.fn();
    const onLogout = vi.fn();

    render(
      <ProfilePage
        user={mockChauffeurUser}
        demarches={[
          {
            id_demarche: 2,
            id_utilisateur: 2,
            type_demarche: 'orientation_projet',
            statut_demarche: 'en_cours',
            date_mise_a_jour: '2026-12-02T10:00:00',
          },
          {
            id_demarche: 3,
            id_utilisateur: 2,
            type_demarche: 'candidature_emploi',
            statut_demarche: 'validee',
            date_mise_a_jour: '2026-12-03T10:00:00',
          },
          {
            id_demarche: 4,
            id_utilisateur: 2,
            type_demarche: 'demande_depannage',
            statut_demarche: 'rejetee',
            date_mise_a_jour: '2026-12-04T10:00:00',
          },
        ]}
        favoris={[]}
        onBack={vi.fn()}
        onOpenWorkspace={onOpenWorkspace}
        onOpenMobilite={vi.fn()}
        onLogout={onLogout}
      />,
    );

    expect(screen.getByRole('progressbar', { name: 'Progression du profil' })).toHaveAttribute(
      'aria-valuenow',
      '100',
    );
    await user.click(screen.getByRole('button', { name: 'Accéder à mon espace' }));
    expect(onOpenWorkspace).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Se déconnecter' }));
    expect(onLogout).toHaveBeenCalledTimes(1);
  });
});
