import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { useAuth } from './hooks/useAuth';
import { useDemarches } from './hooks/useDemarches';
import { useFavoris } from './hooks/useFavoris';
import { useOffers } from './hooks/useOffers';
import type { FavoriRead } from './types/favori';
import type { Offer } from './types/offer';

vi.mock('./hooks/useOffers', () => ({ useOffers: vi.fn() }));
vi.mock('./hooks/useAuth', () => ({ useAuth: vi.fn() }));
vi.mock('./hooks/useFavoris', () => ({ useFavoris: vi.fn() }));
vi.mock('./hooks/useDemarches', () => ({ useDemarches: vi.fn() }));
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

const sampleFavori: FavoriRead = {
  id_favori: 11,
  id_utilisateur: 1,
  type_entite: 'emploi',
  id_entite: 1,
  date_ajout: '2026-11-24T10:00:00Z',
};

const mockedUseOffers = vi.mocked(useOffers);
const mockedUseAuth = vi.mocked(useAuth);
const mockedUseFavoris = vi.mocked(useFavoris);
const mockedUseDemarches = vi.mocked(useDemarches);

const setup = (
  overrides: Partial<ReturnType<typeof useOffers>> = {},
  authOverrides: Partial<ReturnType<typeof useAuth>> = {},
  favorisOverrides: Partial<ReturnType<typeof useFavoris>> = {},
  demarchesOverrides: Partial<ReturnType<typeof useDemarches>> = {},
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
  const updateProfile = vi.fn();
  const deleteAccount = vi.fn();
  const changePassword = vi.fn();
  const forgotPassword = vi.fn();
  const resetPassword = vi.fn();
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
    updateProfile,
    deleteAccount,
    changePassword,
    forgotPassword,
    resetPassword,
    logout,
    clearFeedback,
    ...authOverrides,
  });

  const setTypeFilter = vi.fn();
  const addFavori = vi.fn().mockResolvedValue(sampleFavori);
  const removeFavori = vi.fn().mockResolvedValue(undefined);
  mockedUseFavoris.mockReturnValue({
    favoris: [],
    loading: false,
    error: null,
    typeFilter: '',
    setTypeFilter,
    refresh: vi.fn(),
    addFavori,
    removeFavori,
    ...favorisOverrides,
  });

  const setFilters = vi.fn();
  const createDemarche = vi.fn();
  const updateDemarcheStatus = vi.fn();
  mockedUseDemarches.mockReturnValue({
    demarches: [],
    loading: false,
    error: null,
    filters: {},
    setFilters,
    clearFilters: vi.fn(),
    refresh: vi.fn(),
    createDemarche,
    updateDemarcheStatus,
    ...demarchesOverrides,
  });

  return {
    addOffer,
    editOffer,
    removeOffer,
    login,
    register,
    updateProfile,
    deleteAccount,
    changePassword,
    forgotPassword,
    resetPassword,
    logout,
    clearFeedback,
    setTypeFilter,
    addFavori,
    removeFavori,
    setFilters,
    createDemarche,
    updateDemarcheStatus,
  };
};

describe('App', () => {
  beforeEach(() => {
    mockedUseOffers.mockReset();
    mockedUseAuth.mockReset();
    mockedUseFavoris.mockReset();
    mockedUseDemarches.mockReset();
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
  }, 15_000);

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
    await user.click(screen.getByRole('button', { name: 'Déconnexion' }));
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

  it('toggles job offer favorites when authenticated and redirects guests to auth view', async () => {
    const user = userEvent.setup();
    setup();
    const { rerender } = render(<App />);

    await user.click(
      screen.getByRole('button', {
        name: 'Ajouter Préparateur de commandes aux favoris (connexion requise)',
      }),
    );
    expect(screen.getByRole('heading', { name: 'Connexion' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: "Retour aux offres d'emploi" }));

    const authUser = {
      id_utilisateur: 1,
      nom: 'Benali',
      prenom: 'Karim',
      email: 'karim@example.com',
      type_profil: 'usager' as const,
      date_creation: '2026-11-16',
    };

    const { addFavori } = setup({}, { token: 'jwt-usager', user: authUser });
    rerender(<App />);

    await user.click(
      screen.getByRole('button', { name: 'Ajouter Préparateur de commandes aux favoris' }),
    );
    expect(addFavori).toHaveBeenCalledWith({ type_entite: 'emploi', id_entite: 1 });

    const { removeFavori } = setup(
      {},
      { token: 'jwt-usager', user: authUser },
      { favoris: [sampleFavori] },
    );
    rerender(<App />);

    await user.click(
      screen.getByRole('button', { name: 'Retirer Préparateur de commandes des favoris' }),
    );
    expect(removeFavori).toHaveBeenCalledWith(11);
  });

  it('navigates to Mon espace personnel and redirects to offers if user becomes null', async () => {
    const user = userEvent.setup();
    const authUser = {
      id_utilisateur: 1,
      nom: 'Benali',
      prenom: 'Karim',
      email: 'karim@example.com',
      type_profil: 'usager' as const,
      date_creation: '2026-11-16',
    };

    setup({}, { token: 'jwt-usager', user: authUser }, { favoris: [sampleFavori] });
    const { rerender } = render(<App />);

    await user.click(screen.getByRole('button', { name: 'Mon espace personnel' }));
    expect(screen.getByRole('heading', { name: 'Mon espace personnel' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: "Retour aux offres d'emploi" }));
    expect(
      screen.getByRole('heading', { name: "Offres d'emploi et d'insertion" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Mon espace personnel' }));
    expect(screen.getByRole('heading', { name: 'Mon espace personnel' })).toBeInTheDocument();

    // When user logs out or deletes account, activeView resets to offers
    setup({}, { token: null, user: null });
    rerender(<App />);
    await waitFor(() =>
      expect(
        screen.getByRole('heading', { name: "Offres d'emploi et d'insertion" }),
      ).toBeInTheDocument(),
    );
  });

  it('opens and closes LegalDialog modals from footer and AuthSwitch', async () => {
    const user = userEvent.setup();
    setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Mentions Légales' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Mentions légales' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Fermer la fenêtre légale' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Politique de Confidentialité' }));
    expect(
      screen.getByRole('heading', { name: 'Politique de confidentialité (RGPD)' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: "J'ai compris" }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Connexion / Inscription' }));
    await user.click(screen.getByRole('button', { name: 'Créer un compte' }));
    await user.click(screen.getByRole('button', { name: 'politique de confidentialité (RGPD)' }));
    expect(
      screen.getByRole('heading', { name: 'Politique de confidentialité (RGPD)' }),
    ).toBeInTheDocument();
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
