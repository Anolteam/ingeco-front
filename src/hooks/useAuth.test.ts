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
    updateMe: vi.fn(),
    deleteMe: vi.fn(),
    changePassword: vi.fn(),
    forgotPassword: vi.fn(),
    resetPassword: vi.fn(),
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

  it('updateProfile updates user and handles errors and missing token', async () => {
    const { result: unauthResult } = renderHook(() => useAuth());

    await act(async () => {
      await expect(
        unauthResult.current.updateProfile({ commune_residence: 'Bobigny' }),
      ).rejects.toThrow('Authentification requise');
    });
    expect(unauthResult.current.error).toBe('Authentification requise');

    window.sessionStorage.setItem('ingeco_access_token', 'jwt-token');
    service.getMe.mockResolvedValue(sampleUser);
    const updatedUser: UserRead = { ...sampleUser, commune_residence: 'Bobigny' };
    service.updateMe.mockResolvedValue(updatedUser);

    const { result } = renderHook(() => useAuth());
    await waitFor(() => expect(result.current.user).toEqual(sampleUser));

    await act(async () => {
      const returned = await result.current.updateProfile({ commune_residence: 'Bobigny' });
      expect(returned).toEqual(updatedUser);
    });

    expect(service.updateMe).toHaveBeenCalledWith('jwt-token', {
      commune_residence: 'Bobigny',
    });
    expect(result.current.user).toEqual(updatedUser);
    expect(result.current.successMessage).toBe('Profil mis à jour avec succès.');

    service.updateMe.mockRejectedValueOnce(new Error('Validation error'));
    await act(async () => {
      await expect(result.current.updateProfile({ nom: 'X' })).rejects.toThrow('Validation error');
    });
    expect(result.current.error).toBe('Validation error');

    service.updateMe.mockRejectedValueOnce('unknown');
    await act(async () => {
      await expect(result.current.updateProfile({ nom: 'X' })).rejects.toBe('unknown');
    });
    expect(result.current.error).toBe('Échec de la mise à jour du profil');
  });

  it('deleteAccount deletes account, clears session, and handles errors', async () => {
    const { result: unauthResult } = renderHook(() => useAuth());
    await act(async () => {
      await expect(unauthResult.current.deleteAccount()).rejects.toThrow(
        'Authentification requise',
      );
    });

    window.sessionStorage.setItem('ingeco_access_token', 'jwt-token');
    service.getMe.mockResolvedValue(sampleUser);
    service.deleteMe.mockRejectedValueOnce(new Error('Deletion denied'));

    const { result } = renderHook(() => useAuth());
    await waitFor(() => expect(result.current.user).toEqual(sampleUser));

    await act(async () => {
      await expect(result.current.deleteAccount()).rejects.toThrow('Deletion denied');
    });
    expect(result.current.error).toBe('Deletion denied');
    expect(result.current.token).toBe('jwt-token');

    service.deleteMe.mockRejectedValueOnce('unknown');
    await act(async () => {
      await expect(result.current.deleteAccount()).rejects.toBe('unknown');
    });
    expect(result.current.error).toBe('Échec de la suppression du compte');

    service.deleteMe.mockResolvedValueOnce(undefined);
    await act(async () => {
      await result.current.deleteAccount();
    });

    expect(service.deleteMe).toHaveBeenCalledWith('jwt-token');
    expect(result.current.token).toBeNull();
    expect(result.current.user).toBeNull();
    expect(window.sessionStorage.getItem('ingeco_access_token')).toBeNull();
    expect(result.current.successMessage).toBe('Compte supprimé avec succès.');
  });

  it('changePassword sends request when authenticated and captures errors', async () => {
    const { result: unauthResult } = renderHook(() => useAuth());
    await act(async () => {
      await expect(
        unauthResult.current.changePassword({
          current_password: 'old',
          new_password: 'NewPassword123!',
        }),
      ).rejects.toThrow('Authentification requise');
    });

    window.sessionStorage.setItem('ingeco_access_token', 'jwt-token');
    service.getMe.mockResolvedValue(sampleUser);
    service.changePassword.mockResolvedValueOnce(undefined);

    const { result } = renderHook(() => useAuth());
    await waitFor(() => expect(result.current.user).toEqual(sampleUser));

    await act(async () => {
      await result.current.changePassword({
        current_password: 'OldPassword1!',
        new_password: 'NewPassword2!',
      });
    });

    expect(service.changePassword).toHaveBeenCalledWith('jwt-token', {
      current_password: 'OldPassword1!',
      new_password: 'NewPassword2!',
    });
    expect(result.current.successMessage).toBe('Mot de passe modifié avec succès.');

    service.changePassword.mockRejectedValueOnce(new Error('Current password is incorrect'));
    await act(async () => {
      await expect(
        result.current.changePassword({ current_password: 'wrong', new_password: 'NewPassword2!' }),
      ).rejects.toThrow('Current password is incorrect');
    });
    expect(result.current.error).toBe('Current password is incorrect');

    service.changePassword.mockRejectedValueOnce('unknown');
    await act(async () => {
      await expect(
        result.current.changePassword({ current_password: 'wrong', new_password: 'NewPassword2!' }),
      ).rejects.toBe('unknown');
    });
    expect(result.current.error).toBe('Échec du changement de mot de passe');
  });

  it('forgotPassword returns response with reset_token and handles errors', async () => {
    service.forgotPassword.mockResolvedValueOnce({
      message: 'Un jeton a été généré.',
      reset_token: 'reset-token-123456789012345',
    });

    const { result } = renderHook(() => useAuth());

    await act(async () => {
      const res = await result.current.forgotPassword({ email: 'karim.benali@example.com' });
      expect(res.reset_token).toBe('reset-token-123456789012345');
    });
    expect(result.current.successMessage).toBe('Un jeton a été généré.');

    service.forgotPassword.mockResolvedValueOnce({ message: '', reset_token: null });
    await act(async () => {
      await result.current.forgotPassword({ email: 'karim.benali@example.com' });
    });
    expect(result.current.successMessage).toContain('jeton de réinitialisation');

    service.forgotPassword.mockRejectedValueOnce(new Error('Network error'));
    await act(async () => {
      await expect(
        result.current.forgotPassword({ email: 'karim.benali@example.com' }),
      ).rejects.toThrow('Network error');
    });
    expect(result.current.error).toBe('Network error');

    service.forgotPassword.mockRejectedValueOnce('unknown');
    await act(async () => {
      await expect(
        result.current.forgotPassword({ email: 'karim.benali@example.com' }),
      ).rejects.toBe('unknown');
    });
    expect(result.current.error).toBe('Échec de la demande de réinitialisation');
  });

  it('resetPassword resets password and handles errors', async () => {
    service.resetPassword.mockResolvedValueOnce(undefined);

    const { result } = renderHook(() => useAuth());

    await act(async () => {
      await result.current.resetPassword({
        token: 'reset-token-123456789012345',
        new_password: 'NewStrongPassword123!',
      });
    });

    expect(service.resetPassword).toHaveBeenCalledWith({
      token: 'reset-token-123456789012345',
      new_password: 'NewStrongPassword123!',
    });
    expect(result.current.successMessage).toContain('Mot de passe réinitialisé avec succès');

    service.resetPassword.mockRejectedValueOnce(new Error('Invalid or expired token'));
    await act(async () => {
      await expect(
        result.current.resetPassword({ token: 'bad', new_password: 'NewStrongPassword123!' }),
      ).rejects.toThrow('Invalid or expired token');
    });
    expect(result.current.error).toBe('Invalid or expired token');

    service.resetPassword.mockRejectedValueOnce('unknown');
    await act(async () => {
      await expect(
        result.current.resetPassword({ token: 'bad', new_password: 'NewStrongPassword123!' }),
      ).rejects.toBe('unknown');
    });
    expect(result.current.error).toBe('Échec de la réinitialisation du mot de passe');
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
});
