import { useCallback, useEffect, useState } from 'react';
import { authService } from '../services/authService';
import type { LoginCredentialsDTO, RegisterUserDTO, UserRead } from '../types/auth';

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
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const oauthCode = params.get('oauth_code');
    const oauthError = params.get('oauth_error');
    const oauthProvider = params.get('oauth_provider');

    if (!oauthCode && !oauthError) return;

    params.delete('oauth_code');
    params.delete('oauth_error');
    params.delete('oauth_provider');
    const cleanedSearch = params.toString();
    const nextUrl = `${window.location.pathname}${cleanedSearch ? `?${cleanedSearch}` : ''}${window.location.hash}`;
    window.history.replaceState({}, document.title, nextUrl);

    if (oauthError) {
      const providerPrefix = oauthProvider ? `${oauthProvider} : ` : '';
      setError(`${providerPrefix}${oauthError}`);
      return;
    }

    if (!oauthCode) return;

    let cancelled = false;
    const completeOAuth = async () => {
      try {
        setLoading(true);
        setError(null);
        const result = await authService.exchangeOAuthCode(oauthCode);
        if (!cancelled) {
          writeStoredToken(result.access_token);
          setToken(result.access_token);
          setUser(result.user);
          setSuccessMessage(`Bienvenue ${result.user.prenom} ${result.user.nom}`);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Impossible de finaliser la connexion externe.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void completeOAuth();

    return () => {
      cancelled = true;
    };
  }, []);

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

  const login = useCallback(async (credentials: LoginCredentialsDTO): Promise<UserRead> => {
    try {
      setLoading(true);
      setError(null);
      setSuccessMessage(null);
      const result = await authService.login(credentials);
      writeStoredToken(result.access_token);
      setToken(result.access_token);
      setUser(result.user);
      setSuccessMessage(`Bienvenue ${result.user.prenom} ${result.user.nom}`);
      return result.user;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Échec de la connexion';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const register = useCallback(async (data: RegisterUserDTO): Promise<UserRead> => {
    try {
      setLoading(true);
      setError(null);
      setSuccessMessage(null);
      const created = await authService.register(data);
      setSuccessMessage('Compte créé avec succès. Vous pouvez maintenant vous connecter.');
      return created;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Échec de l'inscription";
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    writeStoredToken(null);
    setToken(null);
    setUser(null);
    setError(null);
    setSuccessMessage(null);
  }, []);

  const updateUserProfileState = useCallback((updated: UserRead) => {
    setUser(updated);
  }, []);

  return {
    user,
    token,
    loading,
    error,
    successMessage,
    login,
    register,
    logout,
    updateUserProfileState,
    clearFeedback,
  };
}
