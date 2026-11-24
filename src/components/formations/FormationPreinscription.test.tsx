import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FormationPreinscription } from './FormationPreinscription';
import { formationService } from '../../services/formationService';
import { ApiClientError } from '../../services/apiClient';
import type { Preinscription } from '../../types/formation';
import type { UserRead } from '../../types/auth';

vi.mock('../../services/formationService', () => ({ formationService: {
  getMyPreinscription: vi.fn(), preinscrire: vi.fn(), withdrawPreinscription: vi.fn(),
} }));
const service = vi.mocked(formationService);
const member: UserRead = {
  id_utilisateur: 10, nom: 'Dupont', prenom: 'Alex', email: 'alex@example.com',
  type_profil: 'usager', date_creation: '2026-11-20',
};
const request: Preinscription = {
  id_preinscription: 7, id_formation: 3, id_utilisateur: 10, nom: 'Dupont', prenom: 'Alex', email: member.email,
  statut: 'nouvelle', created_at: '2026-11-20T10:00:00Z', updated_at: '2026-11-20T10:00:00Z',
};
const onLogin = vi.fn();
const props = { formationId: 3, user: member, token: 'jwt', disabled: false, onLogin };

describe('FormationPreinscription', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    service.getMyPreinscription.mockResolvedValue(null);
    service.preinscrire.mockResolvedValue(request);
    service.withdrawPreinscription.mockResolvedValue({ ...request, statut: 'retiree' });
    vi.spyOn(window, 'confirm').mockReturnValue(true);
  });

  it('waits for the current request before exposing the form and allows retry on load failure', async () => {
    let resolve!: (data: Preinscription | null) => void;
    service.getMyPreinscription.mockReturnValueOnce(new Promise((done) => { resolve = done; }));
    render(<FormationPreinscription {...props} />);
    expect(screen.getByRole('status')).toHaveTextContent('Chargement de votre demande');
    expect(screen.queryByRole('button', { name: 'Envoyer ma préinscription' })).not.toBeInTheDocument();
    await act(async () => resolve(null));
    expect(screen.getByLabelText('Email', { exact: true })).toHaveValue(member.email);
  });

  it.each(['nouvelle', 'en_cours'] as const)('withdraws a %s request after confirmation and allows a new submission', async (statut) => {
    const user = userEvent.setup();
    service.getMyPreinscription.mockResolvedValueOnce({ ...request, statut });
    render(<FormationPreinscription {...props} />);
    await user.click(await screen.findByRole('button', { name: 'Retirer ma demande' }));
    expect(window.confirm).toHaveBeenCalledOnce();
    expect(service.withdrawPreinscription).toHaveBeenCalledWith(3, 'jwt');
    expect(await screen.findByText('Votre demande a été retirée.')).toBeInTheDocument();
    expect(screen.getByText('Demande retirée')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Envoyer ma préinscription' }));
    expect(await screen.findByText('Demande déjà envoyée')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Envoyer ma préinscription' })).not.toBeInTheDocument();
  });

  it('does not send DELETE when the confirmation is cancelled', async () => {
    const user = userEvent.setup();
    vi.mocked(window.confirm).mockReturnValueOnce(false);
    service.getMyPreinscription.mockResolvedValueOnce(request);
    render(<FormationPreinscription {...props} />);
    await user.click(await screen.findByRole('button', { name: 'Retirer ma demande' }));
    expect(service.withdrawPreinscription).not.toHaveBeenCalled();
    expect(screen.getByText('Demande déjà envoyée')).toBeInTheDocument();
  });

  it.each([
    ['refusee', 'Demande refusée'], ['traitee', 'Demande traitée'],
  ] as const)('keeps %s requests read-only without exposing internal notes', async (statut, label) => {
    service.getMyPreinscription.mockResolvedValueOnce({ ...request, statut, note_interne: 'Confidentiel' } as Preinscription);
    render(<FormationPreinscription {...props} />);
    expect(await screen.findByText(label)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Retirer ma demande' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Envoyer ma préinscription' })).not.toBeInTheDocument();
    expect(screen.queryByText('Confidentiel')).not.toBeInTheDocument();
    if (statut === 'traitee') expect(screen.getByText('Une demande traitée ne signifie pas une admission confirmée.')).toBeInTheDocument();
  });

  it('reloads the server state after a withdrawal conflict and blocks further withdrawal', async () => {
    const user = userEvent.setup();
    service.getMyPreinscription.mockResolvedValueOnce(request).mockResolvedValueOnce({ ...request, statut: 'refusee' });
    service.withdrawPreinscription.mockRejectedValueOnce(new ApiClientError('Conflict', 409));
    render(<FormationPreinscription {...props} />);
    await user.click(await screen.findByRole('button', { name: 'Retirer ma demande' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Votre demande ne peut plus être retirée');
    expect(await screen.findByText('Demande refusée')).toBeInTheDocument();
    expect(service.getMyPreinscription).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('button', { name: 'Retirer ma demande' })).not.toBeInTheDocument();
  });

  it('preserves the duplicate message and reconciles a stale empty state', async () => {
    const user = userEvent.setup();
    service.getMyPreinscription.mockResolvedValueOnce(null).mockResolvedValueOnce(request);
    service.preinscrire.mockRejectedValueOnce(new ApiClientError('Already exists', 409));
    render(<FormationPreinscription {...props} />);
    await user.click(await screen.findByRole('button', { name: 'Envoyer ma préinscription' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Vous avez déjà envoyé une demande pour cette formation.');
    expect(await screen.findByText('Demande déjà envoyée')).toBeInTheDocument();
  });

  it.each([401, 403, 404, 422])('handles a %s load failure without flashing the form', async (status) => {
    const user = userEvent.setup();
    service.getMyPreinscription.mockRejectedValueOnce(new ApiClientError('Backend error', status));
    render(<FormationPreinscription {...props} />);
    expect(await screen.findByRole('alert')).not.toHaveTextContent('Backend error');
    expect(screen.queryByLabelText('Email', { exact: true })).not.toBeInTheDocument();
    if (status === 401) {
      await user.click(screen.getByRole('button', { name: 'Se reconnecter' }));
      expect(onLogin).toHaveBeenCalledOnce();
    } else {
      await user.click(screen.getByRole('button', { name: 'Réessayer le chargement de ma demande' }));
      expect(await screen.findByLabelText('Email', { exact: true })).toHaveValue(member.email);
    }
  });

  it('disables repeated withdrawals and discards a late mutation when the account changes', async () => {
    const user = userEvent.setup();
    service.getMyPreinscription.mockResolvedValueOnce(request);
    const { rerender } = render(<FormationPreinscription key="first" {...props} />);
    let resolve!: (data: Preinscription) => void;
    service.withdrawPreinscription.mockReturnValueOnce(new Promise((done) => { resolve = done; }));
    await user.click(await screen.findByRole('button', { name: 'Retirer ma demande' }));
    expect(screen.getByRole('button', { name: 'Retrait…' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Retrait…' }));
    expect(service.withdrawPreinscription).toHaveBeenCalledOnce();
    rerender(<FormationPreinscription key="second" {...props} token="new-token" user={{ ...member, id_utilisateur: 20, email: 'other@example.com' }} />);
    await screen.findByLabelText('Email', { exact: true });
    await act(async () => resolve({ ...request, statut: 'retiree' }));
    expect(screen.getByLabelText('Email', { exact: true })).toHaveValue('other@example.com');
    expect(screen.queryByText('Votre demande a été retirée.')).not.toBeInTheDocument();
  });

  it('ignores a late read response from the preceding account', async () => {
    let resolve!: (data: Preinscription) => void;
    service.getMyPreinscription.mockReturnValueOnce(new Promise((done) => { resolve = done; }));
    const { rerender } = render(<FormationPreinscription key="first" {...props} />);
    rerender(<FormationPreinscription key="second" {...props} token="new-token" user={{ ...member, id_utilisateur: 20 }} />);
    await screen.findByRole('button', { name: 'Envoyer ma préinscription' });
    await act(async () => resolve({ ...request, statut: 'refusee' }));
    expect(screen.queryByText('Demande refusée')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Envoyer ma préinscription' })).toBeEnabled();
  });
});
