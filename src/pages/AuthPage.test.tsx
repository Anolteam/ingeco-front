import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authService } from '../services/authService';
import { AuthPage } from './AuthPage';

vi.mock('../services/authService', () => ({
  authService: {
    getOAuthProviders: vi.fn(),
    getOAuthAuthorizeUrl: vi.fn(),
  },
}));

const mockedAuthService = vi.mocked(authService);

describe('AuthPage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mockedAuthService.getOAuthProviders.mockResolvedValue([
      {
        id: 'google',
        label: 'Google',
        configured: false,
        required_env_vars: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'],
      },
      {
        id: 'indeed',
        label: 'Indeed',
        configured: false,
        required_env_vars: ['INDEED_CLIENT_ID', 'INDEED_CLIENT_SECRET'],
        availability_note: 'Requiert une application partenaire approuvée par Indeed Developer.',
      },
      {
        id: 'france_identite',
        label: 'France Identité',
        configured: false,
        required_env_vars: ['FRANCE_IDENTITE_CLIENT_ID', 'FRANCE_IDENTITE_CLIENT_SECRET'],
        availability_note: 'Requiert une habilitation FranceConnect / FranceConnect+ (DINUM).',
      },
      {
        id: 'linkedin',
        label: 'LinkedIn',
        configured: true,
        required_env_vars: ['LINKEDIN_CLIENT_ID', 'LINKEDIN_CLIENT_SECRET'],
      },
    ]);
  });

  const baseProps = {
    loading: false,
    error: null,
    successMessage: null,
    returnLabel: "Retour à l'accueil",
    theme: 'system' as const,
    resolvedTheme: 'light' as const,
    onCycleTheme: vi.fn(),
    onReturn: vi.fn(),
    onLogin: vi.fn().mockResolvedValue(undefined),
    onRegister: vi.fn().mockResolvedValue(undefined),
    onModeChange: vi.fn(),
  };

  it('submits login credentials and navigates back on return click', async () => {
    const user = userEvent.setup();
    render(<AuthPage {...baseProps} />);

    await user.type(screen.getByLabelText(/Email de connexion/i), 'amina@ingeco.fr');
    await user.type(screen.getByLabelText(/Mot de passe de connexion/i), 'StrongPass123!');
    await user.click(screen.getByRole('button', { name: 'Se connecter' }));

    expect(baseProps.onLogin).toHaveBeenCalledWith({
      email: 'amina@ingeco.fr',
      mot_de_passe: 'StrongPass123!',
    });

    await user.click(screen.getByRole('button', { name: "Retour à l'accueil" }));
    expect(baseProps.onReturn).toHaveBeenCalledTimes(1);
  });

  it('registers a new account and switches back to login view', async () => {
    const user = userEvent.setup();
    render(<AuthPage {...baseProps} />);

    await user.click(screen.getByRole('button', { name: 'Créer un compte' }));
    await user.type(screen.getByLabelText('Prénom', { exact: true }), 'Karim');
    await user.type(screen.getByLabelText('Nom', { exact: true }), 'Benali');
    await user.type(screen.getByLabelText(/Email d'inscription/i), 'karim@ingeco.fr');
    await user.type(screen.getByLabelText(/Mot de passe d'inscription/i), 'StrongPass123!');
    expect(screen.getByText(/Toute inscription crée un compte/i)).toBeInTheDocument();
    await user.click(screen.getByLabelText(/politique de confidentialité/i));
    await user.click(screen.getByRole('button', { name: "S'inscrire" }));

    expect(baseProps.onRegister).toHaveBeenCalledWith({
      prenom: 'Karim',
      nom: 'Benali',
      email: 'karim@ingeco.fr',
      mot_de_passe: 'StrongPass123!',
      type_profil: 'usager',
      consentement_rgpd: true,
    });
    expect(screen.getByRole('heading', { name: 'Connexion' })).toBeInTheDocument();

    expect(screen.getByRole('button', { name: 'Continuer avec Google' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continuer avec Indeed' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continuer avec France Identité' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continuer avec LinkedIn' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Continuer avec Google' }));
    expect(screen.getByText(/GOOGLE_CLIENT_ID/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Inscrivez-vous' }));
    expect(screen.getByRole('heading', { name: 'Créer un compte' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Se connecter' }));
    expect(screen.getByRole('heading', { name: 'Connexion' })).toBeInTheDocument();
  });

  it('redirects via configured OAuth provider with selected mode and role', async () => {
    const user = userEvent.setup();
    const onOAuthRedirect = vi.fn();
    const onOpenPrivacy = vi.fn();
    mockedAuthService.getOAuthAuthorizeUrl.mockResolvedValue({
      provider: 'linkedin',
      authorization_url: 'https://www.linkedin.com/oauth/v2/authorization?state=abc',
    });

    render(
      <AuthPage
        {...baseProps}
        onOAuthRedirect={onOAuthRedirect}
        onOpenPrivacy={onOpenPrivacy}
      />,
    );

    await waitFor(() => expect(mockedAuthService.getOAuthProviders).toHaveBeenCalledTimes(1));
    await user.click(screen.getByRole('button', { name: 'Consulter mes droits RGPD & cookies' }));
    expect(onOpenPrivacy).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: 'Continuer avec LinkedIn' }));

    await waitFor(() =>
      expect(onOAuthRedirect).toHaveBeenCalledWith(
        'https://www.linkedin.com/oauth/v2/authorization?state=abc',
      ),
    );
    expect(mockedAuthService.getOAuthAuthorizeUrl).toHaveBeenCalledWith('linkedin', {
      mode: 'login',
      typeProfil: 'usager',
      frontendOrigin: window.location.origin,
    });
  });
});
