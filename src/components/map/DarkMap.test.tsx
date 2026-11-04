import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { DarkMap } from './DarkMap';
import type { LocationPoint } from '../../types/location';

describe('DarkMap', () => {
  const mockLocations: LocationPoint[] = [
    {
      id: 'loc-1',
      name: 'Hub Jeunesse Nord',
      category: 'hub_jeunesse',
      address: '12 Avenue des Jeunes',
      city: 'Lille',
      latitude: 50.63,
      longitude: 3.06,
      description: 'Lieu de rencontre et de projets.',
    },
    {
      id: 'loc-2',
      name: 'Digital Lab Sud',
      category: 'espace_numerique',
      address: '5 Rue du Code',
      city: 'Lille',
      latitude: 50.62,
      longitude: 3.05,
      description: 'Fablab et ordinateurs connectés.',
    },
  ];

  it('renders loading state when loading is true', () => {
    render(<DarkMap locations={[]} loading={true} />);

    expect(screen.getByText(/Chargement des lieux/i)).toBeInTheDocument();
  });

  it('renders empty state when locations are empty and not loading', () => {
    render(<DarkMap locations={[]} loading={false} />);

    expect(screen.getByText(/Aucun lieu trouvé/i)).toBeInTheDocument();
  });

  it('renders map container, location cards and category filter pills', () => {
    render(<DarkMap locations={mockLocations} loading={false} />);

    expect(screen.getByTestId('dark-map-container')).toBeInTheDocument();
    expect(screen.getByText('Hub Jeunesse Nord')).toBeInTheDocument();
    expect(screen.getByText('Digital Lab Sud')).toBeInTheDocument();
    expect(screen.getByTestId('category-filter-all')).toBeInTheDocument();
    expect(screen.getByTestId('category-filter-hub_jeunesse')).toBeInTheDocument();
    expect(screen.getByTestId('category-filter-espace_numerique')).toBeInTheDocument();
  });

  it('filters locations by category pill click if uncontrolled or calls onCategoryChange', () => {
    const onCategoryChange = vi.fn();
    render(
      <DarkMap
        locations={mockLocations}
        loading={false}
        selectedCategory=""
        onCategoryChange={onCategoryChange}
      />
    );

    const hubButton = screen.getByTestId('category-filter-hub_jeunesse');
    fireEvent.click(hubButton);

    expect(onCategoryChange).toHaveBeenCalledWith('hub_jeunesse');
  });

  it('handles location card selection via onSelectLocation', () => {
    const onSelectLocation = vi.fn();
    render(
      <DarkMap
        locations={mockLocations}
        loading={false}
        onSelectLocation={onSelectLocation}
      />
    );

    const card = screen.getByTestId('location-card-loc-1');
    fireEvent.click(card);

    expect(onSelectLocation).toHaveBeenCalledWith(mockLocations[0]);
  });

  it('deselects location when clicking deselect button', () => {
    const onSelectLocation = vi.fn();
    render(
      <DarkMap
        locations={mockLocations}
        loading={false}
        selectedLocation={mockLocations[0]}
        onSelectLocation={onSelectLocation}
      />
    );

    const deselectButton = screen.getByRole('button', { name: /Désélectionner/i });
    fireEvent.click(deselectButton);

    expect(onSelectLocation).toHaveBeenCalledWith(null);
  });
});
