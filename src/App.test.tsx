import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeEvenement } from './test/agendaFixtures';
import {
  mockAdminUser,
  mockBon,
  mockChauffeurProfil,
  mockDispositifs,
  mockPoints,
  mockTrajetEnAttente,
  mockTrajetTermine,
} from './test/mobiliteFixtures';
import type { UserRead } from './types/auth';
import { App } from './App';

let mockUser: UserRead | null = null;
let mockToken: string | null = null;
const logoutFn = vi.fn(() => {
  mockUser = null;
  mockToken = null;
});

vi.mock('./hooks/useAuth', () => ({
  useAuth: () => ({
    user: mockUser,
    token: mockToken,
    loading: false,
    error: null,
    successMessage: null,
    login: vi.fn(),
    register: vi.fn(),
    logout: logoutFn,
    clearFeedback: vi.fn(),
  }),
}));

vi.mock('./hooks/useDemarches', () => ({
  useDemarches: () => ({
    demarches: [],
    submitDemarche: vi.fn().mockResolvedValue(undefined),
  }),
}));

vi.mock('./hooks/useFavoris', () => ({
  useFavoris: () => ({
    favoris: [],
    isFavorite: () => false,
    toggleFavorite: vi.fn().mockResolvedValue(true),
  }),
}));

vi.mock('./hooks/useMobiliteTransport', () => ({
  useMobiliteTransport: () => ({
    bons: [mockBon],
    trajets: [mockTrajetTermine],
    courses: [mockTrajetEnAttente],
    adminTrajets: [mockTrajetEnAttente],
    chauffeurProfil: mockChauffeurProfil,
    previewedRoute: null,
    resolvingRouteId: null,
    pendingAction: false,
    error: null,
    successMessage: null,
    previewRoute: vi.fn(),
    resolveCourseRoute: vi.fn().mockResolvedValue(mockTrajetEnAttente.itineraire),
    bookTrajet: vi.fn(),
    cancelTrajet: vi.fn(),
    rateTrajet: vi.fn(),
    toggleDisponibilite: vi.fn(),
    acceptCourse: vi.fn(),
    refuseCourse: vi.fn(),
    startCourse: vi.fn(),
    finishCourse: vi.fn(),
    issueBon: vi.fn(),
    clearFeedback: vi.fn(),
  }),
}));

vi.mock('./hooks/useOffers', () => ({
  useOffers: () => ({
    offers: [
      {
        id_offre: 1,
        created_by: 10,
        intitule_poste: 'Agent logistique 93',
        description: 'Préparation de commandes.',
        type_contrat: 'CDI',
        nom_entreprise: 'Logi93',
        localisation: 'Bobigny (93)',
        date_publication: '2026-12-01',
        statut: 'active',
        tags: ['Logistique'],
        updated_at: '2026-12-01T10:00:00',
      },
    ],
    loading: false,
    error: null,
    refresh: vi.fn(),
    addOffer: vi.fn(),
    editOffer: vi.fn(),
    removeOffer: vi.fn(),
  }),
}));

vi.mock('./hooks/useAgenda', () => ({
  useAgenda: () => ({
    evenements: [makeEvenement()],
    inscriptions: [],
    registeredIds: new Set<number>(),
    loading: false,
    error: null,
    successMessage: null,
    pendingId: null,
    refresh: vi.fn(),
    register: vi.fn(),
    cancelRegistration: vi.fn(),
    addEvenement: vi.fn(),
    removeEvenement: vi.fn(),
    clearFeedback: vi.fn(),
  }),
}));

vi.mock('./hooks/useActualites', () => ({
  useActualites: () => ({
    actualites: [],
    loading: false,
    error: null,
    refresh: vi.fn(),
    addActualite: vi.fn(),
    removeActualite: vi.fn(),
  }),
}));

