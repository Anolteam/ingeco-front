import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AuthPage } from './AuthPage';

describe('AuthPage', () => {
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
    await user.selectOptions(screen.getByLabelText('Type de profil'), 'chauffeur');
    await user.click(screen.getByLabelText(/politique de confidentialité/i));
    await user.click(screen.getByRole('button', { name: "S'inscrire" }));

    expect(baseProps.onRegister).toHaveBeenCalledWith({
      prenom: 'Karim',
      nom: 'Benali',
      email: 'karim@ingeco.fr',
      mot_de_passe: 'StrongPass123!',
      type_profil: 'chauffeur',
      consentement_rgpd: true,
    });
    expect(screen.getByRole('heading', { name: 'Connexion' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Inscrivez-vous' }));
    expect(screen.getByRole('heading', { name: 'Créer un compte' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Se connecter' }));
    expect(screen.getByRole('heading', { name: 'Connexion' })).toBeInTheDocument();
  });
});
