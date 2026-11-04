import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { LocationPoint, LocationCategory } from '../../types/location';
import { CATEGORY_CONFIG } from './categoryConfig';
import { LocationCard } from './LocationCard';

export interface DarkMapProps {
  locations: LocationPoint[];
  loading?: boolean;
  selectedLocation?: LocationPoint | null;
  onSelectLocation?: (location: LocationPoint | null) => void;
  selectedCategory?: LocationCategory | '';
  onCategoryChange?: (category: LocationCategory | '') => void;
}

const CATEGORIES: { key: LocationCategory | ''; label: string }[] = [
  { key: '', label: 'Tous' },
  { key: 'hub_jeunesse', label: 'Hub Jeunesse' },
  { key: 'espace_numerique', label: 'Espace Numérique' },
  { key: 'proximite', label: 'Proximité' },
  { key: 'formation', label: 'Formation' },
  { key: 'entrepreneuriat', label: 'Entrepreneuriat' },
];

function createCustomIcon(category: LocationCategory, isSelected: boolean): L.DivIcon {
  const cfg = CATEGORY_CONFIG[category] ?? {
    accentColor: '#14b8a6',
    label: category,
  };
  const size = isSelected ? 34 : 26;
  const pulseR = isSelected ? '14' : '10';

  const svg = `
    <div style="position: relative; width: ${size}px; height: ${size}px; display: flex; align-items: center; justify-content: center;">
      ${
        isSelected
          ? `<span style="position: absolute; width: 100%; height: 100%; border-radius: 9999px; background-color: ${cfg.accentColor}; opacity: 0.4; animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;"></span>`
          : ''
      }
      <svg width="${size}" height="${size}" viewBox="0 0 40 40" style="filter: drop-shadow(0 0 ${
        isSelected ? '8px' : '4px'
      } ${cfg.accentColor}cc);">
        <circle cx="20" cy="20" r="${pulseR}" fill="${cfg.accentColor}" fill-opacity="${
          isSelected ? '0.95' : '0.85'
        }" stroke="#09090b" stroke-width="3" />
        <circle cx="20" cy="20" r="4" fill="#ffffff" />
      </svg>
    </div>
  `;

  return L.divIcon({
    html: svg,
    className: 'custom-dark-pin',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

export const DarkMap: React.FC<DarkMapProps> = ({
  locations,
  loading = false,
  selectedLocation: controlledSelectedLocation,
  onSelectLocation,
  selectedCategory: controlledCategory,
  onCategoryChange,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());

  const [internalSelectedLocation, setInternalSelectedLocation] = useState<LocationPoint | null>(null);
  const [internalCategory, setInternalCategory] = useState<LocationCategory | ''>('');

  const currentCategory = controlledCategory !== undefined ? controlledCategory : internalCategory;
  const currentSelectedLocation =
    controlledSelectedLocation !== undefined ? controlledSelectedLocation : internalSelectedLocation;

  const handleCategorySelect = (cat: LocationCategory | '') => {
    if (onCategoryChange) {
      onCategoryChange(cat);
    } else {
      setInternalCategory(cat);
    }
  };

  const handleLocationSelect = useCallback(
    (loc: LocationPoint | null) => {
      if (onSelectLocation) {
        onSelectLocation(loc);
      } else {
        setInternalSelectedLocation(loc);
      }
    },
    [onSelectLocation]
  );

  const filteredLocations = useMemo(() => {
    if (!currentCategory) return locations;
    return locations.filter((l) => l.category === currentCategory);
  }, [locations, currentCategory]);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    try {
      const map = L.map(mapContainerRef.current, {
        center: [48.8566, 2.3522],
        zoom: 6,
        zoomControl: false,
      });

      L.control.zoom({ position: 'bottomright' }).addTo(map);

      // CartoDB Dark Matter tile layer
      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 19,
      }).addTo(map);

      mapInstanceRef.current = map;
    } catch {
      // In non-DOM/test environments where Leaflet cannot initialize completely, fail safely
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update Markers
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Clear existing markers
    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current.clear();

    const bounds: L.LatLngExpression[] = [];

    filteredLocations.forEach((location) => {
      const isSelected = currentSelectedLocation?.id === location.id;
      const icon = createCustomIcon(location.category, isSelected);

      try {
        const marker = L.marker([location.latitude, location.longitude], { icon }).addTo(map);

        const categoryConfig = CATEGORY_CONFIG[location.category];
        const popupContent = `
          <div style="background: #09090b; color: #f4f4f5; padding: 8px; border-radius: 8px; font-family: sans-serif; font-size: 12px; min-width: 160px;">
            <div style="font-weight: 600; margin-bottom: 4px; color: #fff;">${location.name}</div>
            <div style="color: ${categoryConfig?.accentColor || '#14b8a6'}; font-size: 11px; margin-bottom: 6px;">${categoryConfig?.label || location.category}</div>
            <div style="color: #a1a1aa; font-size: 11px;">${location.address}</div>
          </div>
        `;
        marker.bindPopup(popupContent, {
          className: 'dark-map-popup',
        });

        marker.on('click', () => {
          handleLocationSelect(location);
        });

        markersRef.current.set(location.id, marker);
        bounds.push([location.latitude, location.longitude]);
      } catch {
        // safe fallback
      }
    });

    if (bounds.length > 0 && !currentSelectedLocation) {
      try {
        map.fitBounds(L.latLngBounds(bounds), { padding: [40, 40], maxZoom: 13 });
      } catch {
        // ignore fitBounds in JSDOM
      }
    }
  }, [filteredLocations, currentSelectedLocation, handleLocationSelect]);

  // Recenter / flyTo selected location
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !currentSelectedLocation) return;

    try {
      map.flyTo([currentSelectedLocation.latitude, currentSelectedLocation.longitude], 14, {
        duration: 1.2,
      });

      const activeMarker = markersRef.current.get(currentSelectedLocation.id);
      if (activeMarker) {
        activeMarker.openPopup();
      }
    } catch {
      // ignore in tests
    }
  }, [currentSelectedLocation]);

  return (
    <div className="flex flex-col lg:flex-row gap-6 w-full h-full min-h-[640px] text-zinc-100">
      {/* Sidebar: Filters & List */}
      <div className="w-full lg:w-96 flex flex-col gap-4 shrink-0">
        {/* Category Pills */}
        <div className="flex flex-wrap gap-1.5 p-1.5 bg-zinc-900/90 rounded-2xl border border-zinc-800/80 shadow-lg backdrop-blur-md">
          {CATEGORIES.map((cat) => {
            const isActive = currentCategory === cat.key;
            return (
              <button
                key={cat.key || 'all'}
                data-testid={`category-filter-${cat.key || 'all'}`}
                onClick={() => handleCategorySelect(cat.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-xl transition-all duration-200 cursor-pointer ${
                  isActive
                    ? 'bg-zinc-800 text-white shadow-sm ring-1 ring-white/20'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Location List Panel */}
        <div className="flex-1 flex flex-col min-h-0 bg-zinc-950/60 rounded-2xl border border-zinc-900/90 p-4 overflow-hidden backdrop-blur-md">
          <div className="flex items-center justify-between mb-3 px-1">
            <h3 className="text-xs uppercase tracking-wider font-semibold text-zinc-400">
              Lieux disponibles ({filteredLocations.length})
            </h3>
            {currentSelectedLocation && (
              <button
                onClick={() => handleLocationSelect(null)}
                className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer"
              >
                Désélectionner
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 focus:outline-none">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-16 text-zinc-400 gap-3">
                <div className="w-7 h-7 border-2 border-emerald-500/20 border-t-emerald-400 rounded-full animate-spin" />
                <span className="text-xs">Chargement des lieux...</span>
              </div>
            ) : filteredLocations.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-zinc-500 gap-2 border border-dashed border-zinc-800/60 rounded-xl">
                <p className="text-xs">Aucun lieu trouvé dans cette catégorie.</p>
              </div>
            ) : (
              filteredLocations.map((loc) => (
                <LocationCard
                  key={loc.id}
                  location={loc}
                  isSelected={currentSelectedLocation?.id === loc.id}
                  onSelect={handleLocationSelect}
                />
              ))
            )}
          </div>
        </div>
      </div>

      {/* Main Map Canvas */}
      <div className="flex-1 relative rounded-2xl border border-zinc-800/80 bg-zinc-950 overflow-hidden shadow-2xl min-h-[420px]">
        <div
          ref={mapContainerRef}
          data-testid="dark-map-container"
          className="w-full h-full min-h-[420px] bg-zinc-950"
        />

        {/* Subtle overlay gradient & status */}
        <div className="absolute top-4 left-4 z-[400] pointer-events-none">
          <div className="bg-zinc-900/90 border border-zinc-800/90 backdrop-blur-md px-3 py-1.5 rounded-xl shadow-lg flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-medium text-zinc-300">Cartographie OpenStreetMap Dark</span>
          </div>
        </div>
      </div>
    </div>
  );
};
