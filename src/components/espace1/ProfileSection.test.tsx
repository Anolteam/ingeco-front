import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { UserRead } from '../../types/auth';
import { ProfileSection } from './ProfileSection';

const usagerUser: UserRead = {
  id_utilisateur: 1,
  nom: 'Benali',
  prenom: 'Karim',
  email: 'karim.benali@example.com',
  telephone: '0600000001',
  date_naissance: '1995-04-12',
  commune_residence: 'Bobigny',
  statut: 'habitant',
  centres_interet: 'Logistique, Numérique',
  type_profil: 'usager',
  date_creation: '2026-11-16',
  usager_profile: { statut_prioritaire: false, besoin_pmr: false },
  chauffeur_profile: null,
};

const chauffeurUser: UserRead = {
  id_utilisateur: 2,
  nom: 'Diallo',
  prenom: 'Moussa',
  email: 'moussa@example.com',
  type_profil: 'chauffeur',
  date_creation: '2026-11-16',
  usager_profile: null,
  chauffeur_profile: {
    num_permis: '93-PERM-001',
    num_carte_vtc: 'VTC-93',
    en_insertion: true,
    statut_activite: 'actif',
  },
};

describe('ProfileSection', () => {
  it('renders semantic fieldsets, 93 communes datalist, and submits updated usager profile', async () => {
    const onUpdateProfile = vi.fn().mockResolvedValue(usagerUser);
    const user = userEvent.setup();

    const { container } = render(
      <ProfileSection
        user={usagerUser}
        onUpdateProfile={onUpdateProfile}
        onChangePassword={vi.fn()}
        onDeleteAccount={vi.fn()}
      />,
    );

    expect(screen.getByRole('group', { name: 'Identité' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Territoire & Situation' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Profil spécialisé — Usager' })).toBeInTheDocument();

    const datalistOptions = Array.from(container.querySelectorAll('datalist option')).map(
      (opt) => opt.getAttribute('value'),
    );
    expect(datalistOptions).toContain('Bobigny');
    expect(datalistOptions).toContain('Saint-Denis');
    expect(datalistOptions).toContain('Montreuil');
    expect(datalistOptions.length).toBeGreaterThanOrEqual(40);

    const nomInput = screen.getByLabelText('Nom');
    await user.clear(nomInput);
    await user.type(nomInput, 'Belaid');
    const telInput = screen.getByLabelText('Téléphone');
    await user.clear(telInput);
    await user.type(telInput, '0611223344');
    const birthInput = screen.getByLabelText('Date de naissance');
    await user.clear(birthInput);
    await user.type(birthInput, '1994-05-20');
    const communeInput = screen.getByLabelText(/Commune de résidence/i);
    await user.clear(communeInput);
    await user.type(communeInput, 'Saint-Denis');
    await user.selectOptions(screen.getByLabelText('Votre situation actuelle'), 'demandeur_emploi');
    const interestsInput = screen.getByLabelText(/centres d'intérêt/i);
    await user.clear(interestsInput);
    await user.type(interestsInput, 'Bâtiment, Commerce');
    await user.click(screen.getByLabelText(/accompagnement prioritaire/i));
    await user.click(screen.getByLabelText(/transport accessible/i));
    await user.click(screen.getByRole('button', { name: 'Enregistrer mon profil' }));

    await waitFor(() =>
      expect(onUpdateProfile).toHaveBeenCalledWith({
        prenom: 'Karim',
        nom: 'Belaid',
        telephone: '0611223344',
        date_naissance: '1994-05-20',
        commune_residence: 'Saint-Denis',
        statut: 'demandeur_emploi',
        centres_interet: 'Bâtiment, Commerce',
        usager_profile: { statut_prioritaire: true, besoin_pmr: true },
      }),
    );
    expect(onUpdateProfile.mock.calls[0][0]).not.toHaveProperty('chauffeur_profile');
  });

  it('validates required prenom/nom before calling onUpdateProfile', async () => {
    const onUpdateProfile = vi.fn();
    const user = userEvent.setup();

    render(
      <ProfileSection
        user={usagerUser}
        onUpdateProfile={onUpdateProfile}
        onChangePassword={vi.fn()}
        onDeleteAccount={vi.fn()}
      />,
    );

    await user.clear(screen.getByLabelText('Prénom'));
    await user.click(screen.getByRole('button', { name: 'Enregistrer mon profil' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Le prénom et le nom sont obligatoires.',
    );
    expect(onUpdateProfile).not.toHaveBeenCalled();
  });

  it('renders and validates chauffeur specialized fields without usager_profile', async () => {
    const onUpdateProfile = vi.fn().mockResolvedValue(chauffeurUser);
    const user = userEvent.setup();

    render(
      <ProfileSection
        user={chauffeurUser}
        onUpdateProfile={onUpdateProfile}
        onChangePassword={vi.fn()}
        onDeleteAccount={vi.fn()}
      />,
    );

    expect(
      screen.getByRole('group', { name: 'Profil spécialisé — Chauffeur' }),
    ).toBeInTheDocument();

    const permisInput = screen.getByLabelText('Numéro de permis de conduire');
    await user.clear(permisInput);
    await user.click(screen.getByRole('button', { name: 'Enregistrer mon profil' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/numéro de permis est obligatoire/i);
    expect(onUpdateProfile).not.toHaveBeenCalled();

    await user.type(permisInput, '93-PERM-777');
    const vtcInput = screen.getByLabelText(/carte VTC/i);
    await user.clear(vtcInput);
    await user.type(vtcInput, 'VTC-93-NEW');
    await user.click(screen.getByLabelText(/parcours d'insertion/i));
    await user.selectOptions(screen.getByLabelText("Statut d'activité"), 'en_pause');
    await user.click(screen.getByRole('button', { name: 'Enregistrer mon profil' }));

    await waitFor(() =>
      expect(onUpdateProfile).toHaveBeenCalledWith(
        expect.objectContaining({
          chauffeur_profile: {
            num_permis: '93-PERM-777',
            num_carte_vtc: 'VTC-93-NEW',
            en_insertion: false,
            statut_activite: 'en_pause',
          },
        }),
      ),
    );
    expect(onUpdateProfile.mock.calls[0][0]).not.toHaveProperty('usager_profile');
  });

  it('validates and submits password change form', async () => {
    const onChangePassword = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();

    render(
      <ProfileSection
        user={usagerUser}
        onUpdateProfile={vi.fn()}
        onChangePassword={onChangePassword}
        onDeleteAccount={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Mettre à jour le mot de passe' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Veuillez saisir votre mot de passe actuel.',
    );

    await user.type(screen.getByLabelText('Mot de passe actuel'), 'OldPass123!');
    await user.type(screen.getByLabelText('Nouveau mot de passe'), 'short');
    await user.click(screen.getByRole('button', { name: 'Mettre à jour le mot de passe' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Le nouveau mot de passe doit contenir au moins 8 caractères.',
    );

    await user.clear(screen.getByLabelText('Nouveau mot de passe'));
    await user.type(screen.getByLabelText('Nouveau mot de passe'), 'NewStrong123!');
    await user.type(screen.getByLabelText('Confirmer le nouveau mot de passe'), 'Mismatch123!');
    await user.click(screen.getByRole('button', { name: 'Mettre à jour le mot de passe' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'La confirmation du mot de passe ne correspond pas.',
    );
    expect(onChangePassword).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText('Confirmer le nouveau mot de passe'));
    await user.type(screen.getByLabelText('Confirmer le nouveau mot de passe'), 'NewStrong123!');
    await user.click(screen.getByRole('button', { name: 'Mettre à jour le mot de passe' }));

    await waitFor(() =>
      expect(onChangePassword).toHaveBeenCalledWith({
        current_password: 'OldPass123!',
        new_password: 'NewStrong123!',
      }),
    );
    expect(screen.getByLabelText('Mot de passe actuel')).toHaveValue('');
  });

  it('requires explicit confirmation in native dialog before calling onDeleteAccount', async () => {
    const onDeleteAccount = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();

    render(
      <ProfileSection
        user={usagerUser}
        onUpdateProfile={vi.fn()}
        onChangePassword={vi.fn()}
        onDeleteAccount={onDeleteAccount}
      />,
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Supprimer mon compte' }));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('open');
    expect(onDeleteAccount).not.toHaveBeenCalled();

    // Cancel closes without deleting
    await user.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(onDeleteAccount).not.toHaveBeenCalled();

    // Escape closes without deleting
    await user.click(screen.getByRole('button', { name: 'Supprimer mon compte' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(onDeleteAccount).not.toHaveBeenCalled();

    // Cancel event closes without deleting
    await user.click(screen.getByRole('button', { name: 'Supprimer mon compte' }));
    fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(onDeleteAccount).not.toHaveBeenCalled();

    // Confirm triggers deletion
    await user.click(screen.getByRole('button', { name: 'Supprimer mon compte' }));
    await user.click(
      screen.getByRole('button', { name: 'Confirmer la suppression définitive' }),
    );
    await waitFor(() => expect(onDeleteAccount).toHaveBeenCalledTimes(1));
  });

  it('displays external error and successMessage banners and omits specialized fieldsets for partenaire', () => {
    const partnerUser: UserRead = {
      id_utilisateur: 3,
      nom: 'Diallo',
      prenom: 'Amina',
      email: 'amina@example.com',
      type_profil: 'partenaire',
      statut: 'custom_statut',
      date_creation: '2026-11-16',
    };

    const { rerender } = render(
      <ProfileSection
        user={partnerUser}
        successMessage="Profil enregistré"
        onUpdateProfile={vi.fn()}
        onChangePassword={vi.fn()}
        onDeleteAccount={vi.fn()}
      />,
    );

    expect(screen.queryByRole('group', { name: /Profil spécialisé/i })).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Profil enregistré');

    rerender(
      <ProfileSection
        user={partnerUser}
        error="Erreur serveur"
        onUpdateProfile={vi.fn()}
        onChangePassword={vi.fn()}
        onDeleteAccount={vi.fn()}
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Erreur serveur');
  });
});
