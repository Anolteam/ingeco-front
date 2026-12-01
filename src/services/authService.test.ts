import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from './apiClient';
import { authService } from './authService';
import type {
  ForgotPasswordResponse,
  TokenResponse,
  UpdateUserDTO,
  UserRead,
} from '../types/auth';

vi.mock('./apiClient', () => ({ apiClient: vi.fn() }));

const sampleUser: UserRead = {
  id_utilisateur: 1,
  nom: 'Benali',
  prenom: 'Karim',
  email: 'karim.benali@example.com',
  telephone: '0600000001',
  date_naissance: '1995-04-12',
  commune_residence: 'Bobigny',
  statut: 'habitant',
  centres_interet: 'Emploi, Numérique',
  type_profil: 'usager',
  date_creation: '2026-11-16',
  usager_profile: { statut_prioritaire: false, besoin_pmr: false },
  chauffeur_profile: null,
};

const sampleToken: TokenResponse = {
  access_token: 'jwt-sample-token',
  token_type: 'bearer',
  expires_in: 1800,
  user: sampleUser,
};

const mockedClient = vi.mocked(apiClient);

describe('authService', () => {
  beforeEach(() => {
    mockedClient.mockReset();
  });

  it('register posts user payload and returns UserRead', async () => {
    mockedClient.mockResolvedValue({ success: true, data: sampleUser });

    const payload = {
      nom: 'Benali',
      prenom: 'Karim',
      email: 'karim.benali@example.com',
      mot_de_passe: 'StrongPass123!',
      type_profil: 'usager' as const,
      consentement_rgpd: true,
    };

    await expect(authService.register(payload)).resolves.toEqual(sampleUser);
    expect(mockedClient).toHaveBeenCalledWith('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  });

  it('login posts credentials and returns TokenResponse', async () => {
    mockedClient.mockResolvedValue({ success: true, data: sampleToken });

    const credentials = {
      email: 'karim.benali@example.com',
      mot_de_passe: 'StrongPass123!',
    };

    await expect(authService.login(credentials)).resolves.toEqual(sampleToken);
    expect(mockedClient).toHaveBeenCalledWith('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  });

  it('getMe sends Bearer authorization header and returns UserRead', async () => {
    mockedClient.mockResolvedValue({ success: true, data: sampleUser });

    await expect(authService.getMe('jwt-sample-token')).resolves.toEqual(sampleUser);
    expect(mockedClient).toHaveBeenCalledWith('/auth/me', {
      headers: { Authorization: 'Bearer jwt-sample-token' },
    });
  });

  it('updateMe sends PATCH with Bearer header and returns updated UserRead', async () => {
    const updatedUser: UserRead = {
      ...sampleUser,
      commune_residence: 'Saint-Denis',
      statut: 'demandeur_emploi',
    };
    mockedClient.mockResolvedValue({ success: true, data: updatedUser });

    const dto: UpdateUserDTO = {
      commune_residence: 'Saint-Denis',
      statut: 'demandeur_emploi',
      usager_profile: { statut_prioritaire: true, besoin_pmr: false },
    };

    await expect(authService.updateMe('jwt-sample-token', dto)).resolves.toEqual(updatedUser);
    expect(mockedClient).toHaveBeenCalledWith('/auth/me', {
      method: 'PATCH',
      headers: { Authorization: 'Bearer jwt-sample-token' },
      body: JSON.stringify(dto),
    });
  });

  it('updateMe omits null nom/prenom and null specialization profiles while keeping nullable fields', async () => {
    mockedClient.mockResolvedValue({ success: true, data: sampleUser });

    const unsafeDto = {
      nom: null,
      prenom: null,
      telephone: null,
      commune_residence: 'Montreuil',
      usager_profile: { statut_prioritaire: false, besoin_pmr: true },
      chauffeur_profile: null,
    } as unknown as UpdateUserDTO;

    await authService.updateMe('jwt-sample-token', unsafeDto);

    expect(mockedClient).toHaveBeenLastCalledWith('/auth/me', {
      method: 'PATCH',
      headers: { Authorization: 'Bearer jwt-sample-token' },
      body: JSON.stringify({
        telephone: null,
        commune_residence: 'Montreuil',
        usager_profile: { statut_prioritaire: false, besoin_pmr: true },
      }),
    });

    await authService.updateMe('jwt-sample-token', {
      usager_profile: null,
      chauffeur_profile: {
        num_permis: '930001',
        en_insertion: true,
        statut_activite: 'actif',
      },
    });

    expect(mockedClient).toHaveBeenLastCalledWith('/auth/me', {
      method: 'PATCH',
      headers: { Authorization: 'Bearer jwt-sample-token' },
      body: JSON.stringify({
        chauffeur_profile: {
          num_permis: '930001',
          en_insertion: true,
          statut_activite: 'actif',
        },
      }),
    });
  });

  it('updateMe throws when both usager_profile and chauffeur_profile are provided', async () => {
    const conflictingDto: UpdateUserDTO = {
      usager_profile: { statut_prioritaire: false, besoin_pmr: false },
      chauffeur_profile: {
        num_permis: '123456',
        en_insertion: true,
        statut_activite: 'actif',
      },
    };

    await expect(authService.updateMe('jwt-sample-token', conflictingDto)).rejects.toThrow(
      /usager_profile.*chauffeur_profile/,
    );
    expect(mockedClient).not.toHaveBeenCalled();
  });

  it('deleteMe sends DELETE with Bearer header', async () => {
    mockedClient.mockResolvedValue({ success: true, data: null });

    await expect(authService.deleteMe('jwt-sample-token')).resolves.toBeUndefined();
    expect(mockedClient).toHaveBeenCalledWith('/auth/me', {
      method: 'DELETE',
      headers: { Authorization: 'Bearer jwt-sample-token' },
    });
  });

  it('changePassword sends POST with Bearer header and password DTO', async () => {
    mockedClient.mockResolvedValue({ success: true, data: null });

    const dto = { current_password: 'OldPassword1!', new_password: 'NewPassword2!' };

    await expect(authService.changePassword('jwt-sample-token', dto)).resolves.toBeUndefined();
    expect(mockedClient).toHaveBeenCalledWith('/auth/change-password', {
      method: 'POST',
      headers: { Authorization: 'Bearer jwt-sample-token' },
      body: JSON.stringify(dto),
    });
  });

  it('forgotPassword posts email and returns ForgotPasswordResponse', async () => {
    const response: ForgotPasswordResponse = {
      message: 'If an account exists for this email, a reset token has been generated.',
      reset_token: 'reset-token-123456789012345',
    };
    mockedClient.mockResolvedValue({ success: true, data: response });

    await expect(
      authService.forgotPassword({ email: 'karim.benali@example.com' }),
    ).resolves.toEqual(response);
    expect(mockedClient).toHaveBeenCalledWith('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email: 'karim.benali@example.com' }),
    });
  });

  it('resetPassword posts token and new password', async () => {
    mockedClient.mockResolvedValue({ success: true, data: null });

    const dto = {
      token: 'reset-token-123456789012345',
      new_password: 'NewStrongPassword123!',
    };

    await expect(authService.resetPassword(dto)).resolves.toBeUndefined();
    expect(mockedClient).toHaveBeenCalledWith('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(dto),
    });
  });
});
