import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { formationService } from '../../services/formationService';
import { ApiClientError } from '../../services/apiClient';
import type { PreinscriptionAdmin } from '../../types/formation';
import { PreinscriptionAdministration } from './PreinscriptionAdministration';

vi.mock('../../services/formationService', () => ({ formationService: {
  getAll: vi.fn(), getPreinscriptions: vi.fn(), updatePreinscription: vi.fn(),
} }));
const service = vi.mocked(formationService);
const request: PreinscriptionAdmin = {
  id_preinscription: 7, id_formation: 3, id_utilisateur: 10, nom: 'Dupont', prenom: 'Alex',
  email: 'alex@example.com', telephone: '0612345678', message: 'Je suis intéressé.',
  statut: 'nouvelle', note_interne: null, created_at: '2026-11-19T10:00:00Z', updated_at: '2026-11-19T10:00:00Z',
};
const onLogin = vi.fn();
const load = async () => {
  const view = render(<PreinscriptionAdministration token="admin-token" onLogin={onLogin} />);
  await userEvent.click(screen.getByRole('button', { name: 'Charger les préinscriptions' }));
  await screen.findByRole('article', { name: 'Demande #7' });
  return view;
};

describe('PreinscriptionAdministration', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    service.getAll.mockResolvedValue([{
      id_formation: 3, titre: 'Atelier numérique', description: 'Description', objectifs: 'Objectifs',
      prerequis: 'Aucun', duree: '21 heures', prise_en_charge_financiere: 'Gratuit', categorie: 'formation',
      created_at: request.created_at, updated_at: request.updated_at,
    }]);
    service.getPreinscriptions.mockResolvedValue([request]);
    vi.spyOn(window, 'confirm').mockReturnValue(true);
  });

  it('displays contacts, formation, reception date, status and internal note, with a loading and empty state', async () => {
    const user = userEvent.setup();
    await load();
    const row = screen.getByRole('article', { name: 'Demande #7' });
    expect(row).toHaveTextContent('Alex Dupont');
    expect(row).toHaveTextContent('Atelier numérique — Formation #3');
    expect(row).toHaveTextContent('alex@example.com · 0612345678');
    expect(row).toHaveTextContent('Je suis intéressé.');
    expect(row).toHaveTextContent('Reçue le');
    expect(row).toHaveTextContent('Statut : Nouvelle');
    expect(within(row).getByLabelText('Note interne de la demande #7')).toHaveAttribute('maxlength', '2000');
    expect(within(row).getByRole('button', { name: 'Enregistrer la demande' })).toBeDisabled();
    await user.type(screen.getByLabelText('Identifiant de formation (facultatif)'), '3');
    await user.selectOptions(screen.getByLabelText('Statut des demandes'), 'en_cours');
    let resolve!: (items: PreinscriptionAdmin[]) => void;
    service.getPreinscriptions.mockReturnValueOnce(new Promise((done) => { resolve = done; }));
    await user.click(screen.getByRole('button', { name: 'Charger les préinscriptions' }));
    expect(screen.getByText('Chargement des préinscriptions…')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Charger les préinscriptions' })).toBeDisabled();
    expect(service.getPreinscriptions).toHaveBeenLastCalledWith('admin-token', { formation_id: 3, statut: 'en_cours' });
    await act(async () => resolve([]));
    expect(await screen.findByText('Aucune demande de préinscription pour ces filtres.')).toBeInTheDocument();
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });

  it('saves each field independently, clears notes with null, and uses the canonical backend response', async () => {
    const user = userEvent.setup();
    await load();
    await user.selectOptions(screen.getByLabelText('Statut de la demande #7'), 'en_cours');
    service.updatePreinscription.mockResolvedValueOnce({ ...request, statut: 'en_cours', updated_at: '2026-11-20T10:00:00Z' });
    await user.click(screen.getByRole('button', { name: 'Enregistrer la demande' }));
    await screen.findByText('Statut : En cours');
    expect(service.updatePreinscription).toHaveBeenLastCalledWith(7, { statut: 'en_cours' }, 'admin-token');
    expect(screen.getByRole('button', { name: 'Enregistrer la demande' })).toBeDisabled();

    await user.type(screen.getByLabelText('Note interne de la demande #7'), '  Contacté  ');
    service.updatePreinscription.mockResolvedValueOnce({ ...request, statut: 'en_cours', note_interne: 'Contacté' });
    await user.click(screen.getByRole('button', { name: 'Enregistrer la demande' }));
    await waitFor(() => expect(screen.getByLabelText('Note interne de la demande #7')).toHaveValue('Contacté'));
    expect(service.updatePreinscription).toHaveBeenLastCalledWith(7, { note_interne: 'Contacté' }, 'admin-token');

    await user.clear(screen.getByLabelText('Note interne de la demande #7'));
    service.updatePreinscription.mockResolvedValueOnce({ ...request, statut: 'en_cours', note_interne: null });
    await user.click(screen.getByRole('button', { name: 'Enregistrer la demande' }));
    await waitFor(() => expect(service.updatePreinscription).toHaveBeenLastCalledWith(7, { note_interne: null }, 'admin-token'));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Enregistrer la demande' })).toBeDisabled());
    await user.selectOptions(screen.getByLabelText('Statut de la demande #7'), 'traitee');
    await user.type(screen.getByLabelText('Note interne de la demande #7'), 'Rendez-vous prévu.');
    service.updatePreinscription.mockResolvedValueOnce({ ...request, statut: 'traitee', note_interne: 'Rendez-vous prévu.' });
    await user.click(screen.getByRole('button', { name: 'Enregistrer la demande' }));
    expect(await screen.findByText('Statut : Traitée')).toBeInTheDocument();
    expect(service.updatePreinscription).toHaveBeenLastCalledWith(7, { statut: 'traitee', note_interne: 'Rendez-vous prévu.' }, 'admin-token');
    expect(screen.getByText('La demande de préinscription a été mise à jour.')).toBeInTheDocument();
  });

  it('shows empty optional contacts and a formation identifier when a title is unavailable', async () => {
    service.getAll.mockResolvedValueOnce([]);
    service.getPreinscriptions.mockResolvedValueOnce([{ ...request, telephone: null, message: null }]);
    await load();
    expect(screen.getByText('Aucun message.')).toBeInTheDocument();
    expect(screen.getByText('alex@example.com')).toBeInTheDocument();
    expect(screen.getByText('Formation #3 — Formation #3')).toBeInTheDocument();
  });

  it.each([
    [401, 'Veuillez vous reconnecter.'], [403, 'Vous n’avez pas l’autorisation'],
    [404, 'Cette formation ou cette demande n’existe plus.'], [422, 'Les informations saisies sont invalides.'],
  ])('explains %s errors and retains unsaved values for retry', async (status, message) => {
    const user = userEvent.setup();
    await load();
    await user.type(screen.getByLabelText('Note interne de la demande #7'), 'À conserver');
    service.updatePreinscription.mockRejectedValueOnce(new ApiClientError('Backend error', status));
    await user.click(screen.getByRole('button', { name: 'Enregistrer la demande' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(screen.getByLabelText('Note interne de la demande #7')).toHaveValue('À conserver');
    if (status === 401) {
      await user.click(screen.getByRole('button', { name: 'Se reconnecter' }));
      expect(onLogin).toHaveBeenCalledOnce();
    }
  });

  it('does not expose a late private response to the next session and prevents double saves', async () => {
    const user = userEvent.setup();
    const { rerender } = await load();
    await user.type(screen.getByLabelText('Note interne de la demande #7'), 'Confidentiel');
    let resolve!: (item: PreinscriptionAdmin) => void;
    service.updatePreinscription.mockReturnValueOnce(new Promise((done) => { resolve = done; }));
    const form = screen.getByLabelText('Note interne de la demande #7').closest('form')!;
    fireEvent.submit(form);
    fireEvent.submit(form);
    expect(service.updatePreinscription).toHaveBeenCalledOnce();
    expect(screen.getByRole('button', { name: 'Enregistrement…' })).toBeDisabled();
    rerender(<PreinscriptionAdministration key="new-session" token="new-token" onLogin={onLogin} />);
    await act(async () => resolve({ ...request, note_interne: 'Confidentiel' }));
    expect(screen.queryByDisplayValue('Confidentiel')).not.toBeInTheDocument();
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });

  it('reports list errors and clears stale results while reloading', async () => {
    const user = userEvent.setup();
    await load();
    service.getPreinscriptions.mockRejectedValueOnce(new ApiClientError('Unauthorized', 401));
    await user.click(screen.getByRole('button', { name: 'Charger les préinscriptions' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Veuillez vous reconnecter.');
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });

  it('cancels rejection, then refuses without requiring or sending a note', async () => {
    const user = userEvent.setup();
    await load();
    vi.mocked(window.confirm).mockReturnValueOnce(false);
    await user.click(screen.getByRole('button', { name: 'Refuser la demande' }));
    expect(service.updatePreinscription).not.toHaveBeenCalled();
    expect(screen.getByText('Statut : Nouvelle')).toBeInTheDocument();
    service.updatePreinscription.mockResolvedValueOnce({ ...request, statut: 'refusee' });
    await user.click(screen.getByRole('button', { name: 'Refuser la demande' }));
    expect(await screen.findByText('Statut : Refusée')).toBeInTheDocument();
    expect(service.updatePreinscription).toHaveBeenCalledWith(7, { statut: 'refusee' }, 'admin-token');
    expect(screen.getByLabelText('Note interne de la demande #7')).toHaveValue('');
    expect(screen.queryByRole('button', { name: 'Refuser la demande' })).not.toBeInTheDocument();
  });

  it('also confirms a refusal selected through the status dropdown', async () => {
    const user = userEvent.setup();
    await load();
    const select = screen.getByLabelText('Statut de la demande #7');
    expect(within(select).queryByRole('option', { name: 'Retirée' })).not.toBeInTheDocument();
    await user.selectOptions(select, 'refusee');
    vi.mocked(window.confirm).mockReturnValueOnce(false);
    await user.click(screen.getByRole('button', { name: 'Enregistrer la demande' }));
    expect(service.updatePreinscription).not.toHaveBeenCalled();
    expect(window.confirm).toHaveBeenCalledOnce();
  });

  it('locks withdrawn statuses while allowing note-only changes', async () => {
    const user = userEvent.setup();
    service.getPreinscriptions.mockResolvedValueOnce([{ ...request, statut: 'retiree' }]);
    await load();
    expect(screen.getByText('Statut : Retirée')).toBeInTheDocument();
    expect(screen.queryByLabelText('Statut de la demande #7')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Refuser la demande' })).not.toBeInTheDocument();
    await user.type(screen.getByLabelText('Note interne de la demande #7'), 'Retrait enregistré.');
    service.updatePreinscription.mockResolvedValueOnce({ ...request, statut: 'retiree', note_interne: 'Retrait enregistré.' });
    await user.click(screen.getByRole('button', { name: 'Enregistrer la demande' }));
    expect(service.updatePreinscription).toHaveBeenCalledWith(7, { note_interne: 'Retrait enregistré.' }, 'admin-token');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Enregistrer la demande' })).toBeDisabled());
    expect(window.confirm).not.toHaveBeenCalled();
  });

  it.each(['refusee', 'retiree'] as const)('filters the history by %s', async (statut) => {
    const user = userEvent.setup();
    await load();
    await user.selectOptions(screen.getByLabelText('Statut des demandes'), statut);
    await user.click(screen.getByRole('button', { name: 'Charger les préinscriptions' }));
    await waitFor(() => expect(service.getPreinscriptions).toHaveBeenLastCalledWith('admin-token', { statut }));
  });
});
