import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from './apiClient';
import { authService } from './authService';
import type { TokenResponse, UserRead } from '../types/auth';

vi.mock('./apiClient', () => ({ apiClient: vi.fn() }));

const sampleUser: UserRead = {
  id_utilisateur: 1,
  nom: 'Benali',
  prenom: 'Karim',
  email: 'karim.benali@example.com',
  telephone: '0600000001',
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
});
