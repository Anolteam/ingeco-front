import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { formationService } from '../../services/formationService';
import { ApiClientError } from '../../services/apiClient';
import type { Formation } from '../../types/formation';
import type { UserRead } from '../../types/auth';
import { FormationWorkspace } from './FormationWorkspace';
import { FORMATION_FIELDS } from './FormationForms';

vi.mock('../../services/formationService', () => ({ formationService: {
  getAll: vi.fn(), getById: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn(),
  preinscrire: vi.fn(), getPreinscriptions: vi.fn(), updatePreinscription: vi.fn(),
} }));
const service = vi.mocked(formationService);
const formation: Formation = {
  id_formation: 1, titre: 'Atelier numérique', description: 'Découvrir les outils numériques',
  objectifs: 'Utiliser un navigateur', prerequis: 'Aucun', duree: '21 heures',
  prise_en_charge_financiere: 'Gratuit', categorie: 'formation',
  created_at: '2026-11-19T10:00:00Z', updated_at: '2026-11-19T10:00:00Z',
};
const admin: UserRead = {
  id_utilisateur: 1, nom: 'Test', prenom: 'Camille', email: 'admin@example.com',
  type_profil: 'admin', date_creation: '2026-11-19',
};
const applicant = {
  id_preinscription: 1, id_formation: 1, nom: 'Dupont', prenom: 'Alex',
  email: 'alex@example.com', telephone: '0600000000', message: 'Mon message',
  created_at: '2026-11-19T10:00:00Z',
  updated_at: '2026-11-19T10:00:00Z', id_utilisateur: 1, statut: 'nouvelle' as const, note_interne: null,
};
const member: UserRead = { ...admin, type_profil: 'usager', telephone: '0612345678' };
const onLogin = vi.fn();
const open = async (isAdmin = false, connected = false) => {
  const view = render(<FormationWorkspace user={isAdmin ? admin : connected ? member : null}
    token={isAdmin || connected ? 'jwt' : null} onLogin={onLogin} />);
  await screen.findByRole('heading', { name: formation.titre });
  return view;
};

