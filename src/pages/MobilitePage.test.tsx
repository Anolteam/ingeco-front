import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  mockBon,
  mockDiagnostic,
  mockDispositifs,
  mockItineraire,
  mockPoints,
  mockTrajetConfirme,
  mockTrajetTermine,
  mockUsagerUser,
} from '../test/mobiliteFixtures';
import { MobilitePage } from './MobilitePage';

const runDiagnosticFn = vi.fn().mockResolvedValue(mockDiagnostic);
const bookTrajetFn = vi.fn().mockResolvedValue(mockTrajetTermine);
const rateTrajetFn = vi.fn().mockResolvedValue({ ...mockTrajetTermine, note_evaluation: 5 });
const locateFn = vi.fn().mockResolvedValue(null);
let mockUserLocationState = {
  position: null as {
    latitude: number;
    longitude: number;
    address: string;
    updatedAt: number;
  } | null,
  defaultAddress: '',
  status: 'idle' as const,
  error: null as string | null,
  locate: locateFn,
  clearError: vi.fn(),
};
let mockTrajetsList = [mockTrajetTermine];
let mockLiveSnapshot: {
  id_trajet: number;
  statut_trajet: 'en_cours';
  latitude: number;
  longitude: number;
  distance_restante_km: number;
  eta_minutes: number;
  progression_pct: number;
  source_position: 'gps_chauffeur';
  updated_at: string;
  nom_chauffeur: string;
} | null = null;

vi.mock('../hooks/useUserLocation', () => ({
  useUserLocation: () => mockUserLocationState,
}));

vi.mock('../hooks/useLiveRideTracking', () => ({
  useLiveRideTracking: () => ({
    liveTracking: mockLiveSnapshot,
    connectionState: mockLiveSnapshot ? ('live' as const) : ('idle' as const),
    lastError: null,
    refreshNow: vi.fn(),
  }),
}));

vi.mock('../components/mobilite/MobiliteMap', () => ({
  MobiliteMap: ({ itineraire }: { itineraire?: unknown }) => (
    <div data-testid="mobilite-map-canvas">
      {itineraire ? (
        <div aria-label="Résumé de l'itinéraire calculé" data-route-key="mock-route">
          Itinéraire affiché
        </div>
      ) : null}
    </div>
  ),
}));

vi.mock('../hooks/useMobiliteCatalog', () => ({
  useMobiliteCatalog: () => ({
    points: mockPoints,
    dispositifs: mockDispositifs,
    myDiagnostics: [],
    latestDiagnostic: mockDiagnostic,
    loading: false,
    pendingAction: false,
    error: null,
    successMessage: null,
    runDiagnostic: runDiagnosticFn,
    addPoint: vi.fn(),
    addDispositif: vi.fn(),
    clearFeedback: vi.fn(),
  }),
}));

vi.mock('../hooks/useMobiliteTransport', () => ({
  useMobiliteTransport: () => ({
    bons: [mockBon],
    trajets: mockTrajetsList,
    previewedRoute: mockItineraire,
    resolvingRouteId: null,
    pendingAction: false,
    error: null,
    successMessage: null,
    previewRoute: vi.fn().mockResolvedValue(mockItineraire),
    resolveCourseRoute: vi.fn().mockResolvedValue(mockItineraire),
    bookTrajet: bookTrajetFn,
    cancelTrajet: vi.fn(),
    rateTrajet: rateTrajetFn,
    refresh: vi.fn(),
    clearFeedback: vi.fn(),
  }),
}));

