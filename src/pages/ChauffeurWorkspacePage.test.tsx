import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { mobiliteService } from '../services/mobiliteService';
import {
  mockAdminUser,
  mockChauffeurProfil,
  mockTrajetConfirme,
  mockTrajetEnAttente,
} from '../test/mobiliteFixtures';
import { ChauffeurWorkspacePage } from './ChauffeurWorkspacePage';

const acceptFn = vi.fn().mockResolvedValue(mockTrajetEnAttente);
const toggleDispoFn = vi.fn().mockResolvedValue(mockChauffeurProfil);

vi.mock('../services/mobiliteService', () => ({
  mobiliteService: {
    updateTrajetPosition: vi.fn().mockResolvedValue({
      id_trajet: 13,
      statut_trajet: 'confirmee',
      latitude: 48.9362,
      longitude: 2.3574,
      distance_restante_km: 8.4,
      eta_minutes: 18,
      progression_pct: 15,
      source_position: 'gps_chauffeur',
      updated_at: '2026-12-13T12:00:00Z',
    }),
    getTrajetSuivi: vi.fn(),
    getTrajetSuiviStreamUrl: vi.fn(() => '/api/v1/mobilite/trajets/13/suivi/stream'),
    clearTrajetPosition: vi.fn().mockResolvedValue({
      id_trajet: 13,
      statut_trajet: 'confirmee',
      latitude: 48.9362,
      longitude: 2.3574,
      distance_restante_km: 8.4,
      eta_minutes: 18,
      progression_pct: 15,
      source_position: 'estimation',
      updated_at: '2026-12-13T12:00:00Z',
    }),
  },
}));

vi.mock('../hooks/useUserLocation', () => ({
  useUserLocation: () => ({
    position: null,
    defaultAddress: '',
    status: 'idle',
    error: null,
    locate: vi.fn(),
  }),
}));

vi.mock('../hooks/useLiveRideTracking', () => ({
  useLiveRideTracking: () => ({
    liveTracking: null,
    connectionState: 'idle',
    lastError: null,
    refreshNow: vi.fn(),
  }),
}));

vi.mock('../components/mobilite/MobiliteMap', () => ({
  MobiliteMap: ({
    itineraire,
    mapAriaLabel,
  }: {
    itineraire?: unknown;
    mapAriaLabel?: string;
  }) => (
    <div data-testid="mobilite-map-canvas" aria-label={mapAriaLabel ?? 'Carte'}>
      {itineraire ? <div aria-label="Résumé de l'itinéraire calculé">Tracé actif</div> : null}
    </div>
  ),
}));

vi.mock('../hooks/useMobiliteTransport', () => ({
  useMobiliteTransport: () => ({
    chauffeurProfil: mockChauffeurProfil,
    courses: [mockTrajetEnAttente, mockTrajetConfirme],
    adminTrajets: [mockTrajetEnAttente, mockTrajetConfirme],
    resolvingRouteId: null,
    pendingAction: false,
    error: null,
    successMessage: null,
    resolveCourseRoute: vi.fn().mockResolvedValue(mockTrajetEnAttente.itineraire),
    toggleDisponibilite: toggleDispoFn,
    acceptCourse: acceptFn,
    refuseCourse: vi.fn(),
    startCourse: vi.fn(),
    finishCourse: vi.fn(),
    cancelTrajet: vi.fn(),
    issueBon: vi.fn(),
    refresh: vi.fn(),
    clearFeedback: vi.fn(),
  }),
}));

describe('ChauffeurWorkspacePage', () => {
  it('displays proposed rides, opens map route, accepts rides, and switches to admin supervision', async () => {
    const user = userEvent.setup();
    render(
      <ChauffeurWorkspacePage
        user={mockAdminUser}
        token="jwt-token"
        onBackToProfile={vi.fn()}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Mon Espace Chauffeur' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /En ligne/i }));
    expect(toggleDispoFn).toHaveBeenCalledWith('hors_service');

    await user.click(
      screen.getAllByRole('button', {
        name: /12 Rue de la République, Saint-Denis → 3 Esplanade Jean Moulin, Bobigny/i,
      })[1],
    );
    expect(screen.getByLabelText("Résumé de l'itinéraire calculé")).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Accepter' }));
    expect(acceptFn).toHaveBeenCalledWith(mockTrajetEnAttente.id_trajet);

    // Without RGPD consent checkbox checked, pushing position is blocked
    await user.click(screen.getByRole('button', { name: 'Avancer sur le trajet' }));
    expect(vi.mocked(mobiliteService.updateTrajetPosition)).not.toHaveBeenCalled();

    // After explicit RGPD opt-in, pushing position succeeds
    await user.click(screen.getByLabelText(/partage GPS en direct/i));
    await user.click(screen.getByRole('button', { name: 'Avancer sur le trajet' }));
    expect(vi.mocked(mobiliteService.updateTrajetPosition)).toHaveBeenCalledTimes(1);

    // Clicking "Partager ma position GPS" without navigator.geolocation shows notice, and unchecking stops
    await user.click(screen.getByRole('button', { name: 'Partager ma position GPS' }));
    await user.click(screen.getByLabelText(/partage GPS en direct/i));

    await user.click(screen.getByRole('button', { name: 'Supervision Admin' }));
    expect(
      screen.getByRole('heading', { name: /Supervision Administrateur/i }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Carte de supervision admin')).toBeInTheDocument();
  });
});
