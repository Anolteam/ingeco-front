import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { useAuth } from './hooks/useAuth';
import { useOffers } from './hooks/useOffers';
import type { Offer } from './types/offer';

vi.mock('./hooks/useOffers', () => ({ useOffers: vi.fn() }));
vi.mock('./hooks/useAuth', () => ({ useAuth: vi.fn() }));
vi.mock('./components/agenda/AgendaPage', () => ({
  AgendaPage: ({ onLoginRequest }: { onLoginRequest: () => void }) => (
    <section aria-label="Agenda mock">
      <button type="button" onClick={onLoginRequest}>
        Se connecter pour s&apos;inscrire
      </button>
    </section>
  ),
}));

const sampleOffer: Offer = {
  id_offre: 1,
  created_by: 1,
  intitule_poste: 'Préparateur de commandes',
  description: 'Poste en logistique à Saint-Denis.',
  type_contrat: 'CDI',
  nom_entreprise: 'LogiPlateforme 93',
  localisation: 'Saint-Denis (93)',
  salaire: '1 850 € brut',
  niveau_etude_requis: 'Sans diplôme',
  contact_recruteur: 'rh@logi93.fr',
  date_publication: '2026-11-16',
  statut: 'active',
  tags: ['Logistique'],
  updated_at: '2026-11-16T10:00:00Z',
};

const mockedUseOffers = vi.mocked(useOffers);
const mockedUseAuth = vi.mocked(useAuth);

const setup = (
  overrides: Partial<ReturnType<typeof useOffers>> = {},
  authOverrides: Partial<ReturnType<typeof useAuth>> = {},
) => {
  const addOffer = vi.fn().mockResolvedValue(sampleOffer);
  const editOffer = vi.fn().mockResolvedValue(sampleOffer);
  const removeOffer = vi.fn().mockResolvedValue(undefined);
  mockedUseOffers.mockReturnValue({
    offers: [sampleOffer],
    loading: false,
    error: null,
    refresh: vi.fn(),
    addOffer,
    editOffer,
    removeOffer,
    ...overrides,
  });

  const login = vi.fn();
  const register = vi.fn();
  const logout = vi.fn();
  const clearFeedback = vi.fn();
  mockedUseAuth.mockReturnValue({
    user: null,
    token: null,
    loading: false,
    error: null,
    successMessage: null,
    login,
    register,
    logout,
    clearFeedback,
    ...authOverrides,
  });

  return { addOffer, editOffer, removeOffer, login, register, logout, clearFeedback };
};

