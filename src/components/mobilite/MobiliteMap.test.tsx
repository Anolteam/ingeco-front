import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockItineraire, mockPoints } from '../../test/mobiliteFixtures';
import { CARTO_DARK_TILE_URL } from '../../utils/mobilite';
import { MobiliteMap } from './MobiliteMap';

const zoomControlMock = vi.fn<(...args: unknown[]) => { addTo: ReturnType<typeof vi.fn> }>(() => ({
  addTo: vi.fn(),
}));
const flyToMock = vi.fn();
const fitBoundsMock = vi.fn();
const setTileUrlMock = vi.fn();
const tileLayerMock = vi.fn<
  (...args: unknown[]) => { addTo: ReturnType<typeof vi.fn>; setUrl: ReturnType<typeof vi.fn> }
>(() => ({
  addTo: vi.fn(() => ({ setUrl: setTileUrlMock })),
  setUrl: setTileUrlMock,
}));
const polylineMock = vi.fn<(...args: unknown[]) => { addTo: ReturnType<typeof vi.fn> }>(() => ({
  addTo: vi.fn(),
}));
const circleMock = vi.fn<(...args: unknown[]) => { addTo: ReturnType<typeof vi.fn> }>(() => ({
  addTo: vi.fn(),
}));
const markerMock = vi.fn<
  (...args: unknown[]) => {
    bindPopup: ReturnType<typeof vi.fn>;
    on: ReturnType<typeof vi.fn>;
    addTo: ReturnType<typeof vi.fn>;
  }
>(() => ({
  bindPopup: vi.fn().mockReturnThis(),
  on: vi.fn().mockReturnThis(),
  addTo: vi.fn().mockReturnThis(),
}));

vi.mock('leaflet', () => ({
  default: {
    map: vi.fn(() => ({
      stop: vi.fn(),
      remove: vi.fn(),
      invalidateSize: vi.fn(),
      flyTo: (...args: unknown[]) => flyToMock(...args),
      fitBounds: (...args: unknown[]) => fitBoundsMock(...args),
    })),
    control: {
      zoom: (...args: unknown[]) => zoomControlMock(...args),
    },
    tileLayer: (...args: unknown[]) => tileLayerMock(...args),
    layerGroup: vi.fn(() => ({
      addTo: vi.fn().mockReturnThis(),
      clearLayers: vi.fn(),
    })),
    divIcon: vi.fn((opts: unknown) => opts),
    marker: (...args: unknown[]) => markerMock(...args),
    polyline: (...args: unknown[]) => polylineMock(...args),
    circle: (...args: unknown[]) => circleMock(...args),
    latLngBounds: vi.fn((b: unknown) => b),
  },
}));

