import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authService } from '../services/authService';
import type { UserRead } from '../types/auth';
import { useAuth } from './useAuth';

vi.mock('../services/authService', () => ({
  authService: {
    register: vi.fn(),
    login: vi.fn(),
    getMe: vi.fn(),
    getOAuthProviders: vi.fn(),
    getOAuthAuthorizeUrl: vi.fn(),
    exchangeOAuthCode: vi.fn(),
  },
}));

const service = vi.mocked(authService);

const sampleUser: UserRead = {
  id_utilisateur: 1,
  nom: 'Benali',
  prenom: 'Karim',
  email: 'karim.benali@example.com',
  type_profil: 'usager',
  date_creation: '2026-11-16',
};

describe('useAuth', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    window.sessionStorage.clear();
    window.history.replaceState({}, '', '/');
  });

  it('starts unauthenticated when sessionStorage has no token', () => {
    const { result } = renderHook(() => useAuth());

    expect(result.current.user).toBeNull();
    expect(result.current.token).toBeNull();
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('restores session from sessionStorage token via getMe', async () => {
    window.sessionStorage.setItem('ingeco_access_token', 'stored-jwt');
    service.getMe.mockResolvedValue(sampleUser);

    const { result } = renderHook(() => useAuth());

    await waitFor(() => expect(result.current.user).toEqual(sampleUser));
    expect(service.getMe).toHaveBeenCalledWith('stored-jwt');
    expect(result.current.token).toBe('stored-jwt');
  });

  it('clears stored token when session restoration fails', async () => {
    window.sessionStorage.setItem('ingeco_access_token', 'expired-jwt');
    service.getMe.mockRejectedValue(new Error('Unauthorized'));

    const { result } = renderHook(() => useAuth());

    await waitFor(() => expect(result.current.token).toBeNull());
    expect(result.current.user).toBeNull();
    expect(window.sessionStorage.getItem('ingeco_access_token')).toBeNull();
  });

  it('login stores token, updates user, and sets successMessage', async () => {
    service.login.mockResolvedValue({
      access_token: 'new-jwt',
      token_type: 'bearer',
      expires_in: 1800,
      user: sampleUser,
    });

    const { result } = renderHook(() => useAuth());

    await act(async () => {
      await result.current.login({
        email: 'karim.benali@example.com',
        mot_de_passe: 'StrongPass123!',
      });
    });

    expect(result.current.user).toEqual(sampleUser);
    expect(result.current.token).toBe('new-jwt');
    expect(window.sessionStorage.getItem('ingeco_access_token')).toBe('new-jwt');
    expect(result.current.successMessage).toContain('Karim Benali');
  });

  it('login stores error and rethrows on failure', async () => {
    service.login.mockRejectedValue(new Error('Invalid email or password'));

    const { result } = renderHook(() => useAuth());

    await act(async () => {
      await expect(
        result.current.login({ email: 'a@b.fr', mot_de_passe: 'wrong' }),
      ).rejects.toThrow('Invalid email or password');
    });

    expect(result.current.error).toBe('Invalid email or password');
  });

  it('login uses default message for non-Error failures', async () => {
    service.login.mockRejectedValue('unknown');

    const { result } = renderHook(() => useAuth());

    await act(async () => {
      await expect(
        result.current.login({ email: 'a@b.fr', mot_de_passe: 'wrong' }),
      ).rejects.toBe('unknown');
    });

    expect(result.current.error).toBe('Échec de la connexion');
  });

  it('register creates account and sets confirmation message', async () => {
    service.register.mockResolvedValue(sampleUser);

    const { result } = renderHook(() => useAuth());

    await act(async () => {
      const created = await result.current.register({
        nom: 'Benali',
        prenom: 'Karim',
        email: 'karim.benali@example.com',
        mot_de_passe: 'StrongPass123!',
        type_profil: 'usager',
        consentement_rgpd: true,
      });
      expect(created).toEqual(sampleUser);
    });

    expect(result.current.successMessage).toContain('Compte créé avec succès');
  });

  it('register stores error and rethrows on failure', async () => {
    service.register.mockRejectedValue(new Error('Email already registered'));

    const { result } = renderHook(() => useAuth());

    await act(async () => {
      await expect(
        result.current.register({
          nom: 'Benali',
          prenom: 'Karim',
          email: 'karim.benali@example.com',
          mot_de_passe: 'StrongPass123!',
          consentement_rgpd: true,
        }),
      ).rejects.toThrow('Email already registered');
    });

    expect(result.current.error).toBe('Email already registered');
  });

  it('logout and clearFeedback reset state', async () => {
    service.login.mockResolvedValue({
      access_token: 'new-jwt',
      token_type: 'bearer',
      expires_in: 1800,
      user: sampleUser,
    });

    const { result } = renderHook(() => useAuth());

    await act(async () => {
      await result.current.login({
        email: 'karim.benali@example.com',
        mot_de_passe: 'StrongPass123!',
      });
    });

    act(() => {
      result.current.clearFeedback();
    });
    expect(result.current.successMessage).toBeNull();

    act(() => {
      result.current.logout();
    });
    expect(result.current.user).toBeNull();
    expect(result.current.token).toBeNull();
    expect(window.sessionStorage.getItem('ingeco_access_token')).toBeNull();
  });

  it('completes OAuth callback by exchanging oauth_code and cleaning URL', async () => {
    window.history.replaceState({}, '', '/?oauth_code=one-time-jwt&oauth_provider=google');
    service.exchangeOAuthCode.mockResolvedValue({
      access_token: 'oauth-session-jwt',
      token_type: 'bearer',
      expires_in: 1800,
      user: sampleUser,
    });

    const { result } = renderHook(() => useAuth());

    await waitFor(() => expect(result.current.user).toEqual(sampleUser));
    expect(service.exchangeOAuthCode).toHaveBeenCalledWith('one-time-jwt');
    expect(result.current.token).toBe('oauth-session-jwt');
    expect(window.location.search).toBe('');
  });

  it('surfaces OAuth callback error from URL and cleans query parameters', async () => {
    window.history.replaceState({}, '', '/?oauth_error=access_denied&oauth_provider=linkedin');

    const { result } = renderHook(() => useAuth());

    await waitFor(() => expect(result.current.error).toBe('linkedin : access_denied'));
    expect(window.location.search).toBe('');
  });
});