describe('App', () => {
  beforeEach(() => {
    mockedUseOffers.mockReset();
    mockedUseAuth.mockReset();
  });

  it('renders the INGECO CONNECT header and employment offers using JobListing', () => {
    setup();
    render(<App />);

    expect(screen.getByRole('heading', { name: 'INGECO CONNECT' })).toBeInTheDocument();
    expect(screen.queryByText('Ingeco Workspace')).not.toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: "Offres d'emploi et d'insertion" }),
    ).toBeInTheDocument();
    expect(screen.getByText('Préparateur de commandes')).toBeInTheDocument();
    expect(screen.queryByText(/Erreur API/)).not.toBeInTheDocument();
  });

  it('displays the API error when present', () => {
    setup({ error: 'Service indisponible' });
    render(<App />);

    expect(screen.getByText(/Erreur API/)).toBeInTheDocument();
    expect(screen.getByText(/Service indisponible/)).toBeInTheDocument();
  });

  it('allows an authenticated partner to create, edit, and delete an offer', async () => {
    const { addOffer, editOffer, removeOffer } = setup(
      {},
      {
        token: 'jwt-partner',
        user: {
          id_utilisateur: 1,
          nom: 'Diallo',
          prenom: 'Amina',
          email: 'amina@example.com',
          type_profil: 'partenaire',
          date_creation: '2026-11-16',
        },
      },
    );
    const user = userEvent.setup();
    render(<App />);

    // Create offer
    await user.click(screen.getByRole('button', { name: 'Publier une offre' }));
    await user.type(screen.getByLabelText('Intitulé du poste'), 'Animateur numérique');
    await user.type(screen.getByLabelText('Entreprise / Structure'), 'Espace 93');
    await user.type(screen.getByLabelText('Localisation'), 'Bobigny (93)');
    await user.type(screen.getByLabelText('Description'), 'Atelier insertion.');
    await user.click(screen.getByRole('button', { name: "Publier l'offre" }));

    await waitFor(() =>
      expect(addOffer).toHaveBeenCalledWith(
        expect.objectContaining({
          intitule_poste: 'Animateur numérique',
          nom_entreprise: 'Espace 93',
          localisation: 'Bobigny (93)',
        }),
        'jwt-partner',
      ),
    );

    // Edit offer
    await user.click(screen.getByRole('button', { name: 'Modifier Préparateur de commandes' }));
    const titleInput = screen.getByLabelText('Intitulé du poste');
    await user.clear(titleInput);
    await user.type(titleInput, 'Préparateur confirmé');
    await user.click(screen.getByRole('button', { name: 'Enregistrer les modifications' }));

    await waitFor(() =>
      expect(editOffer).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ intitule_poste: 'Préparateur confirmé' }),
        'jwt-partner',
      ),
    );

    // Delete offer
    await user.click(screen.getByRole('button', { name: 'Supprimer Préparateur de commandes' }));
    expect(removeOffer).toHaveBeenCalledWith(1, 'jwt-partner');
  });

  it('opens the AuthSwitch view and returns to offers after login', async () => {
    const { login, clearFeedback } = setup();
    login.mockResolvedValue({
      id_utilisateur: 1,
      nom: 'Benali',
      prenom: 'Karim',
      email: 'karim@example.com',
      type_profil: 'usager',
      date_creation: '2026-11-16',
    });
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Connexion / Inscription' }));
    expect(clearFeedback).toHaveBeenCalled();
    expect(screen.getByRole('heading', { name: 'Connexion' })).toBeInTheDocument();

    await user.type(screen.getByLabelText('Email de connexion'), 'karim@example.com');
    await user.type(screen.getByLabelText('Mot de passe de connexion'), 'StrongPass123!');
    await user.click(screen.getByRole('button', { name: 'Se connecter' }));

    await waitFor(() =>
      expect(login).toHaveBeenCalledWith({
        email: 'karim@example.com',
        mot_de_passe: 'StrongPass123!',
      }),
    );
    expect(screen.getByRole('heading', { name: 'INGECO CONNECT' })).toBeInTheDocument();
  });

  it('navigates back from auth view, registers, and supports logout when authenticated', async () => {
    const { logout } = setup(
      {},
      {
        user: {
          id_utilisateur: 1,
          nom: 'Benali',
          prenom: 'Karim',
          email: 'karim@example.com',
          type_profil: 'usager',
          date_creation: '2026-11-16',
        },
      },
    );
    const user = userEvent.setup();
    const { rerender } = render(<App />);

    expect(screen.getByText('Karim Benali (usager)')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Déconnexion' }))
    expect(logout).toHaveBeenCalled();

    const { register, clearFeedback } = setup({}, { user: null });
    rerender(<App />);

    await user.click(screen.getByRole('button', { name: 'Connexion / Inscription' }));
    await user.click(screen.getByRole('button', { name: 'Créer un compte' }));
    expect(clearFeedback).toHaveBeenCalled();

    register.mockResolvedValue({
      id_utilisateur: 2,
      nom: 'Diallo',
      prenom: 'Amina',
      email: 'amina@example.com',
      type_profil: 'partenaire',
      date_creation: '2026-11-16',
    });
    await user.type(screen.getByLabelText('Prénom'), 'Amina');
    await user.type(screen.getByLabelText('Nom'), 'Diallo');
    await user.type(screen.getByLabelText("Email d'inscription"), 'amina@example.com');
    await user.type(screen.getByLabelText("Mot de passe d'inscription"), 'StrongPass123!');
    await user.selectOptions(screen.getByLabelText('Type de profil'), 'partenaire');
    await user.click(screen.getByLabelText(/politique de confidentialité/i));
    await user.click(screen.getByRole('button', { name: "S'inscrire" }));
    await waitFor(() =>
      expect(register).toHaveBeenCalledWith(
        expect.objectContaining({ type_profil: 'partenaire', consentement_rgpd: true }),
      ),
    );

    await user.click(screen.getByRole('button', { name: "Retour aux offres d'emploi" }));
    expect(screen.getByRole('heading', { name: 'INGECO CONNECT' })).toBeInTheDocument();
  });

  it('navigates to the Agenda space and comes back to it after login', async () => {
    const { login } = setup();
    login.mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(<App />);

    const nav = screen.getByRole('navigation', { name: 'Espaces INGECO CONNECT' });
    expect(screen.getByRole('button', { name: 'Emploi' })).toHaveAttribute('aria-current', 'page');
    expect(nav).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Agenda et actualités' }));
    expect(screen.getByRole('button', { name: 'Agenda et actualités' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByText(/Agenda & Actualités/)).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Agenda mock' })).toBeInTheDocument();
    expect(screen.queryByText('Préparateur de commandes')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: "Se connecter pour s'inscrire" }));
    expect(screen.getByRole('button', { name: "Retour à l'agenda" })).toBeInTheDocument();
    await user.type(screen.getByLabelText('Email de connexion'), 'karim@example.com');
    await user.type(screen.getByLabelText('Mot de passe de connexion'), 'StrongPass123!');
    await user.click(screen.getByRole('button', { name: 'Se connecter' }));
    await waitFor(() =>
      expect(screen.getByRole('region', { name: 'Agenda mock' })).toBeInTheDocument(),
    );

    await user.click(screen.getByRole('button', { name: 'Connexion / Inscription' }));
    await user.click(screen.getByRole('button', { name: "Retour à l'agenda" }));
    await user.click(screen.getByRole('button', { name: 'Emploi' }));
    expect(screen.getByText('Préparateur de commandes')).toBeInTheDocument();
  });
});
