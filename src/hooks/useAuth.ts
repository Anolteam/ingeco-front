import { useCallback, useEffect, useState } from 'react';
import { authService } from '../services/authService';
import type {
  ChangePasswordDTO,
  ForgotPasswordDTO,
  ForgotPasswordResponse,
  LoginCredentialsDTO,
  RegisterUserDTO,
  ResetPasswordDTO,
  UpdateUserDTO,
  UserRead,
} from '../types/auth';

const TOKEN_STORAGE_KEY = 'ingeco_access_token';

function readStoredToken(): string | null {
  try {
    return window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStoredToken(token: string | null): void {
  try {
    if (token === null) {
      window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    }
  } catch {
    // Ignore storage quota or restricted context errors
  }
}

export function useAuth() {
  const [token, setToken] = useState<string | null>(() => readStoredToken());
  const [user, setUser] = useState<UserRead | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!token || user !== null) {
      return;
    }

    let cancelled = false;

    const restoreSession = async () => {
      try {
        setLoading(true);
        const profile = await authService.getMe(token);
        if (!cancelled) {
          setUser(profile);
        }
      } catch {
        if (!cancelled) {
          writeStoredToken(null);
          setToken(null);
          setUser(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void restoreSession();

    return () => {
      cancelled = true;
    };
  }, [token, user]);

  const clearFeedback = useCallback(() => {
    setError(null);
    setSuccessMessage(null);
  }, []);

  const runAuthAction = useCallback(
    async <T>(action: () => Promise<T>, fallbackError: string): Promise<T> => {
      try {
        setLoading(true);
        setError(null);
        setSuccessMessage(null);
        return await action();
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : fallbackError;
        setError(msg);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const requireToken = useCallback((): string => {
    if (!token) {
      throw new Error('Authentification requise');
    }
    return token;
  }, [token]);

  const login = useCallback(
    (credentials: LoginCredentialsDTO): Promise<UserRead> =>
      runAuthAction(async () => {
        const result = await authService.login(credentials);
        writeStoredToken(result.access_token);
        setToken(result.access_token);
        setUser(result.user);
        setSuccessMessage(`Bienvenue ${result.user.prenom} ${result.user.nom}`);
        return result.user;
      }, 'Échec de la connexion'),
    [runAuthAction],
  );

  const register = useCallback(
    (data: RegisterUserDTO): Promise<UserRead> =>
      runAuthAction(async () => {
        const created = await authService.register(data);
        setSuccessMessage('Compte créé avec succès. Vous pouvez maintenant vous connecter.');
        return created;
      }, "Échec de l'inscription"),
    [runAuthAction],
  );

  const updateProfile = useCallback(
    (dto: UpdateUserDTO): Promise<UserRead> =>
      runAuthAction(async () => {
        const updated = await authService.updateMe(requireToken(), dto);
        setUser(updated);
        setSuccessMessage('Profil mis à jour avec succès.');
        return updated;
      }, 'Échec de la mise à jour du profil'),
    [requireToken, runAuthAction],
  );

  const deleteAccount = useCallback(
    (): Promise<void> =>
      runAuthAction(async () => {
        await authService.deleteMe(requireToken());
        writeStoredToken(null);
        setToken(null);
        setUser(null);
        setSuccessMessage('Compte supprimé avec succès.');
      }, 'Échec de la suppression du compte'),
    [requireToken, runAuthAction],
  );

  const changePassword = useCallback(
    (dto: ChangePasswordDTO): Promise<void> =>
      runAuthAction(async () => {
        await authService.changePassword(requireToken(), dto);
        setSuccessMessage('Mot de passe modifié avec succès.');
      }, 'Échec du changement de mot de passe'),
    [requireToken, runAuthAction],
  );

  const forgotPassword = useCallback(
    (dto: ForgotPasswordDTO): Promise<ForgotPasswordResponse> =>
      runAuthAction(async () => {
        const result = await authService.forgotPassword(dto);
        setSuccessMessage(
          result.message ||
            'Si un compte existe pour cet email, un jeton de réinitialisation a été généré.',
        );
        return result;
      }, 'Échec de la demande de réinitialisation'),
    [runAuthAction],
  );

  const resetPassword = useCallback(
    (dto: ResetPasswordDTO): Promise<void> =>
      runAuthAction(async () => {
        await authService.resetPassword(dto);
        setSuccessMessage(
          'Mot de passe réinitialisé avec succès. Vous pouvez maintenant vous connecter.',
        );
      }, 'Échec de la réinitialisation du mot de passe'),
    [runAuthAction],
  );

  const logout = useCallback(() => {
    writeStoredToken(null);
    setToken(null);
    setUser(null);
    setError(null);
    setSuccessMessage(null);
  }, []);

  return {
    user,
    token,
    loading,
    error,
    successMessage,
    login,
    register,
    updateProfile,
    deleteAccount,
    changePassword,
    forgotPassword,
    resetPassword,
    logout,
    clearFeedback,
  };
}
