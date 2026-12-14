import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authService } from '../services/authService';
import { mockUsagerUser } from '../test/mobiliteFixtures';
import { PrivacyPage } from './PrivacyPage';

vi.mock('../services/authService', () => ({
  authService: {
    exportMyData: vi.fn(),
    updateMe: vi.fn(),
    deleteMe: vi.fn(),
  },
}));

const mockedAuthService = vi.mocked(authService);

describe('PrivacyPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => 'blob:mock-rgpd'),
      revokeObjectURL: vi.fn(),
    });
  });

  it('saves cookie preferences and prompts auth when unauthenticated', async () => {
    const user = userEvent.setup();
    const onSavePreferences = vi.fn();
    const onClearLocation = vi.fn();
    const onOpenAuth = vi.fn();

    render(
      <PrivacyPage
        user={null}
        token={null}
        consent={{
          version: '1.0',
          decided: false,
          decidedAt: null,
          essential: true,
          geolocation: false,
          externalMaps: false,
        }}
        onSavePreferences={onSavePreferences}
        onClearLocation={onClearLocation}
        onBack={vi.fn()}
        onOpenAuth={onOpenAuth}
      />,
    );

    await user.click(screen.getByLabelText(/Cartographie & calcul d'itinéraire tiers/i));
    await user.click(screen.getByRole('button', { name: 'Enregistrer mes préférences' }));
    expect(onSavePreferences).toHaveBeenCalledWith({
      geolocation: false,
      externalMaps: true,
    });
    expect(onClearLocation).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Se connecter' }));
    expect(onOpenAuth).toHaveBeenCalledTimes(1);
  });

  it('handles RGPD export, profile rectification, and account deletion when authenticated', async () => {
    const user = userEvent.setup();
    const onUserUpdated = vi.fn();
    const onAccountDeleted = vi.fn();
    const onClearLocation = vi.fn();
    mockedAuthService.exportMyData.mockResolvedValue({
      exported_at: '2026-12-13T18:00:00Z',
      legal_basis_notice: 'Art. 15 & 20',
      profile: mockUsagerUser,
      demarches: [],
      favoris: [],
      role_requests: [],
      points_proposes: [],
      live_tracking_policy: '15 min max RAM',
    });
    mockedAuthService.updateMe.mockResolvedValue({
      ...mockUsagerUser,
      prenom: 'Karim-Updated',
    });
    mockedAuthService.deleteMe.mockResolvedValue(undefined);

    render(
      <PrivacyPage
        user={mockUsagerUser}
        token="jwt-usager"
        consent={{
          version: '1.0',
          decided: true,
          decidedAt: '2026-12-13T18:00:00Z',
          essential: true,
          geolocation: true,
          externalMaps: true,
        }}
        onSavePreferences={vi.fn()}
        onClearLocation={onClearLocation}
        onBack={vi.fn()}
        onOpenAuth={vi.fn()}
        onUserUpdated={onUserUpdated}
        onAccountDeleted={onAccountDeleted}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Télécharger mes données (JSON)' }));
    await waitFor(() => expect(mockedAuthService.exportMyData).toHaveBeenCalledWith('jwt-usager'));

    const prenomInput = screen.getByLabelText('Prénom');
    await user.clear(prenomInput);
    await user.type(prenomInput, 'Karim-Updated');
    await user.type(screen.getByLabelText('Téléphone'), '0600000000');
    await user.click(screen.getByRole('button', { name: 'Enregistrer la rectification' }));
    await waitFor(() =>
      expect(mockedAuthService.updateMe).toHaveBeenCalledWith('jwt-usager', {
        prenom: 'Karim-Updated',
        nom: mockUsagerUser.nom,
        telephone: '0600000000',
      }),
    );
    expect(onUserUpdated).toHaveBeenCalledWith(
      expect.objectContaining({ prenom: 'Karim-Updated' }),
    );
    await user.click(screen.getByRole('button', { name: 'Fermer' }));

    await user.click(screen.getByRole('button', { name: 'Retour' }));
    await user.click(screen.getByRole('button', { name: 'Supprimer mon compte' }));
    await user.click(screen.getByRole('button', { name: 'Annuler' }));
    await user.click(screen.getByRole('button', { name: 'Supprimer mon compte' }));
    await user.click(screen.getByRole('button', { name: 'Confirmer la suppression définitive' }));
    await waitFor(() => expect(mockedAuthService.deleteMe).toHaveBeenCalledWith('jwt-usager'));
    expect(onAccountDeleted).toHaveBeenCalledTimes(1);
  });
});
