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

  it('fetches OAuth providers, builds authorization URL, and exchanges code', async () => {
    const providers = [
      {
        id: 'google',
        label: 'Google',
        configured: true,
        required_env_vars: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'],
      },
    ];
    mockedClient.mockResolvedValueOnce({ success: true, data: providers });
    await expect(authService.getOAuthProviders()).resolves.toEqual(providers);
    expect(mockedClient).toHaveBeenCalledWith('/auth/oauth/providers');

    mockedClient.mockResolvedValueOnce({
      success: true,
      data: { provider: 'linkedin', authorization_url: 'https://www.linkedin.com/oauth/v2/authorization?x=1' },
    });
    const authRes = await authService.getOAuthAuthorizeUrl('linkedin', {
      mode: 'register',
      typeProfil: 'partenaire',
      frontendOrigin: 'http://localhost:5173',
    });
    expect(authRes.provider).toBe('linkedin');
    expect(mockedClient).toHaveBeenCalledWith(
      '/auth/oauth/linkedin/authorize?mode=register&type_profil=partenaire&frontend_origin=http%3A%2F%2Flocalhost%3A5173',
    );

    mockedClient.mockResolvedValueOnce({ success: true, data: sampleToken });
    await expect(authService.exchangeOAuthCode('code-123')).resolves.toEqual(sampleToken);
    expect(mockedClient).toHaveBeenCalledWith('/auth/oauth/exchange', {
      method: 'POST',
      body: JSON.stringify({ code: 'code-123' }),
    });
  });

  it('updates profile, deletes account, and exports RGPD data', async () => {
    mockedClient
      .mockResolvedValueOnce({ success: true, data: { ...sampleUser, prenom: 'Nadia' } })
      .mockResolvedValueOnce({ success: true, data: null })
      .mockResolvedValueOnce({
        success: true,
        data: {
          exported_at: '2026-12-13T18:00:00Z',
          legal_basis_notice: 'RGPD Art. 15',
          profile: sampleUser,
          demarches: [],
          favoris: [],
          role_requests: [],
          points_proposes: [],
          live_tracking_policy: '15 min max',
        },
      });

    const updated = await authService.updateMe('tok-u', { prenom: 'Nadia' });
    expect(updated.prenom).toBe('Nadia');
    expect(mockedClient).toHaveBeenNthCalledWith(
      1,
      '/auth/me',
      expect.objectContaining({ method: 'PATCH', headers: { Authorization: 'Bearer tok-u' } }),
    );

    await authService.deleteMe('tok-u');
    expect(mockedClient).toHaveBeenNthCalledWith(2, '/auth/me', {
      method: 'DELETE',
      headers: { Authorization: 'Bearer tok-u' },
    });

    const exported = await authService.exportMyData('tok-u');
    expect(exported.profile.email).toBe(sampleUser.email);
    expect(mockedClient).toHaveBeenNthCalledWith(3, '/auth/me/export', {
      headers: { Authorization: 'Bearer tok-u' },
    });
  });
});