describe('MobilitePage', () => {
  it('navigates across the 4 tabs and prompts unauthenticated visitors on transport', async () => {
    const user = userEvent.setup();
    const onLoginRequest = vi.fn();

    render(<MobilitePage user={null} token={null} onLoginRequest={onLoginRequest} />);

    expect(
      screen.getByRole('heading', { name: 'Mobilité inclusive & transport solidaire' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Aides & Dispositifs' }));
    expect(screen.getByText(/Navigo Solidarité 75 %/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Diagnostic Mobilité' }));
    expect(screen.getByText(/Niveau de frein/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText('Adresse de départ'), '12 Rue de la République, Saint-Denis');
    await user.type(screen.getByLabelText('Lieu de la formation'), 'Zone Paris Nord 2, Villepinte');
    await user.type(screen.getByLabelText('Intitulé de la formation'), 'CAP Logistique');
    await user.selectOptions(screen.getByLabelText('Votre situation'), 'demandeur_emploi');
    await user.click(screen.getByLabelText(/Horaires décalés/i));
    await user.click(screen.getByLabelText("J'ai le permis B"));
    await user.click(screen.getByLabelText("J'ai un véhicule personnel"));
    await user.click(screen.getByLabelText("Besoin d'accessibilité PMR"));
    await user.click(screen.getByRole('button', { name: 'Lancer mon diagnostic mobilité' }));
    expect(runDiagnosticFn).toHaveBeenCalledTimes(1);

    await user.click(
      screen.getByRole('button', { name: /Réserver un trajet solidaire pour cette formation/i }),
    );
    expect(
      screen.getByText(/Connectez-vous pour réserver un trajet solidaire/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Se connecter / Créer un compte' }));
    expect(onLoginRequest).toHaveBeenCalledTimes(1);
  });

  it('allows authenticated usager to book and rate a ride', async () => {
    const user = userEvent.setup();

    render(<MobilitePage user={mockUsagerUser} token="jwt-token" onLoginRequest={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Transport Solidaire' }));
    expect(screen.getByRole('heading', { name: 'Réserver un trajet solidaire' })).toBeInTheDocument();
    expect(screen.getByText(/1 bon\(s\) transport actif\(s\)/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Adresse de départ/i), 'Saint-Denis');
    await user.type(screen.getByLabelText(/Adresse d'arrivée/i), 'Bobigny');
    await user.click(screen.getByRole('button', { name: "Aujourd'hui" }));
    await user.click(screen.getByRole('button', { name: 'Demain' }));
    await user.click(screen.getByRole('button', { name: 'Dans 2 jours' }));
    await user.click(screen.getByRole('button', { name: "Calculer l'itinéraire" }));
    await user.clear(screen.getByLabelText('Heure de départ'));
    await user.type(screen.getByLabelText('Heure de départ'), '10:15');
    await user.type(screen.getByLabelText('Motif du trajet'), 'Entretien');
    await user.selectOptions(screen.getByLabelText('Bon transport à appliquer'), mockBon.code_bon);
    await user.click(screen.getByLabelText('Véhicule accessible PMR'));
    await user.click(screen.getByRole('button', { name: /Confirmer ma demande de trajet/i }));

    expect(bookTrajetFn).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Noter 5 sur 5' }));
    expect(rateTrajetFn).toHaveBeenCalledWith(mockTrajetTermine.id_trajet, 5);

    const searchInput = screen.getByLabelText('Où allez-vous ?');
    await user.type(searchInput, 'Bobigny');
    await user.click(screen.getByRole('button', { name: 'Réduire' }));
    expect(screen.getByRole('button', { name: 'Afficher' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    await user.click(screen.getByRole('button', { name: 'Afficher' }));
    expect(screen.getByRole('button', { name: 'Réduire' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  it('starts with collapsed animated sheet when rendered as home page and contains pills inside the sheet', async () => {
    const user = userEvent.setup();
    const onBack = vi.fn();

    const { rerender } = render(
      <MobilitePage user={null} token={null} onLoginRequest={vi.fn()} isHome />,
    );

    const sheetCard = screen.getByTestId('mobilite-bottom-sheet');
    const sheetBody = screen.getByTestId('mobilite-sheet-body');
    const toggleBtn = screen.getByRole('button', { name: 'Afficher' });
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');
    expect(sheetCard).toHaveAttribute('data-open', 'false');
    expect(sheetBody).toHaveAttribute('data-open', 'false');
    expect(screen.queryByRole('button', { name: 'Retour aux espaces' })).not.toBeInTheDocument();

    await user.click(toggleBtn);
    expect(screen.getByRole('button', { name: 'Réduire' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(sheetCard).toHaveAttribute('data-open', 'true');
    expect(sheetBody).toHaveAttribute('data-open', 'true');
    expect(screen.getByRole('group', { name: 'Rubriques mobilité' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cartographie & Infos' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Transport Solidaire' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Diagnostic Mobilité' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Aides & Dispositifs' })).toBeInTheDocument();

    const headerButton = screen.getByRole('button', { name: /Réduire Solutions autour de vous/i });
    await user.click(headerButton);
    expect(screen.getByRole('button', { name: 'Afficher' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(sheetCard).toHaveAttribute('data-open', 'false');
    expect(sheetBody).toHaveAttribute('data-open', 'false');

    const swipeHeader = sheetCard.firstElementChild as HTMLElement;
    fireEvent.touchStart(swipeHeader, { touches: [{ clientY: 400 }] });
    fireEvent.touchEnd(swipeHeader, { changedTouches: [{ clientY: 320 }] });
    expect(sheetCard).toHaveAttribute('data-open', 'true');
    expect(sheetBody).toHaveAttribute('data-open', 'true');

    fireEvent.touchStart(swipeHeader, { touches: [{ clientY: 320 }] });
    fireEvent.touchEnd(swipeHeader, { changedTouches: [{ clientY: 410 }] });
    expect(sheetCard).toHaveAttribute('data-open', 'false');
    expect(sheetBody).toHaveAttribute('data-open', 'false');

    rerender(
      <MobilitePage user={null} token={null} onLoginRequest={vi.fn()} onBack={onBack} />,
    );

    await user.click(screen.getByRole('button', { name: 'Retour aux espaces' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('pre-fills default departure from user geolocation and displays live ride tracking card', async () => {
    const user = userEvent.setup();
    mockUserLocationState = {
      position: {
        latitude: 48.9362,
        longitude: 2.3574,
        address: '12 Rue de la République, 93200 Saint-Denis',
        updatedAt: Date.now(),
      },
      defaultAddress: '12 Rue de la République, 93200 Saint-Denis',
      status: 'idle',
      error: null,
      locate: locateFn,
      clearError: vi.fn(),
    };
    mockTrajetsList = [{ ...mockTrajetConfirme, statut_trajet: 'en_cours' }];
    mockLiveSnapshot = {
      id_trajet: mockTrajetConfirme.id_trajet,
      statut_trajet: 'en_cours',
      latitude: 48.922,
      longitude: 2.401,
      distance_restante_km: 3.2,
      eta_minutes: 7,
      progression_pct: 62,
      source_position: 'gps_chauffeur',
      updated_at: '2026-12-13T12:00:00Z',
      nom_chauffeur: 'Moussa Diallo',
    };

    try {
      render(<MobilitePage user={mockUsagerUser} token="jwt-token" onLoginRequest={vi.fn()} />);

      expect(screen.getByText(/Départ : 12 Rue de la République/i)).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Me localiser' }));
      expect(locateFn).toHaveBeenCalledTimes(1);

      await user.click(screen.getByRole('button', { name: 'Transport Solidaire' }));
      expect(screen.getByLabelText('Adresse de départ')).toHaveValue(
        '12 Rue de la République, 93200 Saint-Denis',
      );
      expect(screen.getByText('Suivi de course en direct')).toBeInTheDocument();
      expect(screen.getByText(/3\.2 km restants · ~7 min/i)).toBeInTheDocument();
      expect(screen.getByText('62%')).toBeInTheDocument();
    } finally {
      mockUserLocationState = {
        position: null,
        defaultAddress: '',
        status: 'idle',
        error: null,
        locate: locateFn,
        clearError: vi.fn(),
      };
      mockTrajetsList = [mockTrajetTermine];
      mockLiveSnapshot = null;
    }
  });
});
