import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import AuthSwitch from './auth-switch';
import Demo from './demo';

describe('AuthSwitch', () => {
  it('renders Sign In mode by default without any emojis', () => {
    const { container } = render(<AuthSwitch />);

    expect(screen.getByRole('heading', { name: 'Connexion' })).toBeInTheDocument();
    expect(screen.getByLabelText('Email de connexion')).toBeInTheDocument();
    expect(screen.getByLabelText('Mot de passe de connexion')).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/[\u{1F300}-\u{1FAFF}]/u);
  });

  it('switches between Sign In and Sign Up panels', async () => {
    const onModeChange = vi.fn();
    const user = userEvent.setup();
    render(<AuthSwitch onModeChange={onModeChange} />);

    await user.click(screen.getByRole('button', { name: 'Créer un compte' }));
    expect(onModeChange).toHaveBeenCalledWith(true);

    await user.click(screen.getByRole('button', { name: 'Se connecter' }));
    expect(onModeChange).toHaveBeenCalledWith(false);
  });

  it('validates Sign In inputs before invoking onLogin', async () => {
    const onLogin = vi.fn();
    const user = userEvent.setup();
    render(<AuthSwitch onLogin={onLogin} />);

    await user.click(screen.getByRole('button', { name: 'Se connecter' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Veuillez saisir une adresse email valide.',
    );
    expect(onLogin).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Email de connexion'), 'user@example.com');
    await user.click(screen.getByRole('button', { name: 'Se connecter' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Veuillez saisir votre mot de passe.');
    expect(onLogin).not.toHaveBeenCalled();
  });

  it('submits Sign In form with normalized credentials', async () => {
    const onLogin = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(<AuthSwitch onLogin={onLogin} />);

    await user.type(screen.getByLabelText('Email de connexion'), '  Karim@Example.COM ');
    await user.type(screen.getByLabelText('Mot de passe de connexion'), 'StrongPass123!');
    await user.click(screen.getByRole('button', { name: 'Se connecter' }));

    await waitFor(() =>
      expect(onLogin).toHaveBeenCalledWith({
        email: 'karim@example.com',
        mot_de_passe: 'StrongPass123!',
      }),
    );
  });

  it('validates Sign Up inputs and submits registration DTO', async () => {
    const onRegister = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(<AuthSwitch defaultSignUp onRegister={onRegister} />);

    await user.click(screen.getByRole('button', { name: "S'inscrire" }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Veuillez renseigner votre prénom et votre nom.',
    );

    await user.type(screen.getByLabelText('Prénom'), 'Karim');
    await user.type(screen.getByLabelText('Nom'), 'Benali');
    await user.type(screen.getByLabelText("Email d'inscription"), 'bad-email');
    await user.click(screen.getByRole('button', { name: "S'inscrire" }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Veuillez saisir une adresse email valide.',
    );

    await user.clear(screen.getByLabelText("Email d'inscription"));
    await user.type(screen.getByLabelText("Email d'inscription"), 'karim@example.com');
    await user.type(screen.getByLabelText("Mot de passe d'inscription"), 'short');
    await user.click(screen.getByRole('button', { name: "S'inscrire" }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Le mot de passe doit contenir au moins 8 caractères.',
    );

    await user.clear(screen.getByLabelText("Mot de passe d'inscription"));
    await user.type(screen.getByLabelText("Mot de passe d'inscription"), 'StrongPass123!');
    expect(screen.queryByRole('option', { name: /Administrateur/i })).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Type de profil'), 'chauffeur');
    await user.click(screen.getByRole('button', { name: "S'inscrire" }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Vous devez accepter la politique de confidentialité (RGPD) pour créer un compte.',
    );
    expect(onRegister).not.toHaveBeenCalled();

    await user.click(screen.getByLabelText(/politique de confidentialité/i));
    await user.click(screen.getByRole('button', { name: "S'inscrire" }));

    await waitFor(() =>
      expect(onRegister).toHaveBeenCalledWith({
        prenom: 'Karim',
        nom: 'Benali',
        email: 'karim@example.com',
        mot_de_passe: 'StrongPass123!',
        type_profil: 'chauffeur',
        consentement_rgpd: true,
      }),
    );
  });

  it('triggers onOpenPrivacyPolicy from Sign Up RGPD button without toggling consent checkbox', async () => {
    const onOpenPrivacyPolicy = vi.fn();
    const user = userEvent.setup();
    render(<AuthSwitch defaultSignUp onOpenPrivacyPolicy={onOpenPrivacyPolicy} />);

    const checkbox = screen.getByRole('checkbox', { name: /politique de confidentialité/i });
    const privacyButton = screen.getByRole('button', {
      name: 'politique de confidentialité (RGPD)',
    });

    expect(privacyButton).toHaveAttribute('type', 'button');
    expect(checkbox).not.toBeChecked();

    await user.click(privacyButton);

    expect(onOpenPrivacyPolicy).toHaveBeenCalledTimes(1);
    expect(checkbox).not.toBeChecked();
  });

  it('validates and completes forgot/reset password flow with auto-filled reset_token', async () => {
    const onForgotPassword = vi.fn().mockResolvedValue({
      message: 'Un jeton a été généré.',
      reset_token: 'auto-reset-token-1234567890',
    });
    const onResetPassword = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();

    render(
      <AuthSwitch
        onForgotPassword={onForgotPassword}
        onResetPassword={onResetPassword}
      />,
    );

    const forgotBtn = screen.getByRole('button', { name: 'Mot de passe oublié ?' });
    expect(forgotBtn).toHaveAttribute('type', 'button');
    await user.click(forgotBtn);

    expect(screen.getByRole('heading', { name: 'Mot de passe oublié' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Recevoir un jeton' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Veuillez saisir une adresse email valide.',
    );
    expect(onForgotPassword).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Email de récupération'), '  Karim@Example.COM ');
    await user.click(screen.getByRole('button', { name: 'Recevoir un jeton' }));

    await waitFor(() =>
      expect(onForgotPassword).toHaveBeenCalledWith({ email: 'karim@example.com' }),
    );
    expect(
      screen.getByRole('heading', { name: 'Réinitialiser le mot de passe' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Jeton de réinitialisation')).toHaveValue(
      'auto-reset-token-1234567890',
    );

    await user.type(screen.getByLabelText('Nouveau mot de passe'), 'short');
    await user.click(screen.getByRole('button', { name: 'Réinitialiser le mot de passe' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Le mot de passe doit contenir au moins 8 caractères.',
    );
    expect(onResetPassword).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText('Nouveau mot de passe'));
    await user.type(screen.getByLabelText('Nouveau mot de passe'), 'NewStrongPass123!');
    await user.click(screen.getByRole('button', { name: 'Réinitialiser le mot de passe' }));

    await waitFor(() =>
      expect(onResetPassword).toHaveBeenCalledWith({
        token: 'auto-reset-token-1234567890',
        new_password: 'NewStrongPass123!',
      }),
    );
    expect(screen.getByRole('heading', { name: 'Connexion' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/Mot de passe réinitialisé/i);
  });

  it('supports manual token entry, reset token validation, and returning to login', async () => {
    const onForgotPassword = vi.fn().mockResolvedValue({
      message: 'Si un compte existe, un jeton a été envoyé.',
      reset_token: null,
    });
    const user = userEvent.setup();

    render(<AuthSwitch onForgotPassword={onForgotPassword} />);

    await user.click(screen.getByRole('button', { name: 'Mot de passe oublié ?' }));
    await user.type(screen.getByLabelText('Email de récupération'), 'karim@example.com');
    await user.click(screen.getByRole('button', { name: 'Recevoir un jeton' }));

    await waitFor(() =>
      expect(
        screen.getByRole('heading', { name: 'Réinitialiser le mot de passe' }),
      ).toBeInTheDocument(),
    );
    expect(screen.getByLabelText('Jeton de réinitialisation')).toHaveValue('');

    await user.click(screen.getByRole('button', { name: 'Réinitialiser le mot de passe' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Veuillez saisir le jeton de réinitialisation.',
    );

    await user.click(screen.getByRole('button', { name: 'Retour à la connexion' }));
    expect(screen.getByRole('heading', { name: 'Connexion' })).toBeInTheDocument();

    // Direct jump via "J'ai déjà un jeton" and back
    await user.click(screen.getByRole('button', { name: 'Mot de passe oublié ?' }));
    await user.click(screen.getByRole('button', { name: "J'ai déjà un jeton" }));
    expect(
      screen.getByRole('heading', { name: 'Réinitialiser le mot de passe' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Retour à la connexion' }));
    expect(screen.getByRole('heading', { name: 'Connexion' })).toBeInTheDocument();
  });

  it('keeps recovery step open when onForgotPassword or onResetPassword rejects', async () => {
    const onForgotPassword = vi.fn().mockRejectedValue(new Error('Erreur réseau'));
    const onResetPassword = vi.fn().mockRejectedValue(new Error('Jeton expiré'));
    const user = userEvent.setup();

    render(
      <AuthSwitch
        onForgotPassword={onForgotPassword}
        onResetPassword={onResetPassword}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Mot de passe oublié ?' }));
    await user.type(screen.getByLabelText('Email de récupération'), 'karim@example.com');
    await user.click(screen.getByRole('button', { name: 'Recevoir un jeton' }));

    await waitFor(() => expect(onForgotPassword).toHaveBeenCalled());
    expect(screen.getByRole('heading', { name: 'Mot de passe oublié' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: "J'ai déjà un jeton" }));
    await user.type(screen.getByLabelText('Jeton de réinitialisation'), 'expired-token-1234567890');
    await user.type(screen.getByLabelText('Nouveau mot de passe'), 'NewStrongPass123!');
    await user.click(screen.getByRole('button', { name: 'Réinitialiser le mot de passe' }));

    await waitFor(() => expect(onResetPassword).toHaveBeenCalled());
    expect(
      screen.getByRole('heading', { name: 'Réinitialiser le mot de passe' }),
    ).toBeInTheDocument();
  });

  it('displays external error, successMessage, and loading state', () => {
    const { rerender } = render(<AuthSwitch error="Identifiants invalides" loading />);

    expect(screen.getByRole('alert')).toHaveTextContent('Identifiants invalides');
    expect(screen.getByRole('button', { name: 'Connexion...' })).toBeDisabled();

    rerender(<AuthSwitch successMessage="Compte créé avec succès" />);
    expect(screen.getByRole('status')).toHaveTextContent('Compte créé avec succès');
  });

  it('renders Demo wrapper cleanly', () => {
    render(<Demo />);
    expect(screen.getByRole('heading', { name: 'Connexion' })).toBeInTheDocument();
  });
});