vi.mock('./hooks/useMobiliteCatalog', () => ({
  useMobiliteCatalog: () => ({
    points: mockPoints,
    dispositifs: mockDispositifs,
    myDiagnostics: [],
    latestDiagnostic: null,
    loading: false,
    pendingAction: false,
    error: null,
    successMessage: null,
    runDiagnostic: vi.fn(),
    addPoint: vi.fn(),
    addDispositif: vi.fn(),
    clearFeedback: vi.fn(),
  }),
}));

vi.mock('./components/mobilite/MobiliteMap', () => ({
  MobiliteMap: () => <div data-testid="mobilite-map-canvas" />,
}));

function setViewportMobile(matches: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

describe('App navigation and unified map-first home', () => {
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: originalMatchMedia,
    });
    mockUser = null;
    mockToken = null;
  });

  it('renders map-first Home on desktop alongside TopBar and navigates cleanly across all Figma tabs', async () => {
    setViewportMobile(false);
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByTestId('mobilite-map-canvas')).toBeInTheDocument();
    expect(screen.getByLabelText('Où allez-vous ?')).toBeInTheDocument();

    const nav = screen.getByRole('navigation', { name: 'Navigation principale' });
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Ingeco Territoires — Retour à l'accueil/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Thème/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Connexion/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Espaces' }));
    expect(screen.getByRole('heading', { name: 'Espaces' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Emploi & opportunités/i }));
    expect(
      screen.getByRole('heading', { name: "Offres d'emploi et d'insertion" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Retour aux espaces' }));
    await user.click(screen.getByRole('button', { name: /Service de proximité - Depann'Age/i }));
    expect(
      screen.getByRole('heading', { name: "Services de Proximité · Direct Dépann'Age" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Tous les espaces' }));
    await user.click(screen.getByRole('button', { name: /Mobilité inclusive/i }));
    expect(
      screen.getByRole('heading', { name: 'Mobilité inclusive & transport solidaire' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Agenda' }));
    expect(screen.getByRole('heading', { name: 'Agenda et actualités' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Mon espace' }));
    expect(screen.getByRole('heading', { name: 'Bienvenue !' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: "Retour à l'agenda" }));
    expect(screen.getByRole('heading', { name: 'Agenda et actualités' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Ingeco Territoires — Retour à l'accueil/i }));
    expect(screen.getByTestId('mobilite-map-canvas')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Thème/i }));
    await user.click(screen.getByRole('button', { name: /Connexion/i }));
    expect(screen.getByRole('heading', { name: 'Connexion' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: "Retour à l'accueil" }));
    expect(screen.getByTestId('mobilite-map-canvas')).toBeInTheDocument();
  });

  it('hides TopBar on mobile map Home and restores it on non-map tabs', async () => {
    setViewportMobile(true);
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByTestId('mobilite-map-canvas')).toBeInTheDocument();
    expect(screen.getByLabelText('Où allez-vous ?')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Ingeco Territoires/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Connexion/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Thème/i })).not.toBeInTheDocument();

    const dock = screen.getByRole('navigation', { name: 'Navigation principale' });
    expect(dock).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Espaces' }));
    expect(screen.getByRole('heading', { name: 'Espaces' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Thème/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Accueil' }));
    expect(screen.getByTestId('mobilite-map-canvas')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Thème/i })).not.toBeInTheDocument();
  });

  it('supports authenticated admin/chauffeur profile, workspace, and logout', async () => {
    setViewportMobile(false);
    const user = userEvent.setup();
    mockUser = mockAdminUser;
    mockToken = 'jwt-admin';

    render(<App />);

    await user.click(screen.getByRole('button', { name: /Usager Usager \(admin\)/i }));
    await user.click(screen.getByRole('menuitem', { name: 'Afficher le profil' }));
    expect(screen.getByRole('heading', { name: 'Usager Usager' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Accéder à mon espace' }));
    expect(screen.getByRole('heading', { name: 'Mon Espace Chauffeur' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Déconnexion' }));
    expect(logoutFn).toHaveBeenCalledTimes(1);
  });
});
