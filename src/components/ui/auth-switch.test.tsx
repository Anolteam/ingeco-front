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

    const consent = screen.getByRole('checkbox', { name: /consentement RGPD/ });
    expect(consent).not.toBeChecked();
    expect(consent).toBeRequired();
    expect(screen.queryByRole('option', { name: 'Administrateur' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('option').map((option) => option.getAttribute('value')))
      .toEqual(['usager', 'chauffeur', 'partenaire']);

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
    await user.selectOptions(screen.getByLabelText('Type de profil'), 'chauffeur');
    await user.click(screen.getByRole('button', { name: "S'inscrire" }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Veuillez accepter le traitement de vos données personnelles pour créer votre compte.',
    );
    expect(onRegister).not.toHaveBeenCalled();

    await user.click(consent);
    await user.click(consent);
    await user.click(screen.getByRole('button', { name: "S'inscrire" }));
    expect(onRegister).not.toHaveBeenCalled();

    await user.click(consent);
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
    expect(consent).not.toBeChecked();
  });

  it('resets consent when returning to the registration form', async () => {
    const user = userEvent.setup();
    render(<AuthSwitch defaultSignUp />);

    await user.click(screen.getByRole('checkbox', { name: /consentement RGPD/ }));
    await user.click(screen.getByRole('button', { name: 'Se connecter' }));
    await user.click(screen.getByRole('button', { name: 'Créer un compte' }));

    expect(screen.getByRole('checkbox', { name: /consentement RGPD/ })).not.toBeChecked();
  });

  it('displays external error, successMessage, and loading state', () => {
    const { rerender } = render(<AuthSwitch error="Identifiants invalides" loading />);

    expect(screen.getByRole('alert')).toHaveTextContent('Identifiants invalides');
    expect(screen.getByRole('button', { name: 'Connexion...' })).toBeDisabled();

    rerender(<AuthSwitch defaultSignUp loading />);
    expect(screen.getByLabelText(/consentement RGPD/)).toBeDisabled();

    rerender(<AuthSwitch successMessage="Compte créé avec succès" />);
    expect(screen.getByRole('status')).toHaveTextContent('Compte créé avec succès');
  });

  it('renders Demo wrapper cleanly', () => {
    render(<Demo />);
    expect(screen.getByRole('heading', { name: 'Connexion' })).toBeInTheDocument();
  });
});