describe('FormationWorkspace', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    service.getAll.mockResolvedValue([formation]);
    service.getById.mockResolvedValue(formation);
    service.create.mockResolvedValue(formation);
    service.update.mockResolvedValue(formation);
    service.delete.mockResolvedValue(undefined);
    service.preinscrire.mockResolvedValue(applicant);
    service.getPreinscriptions.mockResolvedValue([applicant]);
  });

  it('uses server filters, resets them, and keeps management hidden from visitors', async () => {
    const user = userEvent.setup();
    await open();
    expect(screen.queryByText('Ajouter une formation')).not.toBeInTheDocument();
    await user.type(screen.getByLabelText('Rechercher une formation'), 'numérique');
    await user.selectOptions(screen.getByLabelText('Catégorie', { exact: true }), 'remise_a_niveau');
    service.getAll.mockResolvedValueOnce([]);
    await user.click(screen.getByRole('button', { name: 'Rechercher' }));
    expect(await screen.findByText('Aucune formation trouvée.')).toBeInTheDocument();
    expect(service.getAll).toHaveBeenLastCalledWith({ search: 'numérique', categorie: 'remise_a_niveau' });
    await user.click(screen.getByRole('button', { name: 'Réinitialiser' }));
    await screen.findByRole('heading', { name: formation.titre });
    expect(service.getAll).toHaveBeenLastCalledWith({});
    await user.click(screen.getByRole('button', { name: 'Rechercher' }));
    await waitFor(() => expect(service.getAll).toHaveBeenLastCalledWith({ search: '', categorie: undefined }));
  });

  it('invites visitors to log in while keeping catalogue and detail public', async () => {
    const user = userEvent.setup();
    await open();
    await user.click(screen.getByRole('button', { name: `Voir ${formation.titre}` }));
    await user.click(await screen.findByRole('button', { name: 'Se connecter pour se préinscrire' }));
    expect(onLogin).toHaveBeenCalledOnce();
    expect(screen.queryByLabelText('Email', { exact: true })).not.toBeInTheDocument();
    expect(service.preinscrire).not.toHaveBeenCalled();
    expect(screen.queryByText(/Note interne/)).not.toBeInTheDocument();
  });

  it('prefills editable profile details and keeps account-based conflicts after an email change', async () => {
    const user = userEvent.setup();
    await open(false, true);
    await user.click(screen.getByRole('button', { name: `Voir ${formation.titre}` }));
    const detail = await screen.findByRole('region', { name: 'Détail de la formation' });
    expect(service.getById).toHaveBeenCalledWith(1);
    expect(within(detail).getByText(formation.objectifs)).toBeInTheDocument();
    expect(screen.getByLabelText('Nom', { exact: true })).toHaveValue(member.nom);
    expect(screen.getByLabelText('Prénom', { exact: true })).toHaveValue(member.prenom);
    expect(screen.getByLabelText('Email', { exact: true })).toHaveValue(member.email);
    expect(screen.getByLabelText('Téléphone (facultatif)')).toHaveValue(member.telephone);
    for (const [label, value] of [['Nom', 'Dupont'], ['Prénom', 'Alex'], ['Email', applicant.email],
      ['Téléphone (facultatif)', applicant.telephone], ['Message (facultatif)', applicant.message]]) {
      await user.clear(within(detail).getByLabelText(label, { exact: true }));
      await user.type(within(detail).getByLabelText(label, { exact: true }), value);
    }
    await user.click(screen.getByRole('button', { name: 'Envoyer ma préinscription' }));
    expect(service.preinscrire).toHaveBeenCalledWith(1, {
      nom: 'Dupont', prenom: 'Alex', email: applicant.email, telephone: applicant.telephone, message: applicant.message,
    }, 'jwt');
    expect(await screen.findByText('Votre demande de préinscription a bien été envoyée. Elle ne confirme pas votre admission.')).toBeInTheDocument();
    service.preinscrire.mockRejectedValueOnce(new ApiClientError('Already registered', 409));
    await user.clear(screen.getByLabelText('Email', { exact: true }));
    await user.type(screen.getByLabelText('Email', { exact: true }), 'other@example.com');
    await user.click(screen.getByRole('button', { name: 'Envoyer ma préinscription' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Vous avez déjà envoyé une demande pour cette formation.');
    expect(screen.getByLabelText('Email', { exact: true })).toHaveValue('other@example.com');
    await user.click(screen.getByRole('button', { name: 'Fermer la fiche' }));
    expect(screen.queryByRole('region', { name: 'Détail de la formation' })).not.toBeInTheDocument();
  });

  it('creates formations, cancels the editor, and only patches changed fields', async () => {
    const user = userEvent.setup();
    await open(true);
    await user.click(screen.getByRole('button', { name: 'Ajouter une formation' }));
    for (const { key, label } of FORMATION_FIELDS) {
      await user.type(screen.getByLabelText(label, { exact: true }), formation[key]);
    }
    await user.selectOptions(screen.getByLabelText('Catégorie de la formation'), 'competences_cles');
    await user.click(screen.getByRole('button', { name: 'Créer la formation' }));
    await screen.findByText('Formation créée.');
    expect(service.create).toHaveBeenCalledWith(expect.objectContaining({ titre: formation.titre, categorie: 'competences_cles' }), 'jwt');
    await user.click(screen.getByRole('button', { name: 'Ajouter une formation' }));
    await user.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(screen.queryByRole('heading', { name: 'Nouvelle formation' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: `Voir ${formation.titre}` }));
    await screen.findByRole('region', { name: 'Détail de la formation' });
    await user.click(screen.getByRole('button', { name: `Modifier ${formation.titre}` }));
    await user.click(screen.getByRole('button', { name: 'Enregistrer les modifications' }));
    expect(await screen.findByText('Aucune modification à enregistrer.')).toBeInTheDocument();
    expect(service.update).not.toHaveBeenCalled();
    await user.clear(screen.getByLabelText('Titre', { exact: true }));
    await user.type(screen.getByLabelText('Titre', { exact: true }), 'Modifiée');
    service.update.mockResolvedValueOnce({ ...formation, titre: 'Modifiée' });
    await user.click(screen.getByRole('button', { name: 'Enregistrer les modifications' }));
    await screen.findByText('Formation modifiée.');
    expect(service.update).toHaveBeenCalledWith(1, { titre: 'Modifiée' }, 'jwt');
    expect(screen.getByRole('region', { name: 'Détail de la formation' })).toHaveTextContent('Modifiée');
  });

  it('shows deletion conflicts and removes the selected detail on successful deletion', async () => {
    const user = userEvent.setup();
    await open(true);
    service.delete.mockRejectedValueOnce(new ApiClientError('Existing preinscriptions', 409));
    await user.click(screen.getByRole('button', { name: `Supprimer ${formation.titre}` }));
    expect(await screen.findByRole('alert')).toHaveTextContent('HTTP 409');
    expect(screen.getByRole('heading', { name: formation.titre })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: `Voir ${formation.titre}` }));
    await screen.findByRole('region', { name: 'Détail de la formation' });
    service.getAll.mockResolvedValueOnce([]);
    await user.click(screen.getByRole('button', { name: `Supprimer ${formation.titre}` }));
    expect(await screen.findByText('Formation supprimée.')).toBeInTheDocument();
    await screen.findByText('Aucune formation trouvée.');
    expect(screen.queryByRole('region', { name: 'Détail de la formation' })).not.toBeInTheDocument();
  });

  it('loads all or filtered preinscriptions and hides them on logout', async () => {
    const user = userEvent.setup();
    const { rerender } = await open(true);
    await user.click(screen.getByRole('button', { name: 'Charger les préinscriptions' }));
    expect(await screen.findByText(applicant.message)).toBeInTheDocument();
    expect(screen.getByText(/0600000000/)).toBeInTheDocument();
    expect(service.getPreinscriptions).toHaveBeenLastCalledWith('jwt', {});
    await user.type(screen.getByLabelText('Identifiant de formation (facultatif)'), '1');
    service.getPreinscriptions.mockResolvedValueOnce([{ ...applicant, telephone: null, message: null }]);
    await user.click(screen.getByRole('button', { name: 'Charger les préinscriptions' }));
    await waitFor(() => expect(service.getPreinscriptions).toHaveBeenLastCalledWith('jwt', { formation_id: 1 }));
    await waitFor(() => expect(screen.queryByText(applicant.message)).not.toBeInTheDocument());
    rerender(<FormationWorkspace user={null} token={null} onLogin={onLogin} />);
    expect(screen.queryByText(applicant.email)).not.toBeInTheDocument();
  });

  it('shows request failures and ignores a stale catalogue response after filters change', async () => {
    let resolveFirst!: (data: Formation[]) => void;
    service.getAll.mockReturnValueOnce(new Promise((resolve) => { resolveFirst = resolve; }));
    render(<FormationWorkspace user={null} token={null} onLogin={onLogin} />);
    expect(screen.getByRole('status')).toHaveTextContent('Chargement');
    service.getAll.mockResolvedValueOnce([]);
    fireEvent.submit(screen.getByLabelText('Rechercher une formation').closest('form')!);
    await screen.findByText('Aucune formation trouvée.');
    await act(async () => resolveFirst([formation]));
    expect(screen.queryByRole('heading', { name: formation.titre })).not.toBeInTheDocument();
    service.getAll.mockRejectedValueOnce(new Error('Network down'));
    fireEvent.click(screen.getByRole('button', { name: 'Réinitialiser' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Network down');
    service.getAll.mockRejectedValueOnce('unknown');
    fireEvent.click(screen.getByRole('button', { name: 'Réinitialiser' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('La requête a échoué.');
  });

  it('blocks duplicate submits while pending and resets contacts when the account changes', async () => {
    const user = userEvent.setup();
    const { rerender } = await open(false, true);
    await user.click(screen.getByRole('button', { name: `Voir ${formation.titre}` }));
    const email = await screen.findByLabelText('Email', { exact: true });
    let resolve!: (data: typeof applicant) => void;
    service.preinscrire.mockReturnValueOnce(new Promise((done) => { resolve = done; }));
    fireEvent.submit(email.closest('form')!);
    fireEvent.submit(email.closest('form')!);
    expect(screen.getByRole('button', { name: 'Envoi…' })).toBeDisabled();
    expect(service.preinscrire).toHaveBeenCalledTimes(1);
    await act(async () => resolve(applicant));
    rerender(<FormationWorkspace user={{ ...member, id_utilisateur: 2, email: 'new@example.com', telephone: null }} token="new-jwt" onLogin={onLogin} />);
    expect(screen.getByLabelText('Email', { exact: true })).toHaveValue('new@example.com');
    expect(screen.getByLabelText('Téléphone (facultatif)')).toHaveValue('');
    expect(screen.queryByText(/Votre demande de préinscription a bien été envoyée/)).not.toBeInTheDocument();
  });

  it.each([
    [401, 'Veuillez vous reconnecter.'],
    [403, 'Vous n’avez pas l’autorisation'],
    [404, 'Cette formation ou cette demande n’existe plus.'],
    [422, 'Les informations saisies sont invalides.'],
  ])('explains a %s response to the applicant', async (status, message) => {
    const user = userEvent.setup();
    await open(false, true);
    await user.click(screen.getByRole('button', { name: `Voir ${formation.titre}` }));
    service.preinscrire.mockRejectedValueOnce(new ApiClientError('Backend error', status));
    await user.click(await screen.findByRole('button', { name: 'Envoyer ma préinscription' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    if (status === 401) {
      await user.click(screen.getByRole('button', { name: 'Se reconnecter' }));
      expect(onLogin).toHaveBeenCalledOnce();
    }
  });
});
