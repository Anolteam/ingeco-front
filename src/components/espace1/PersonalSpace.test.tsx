import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { UserRead } from '../../types/auth';
import type { DemarcheRead } from '../../types/demarche';
import type { FavoriRead } from '../../types/favori';
import { PersonalSpace } from './PersonalSpace';

const sampleUser: UserRead = {
  id_utilisateur: 1,
  nom: 'Benali',
  prenom: 'Karim',
  email: 'karim@example.com',
  type_profil: 'usager',
  date_creation: '2026-11-16',
  usager_profile: { statut_prioritaire: false, besoin_pmr: false },
};

const sampleFavori: FavoriRead = {
  id_favori: 1,
  id_utilisateur: 1,
  type_entite: 'emploi',
  id_entite: 10,
  date_ajout: '2026-11-24T10:00:00Z',
};

const sampleDemarche: DemarcheRead = {
  id_demarche: 2,
  id_utilisateur: 1,
  type_demarche: 'candidature_emploi',
  reference_id: 10,
  statut_demarche: 'en_attente',
  date_mise_a_jour: '2026-11-24T11:00:00Z',
};

describe('PersonalSpace', () => {
  it('renders accessible tablist and switches between Profil, Favoris, and Démarches', async () => {
    const user = userEvent.setup();

    render(
      <PersonalSpace
        user={sampleUser}
        onUpdateProfile={vi.fn()}
        onChangePassword={vi.fn()}
        onDeleteAccount={vi.fn()}
        favoris={[sampleFavori]}
        onRemoveFavori={vi.fn()}
        offerTitleById={{ 10: 'Développeur Web' }}
        demarches={[sampleDemarche]}
        onCreateDemarche={vi.fn()}
        onUpdateDemarcheStatus={vi.fn()}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Mon espace personnel' })).toBeInTheDocument();
    expect(screen.getByRole('tablist')).toBeInTheDocument();

    const profilTab = screen.getByRole('tab', { name: 'Profil' });
    const favorisTab = screen.getByRole('tab', { name: 'Favoris' });
    const demarchesTab = screen.getByRole('tab', { name: 'Démarches' });

    expect(profilTab).toHaveAttribute('type', 'button');
    expect(profilTab).toHaveAttribute('aria-selected', 'true');
    expect(favorisTab).toHaveAttribute('aria-selected', 'false');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Mes informations personnelles');

    await user.click(favorisTab);
    expect(favorisTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Développeur Web');

    await user.click(demarchesTab);
    expect(demarchesTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Suivi de mes démarches');

    // Keyboard navigation with ArrowLeft / ArrowRight
    demarchesTab.focus();
    await user.keyboard('{ArrowRight}');
    expect(profilTab).toHaveAttribute('aria-selected', 'true');
    expect(profilTab).toHaveFocus();

    await user.keyboard('{ArrowLeft}');
    expect(demarchesTab).toHaveAttribute('aria-selected', 'true');
    expect(demarchesTab).toHaveFocus();
  });

  it('respects defaultTab prop', () => {
    render(
      <PersonalSpace
        user={sampleUser}
        defaultTab="favoris"
        onUpdateProfile={vi.fn()}
        onChangePassword={vi.fn()}
        onDeleteAccount={vi.fn()}
        favoris={[sampleFavori]}
        onRemoveFavori={vi.fn()}
        demarches={[]}
        onCreateDemarche={vi.fn()}
        onUpdateDemarcheStatus={vi.fn()}
      />,
    );

    expect(screen.getByRole('tab', { name: 'Favoris' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Mes favoris');
  });
});