describe('MobiliteMap', () => {
  afterEach(() => {
    delete document.documentElement.dataset.theme;
  });

  it('renders map canvas, points list, and route summary with CARTO API key', async () => {
    const user = userEvent.setup();
    const onSelectPoint = vi.fn();

    render(
      <MobiliteMap
        points={mockPoints}
        selectedPoint={mockPoints[0]}
        onSelectPoint={onSelectPoint}
        itineraire={mockItineraire}
        statutTrajet="en_cours"
        nomChauffeur="Moussa Diallo"
        tileApiKey="test-key"
      />,
    );

    expect(screen.getByTestId('mobilite-map-canvas')).toBeInTheDocument();
    expect(tileLayerMock).toHaveBeenCalledWith(
      expect.stringContaining('?key=test-key'),
      expect.any(Object),
    );
    expect(screen.getByLabelText("Résumé de l'itinéraire calculé")).toBeInTheDocument();
    expect(screen.getByText(/Moussa Diallo en route/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Station Vélib/i }));
    expect(onSelectPoint).toHaveBeenCalledWith(mockPoints[1]);
  });

  it('renders 100vw x 100dvh fullscreen container with bottomright zoom controls', () => {
    const { container } = render(
      <MobiliteMap points={mockPoints} itineraire={mockItineraire} fullScreen />,
    );

    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.className).toContain('h-dvh');
    expect(wrapper.className).toContain('w-screen');
    expect(screen.getByLabelText("Résumé de l'itinéraire calculé")).toBeInTheDocument();
  });

  it('omits Leaflet zoom controls when hideZoomControl is true on fullscreen mobile maps', () => {
    zoomControlMock.mockClear();
    render(<MobiliteMap points={mockPoints} fullScreen hideZoomControl />);
    expect(zoomControlMock).not.toHaveBeenCalled();

    render(<MobiliteMap points={mockPoints} fullScreen hideZoomControl={false} />);
    expect(zoomControlMock).toHaveBeenCalledWith({ position: 'bottomright' });
  });

  it('renders user geolocation marker and real-time driver ETA & progress bar', () => {
    markerMock.mockClear();
    render(
      <MobiliteMap
        points={[]}
        itineraire={mockItineraire}
        userLocation={{
          latitude: 48.9362,
          longitude: 2.3574,
          address: '12 Rue de la République, 93200 Saint-Denis',
          updatedAt: Date.now(),
        }}
        liveTracking={{
          id_trajet: 12,
          statut_trajet: 'en_cours',
          latitude: 48.921,
          longitude: 2.405,
          distance_restante_km: 3.4,
          eta_minutes: 7,
          progression_pct: 64,
          source_position: 'gps_chauffeur',
          updated_at: '2026-12-13T12:00:00Z',
          nom_chauffeur: 'Moussa Diallo',
        }}
        liveConnectionState="live"
      />,
    );

    expect(screen.getByText('En direct')).toBeInTheDocument();
    expect(screen.getByText(/3\.4 km restants · ~7 min/i)).toBeInTheDocument();
    expect(screen.getByText(/Moussa Diallo \(64%\)/i)).toBeInTheDocument();
    expect(screen.getByLabelText('Progression de la course en direct')).toBeInTheDocument();
    expect(markerMock).toHaveBeenCalledWith([48.921, 2.405], expect.any(Object));
    expect(markerMock).toHaveBeenCalledWith(
      [48.9362, 2.3574],
      expect.objectContaining({ zIndexOffset: 1000 }),
    );
  });

  it('switches CARTO basemap tiles to dark_all when the site is in dark mode', async () => {
    tileLayerMock.mockClear();
    setTileUrlMock.mockClear();
    document.documentElement.dataset.theme = 'dark';

    const { container } = render(<MobiliteMap points={mockPoints} fullScreen />);

    expect(container.firstElementChild).toHaveAttribute('data-map-theme', 'dark');
    expect(tileLayerMock).toHaveBeenCalledWith(
      expect.stringContaining(CARTO_DARK_TILE_URL),
      expect.any(Object),
    );

    act(() => {
      document.documentElement.dataset.theme = 'light';
    });
    await waitFor(() =>
      expect(container.firstElementChild).toHaveAttribute('data-map-theme', 'light'),
    );
    expect(setTileUrlMock).toHaveBeenCalled();
  });

  it('centers on userLocation dot via flyTo without fitBounds overriding when points are displayed', () => {
    flyToMock.mockClear();
    fitBoundsMock.mockClear();
    markerMock.mockClear();

    const elProto = HTMLElement.prototype;
    const origClientWidth = Object.getOwnPropertyDescriptor(elProto, 'clientWidth');
    Object.defineProperty(elProto, 'clientWidth', { configurable: true, value: 390 });

    try {
      const { rerender } = render(<MobiliteMap points={mockPoints} fullScreen userLocation={null} />);

      flyToMock.mockClear();
      fitBoundsMock.mockClear();

      rerender(
        <MobiliteMap
          points={mockPoints}
          fullScreen
          userLocation={{
            latitude: 48.9362,
            longitude: 2.3574,
            address: '12 Rue de la République, 93200 Saint-Denis',
            focusSeq: 1,
            updatedAt: 123456,
          }}
        />,
      );

      expect(markerMock).toHaveBeenCalledWith(
        [48.9362, 2.3574],
        expect.objectContaining({ zIndexOffset: 1000 }),
      );
      expect(flyToMock).toHaveBeenCalledWith([48.9362, 2.3574], 15, { duration: 0.45 });
      expect(fitBoundsMock).not.toHaveBeenCalled();

      // Background watchPosition refinement moves marker without stealing user camera pan/zoom
      flyToMock.mockClear();
      rerender(
        <MobiliteMap
          points={mockPoints}
          fullScreen
          userLocation={{
            latitude: 48.9375,
            longitude: 2.359,
            address: '12 Rue de la République, 93200 Saint-Denis',
            focusSeq: 1,
            updatedAt: 123456,
          }}
        />,
      );

      expect(markerMock).toHaveBeenCalledWith(
        [48.9375, 2.359],
        expect.objectContaining({ zIndexOffset: 1000 }),
      );
      expect(flyToMock).not.toHaveBeenCalled();
    } finally {
      if (origClientWidth) {
        Object.defineProperty(elProto, 'clientWidth', origClientWidth);
      } else {
        delete (elProto as unknown as Record<string, unknown>).clientWidth;
      }
    }
  });

  it('draws 15 km crow-flies radius circle and highlights nearby vs out-of-range points', () => {
    circleMock.mockClear();
    markerMock.mockClear();

    const farPoint = {
      ...mockPoints[0],
      id_point: 99,
      nom: 'Pôle Noisy-le-Grand (> 15 km)',
      commune: 'Noisy-le-Grand',
      code_postal: '93160',
      latitude: 48.8398,
      longitude: 2.5504,
    };

    render(
      <MobiliteMap
        points={[farPoint, ...mockPoints]}
        userLocation={{
          latitude: 48.9362,
          longitude: 2.3574,
          address: '12 Rue de la République, 93200 Saint-Denis',
          focusSeq: 1,
          updatedAt: 123456,
        }}
      />,
    );

    expect(circleMock).toHaveBeenCalledWith(
      [48.9362, 2.3574],
      expect.objectContaining({ radius: 15000 }),
    );
    expect(screen.getAllByText(/À proximité ·/i).length).toBe(2);
    const listButtons = screen.getAllByRole('button');
    expect(listButtons[0]).toHaveTextContent("Station Vélib' Basilique");
    expect(listButtons[2]).toHaveTextContent('Pôle Noisy-le-Grand (> 15 km)');
    expect(markerMock).toHaveBeenCalledWith(
      [48.8398, 2.5504],
      expect.objectContaining({
        icon: expect.objectContaining({
          html: expect.stringContaining('opacity:0.45'),
        }),
      }),
    );
  });
});
