import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { LocationCard } from './LocationCard';
import type { LocationPoint } from '../../types/location';

describe('LocationCard', () => {
  const mockLocation: LocationPoint = {
    id: 'loc-1',
    name: 'Espace Numérique Centre',
    category: 'espace_numerique',
    address: '10 Rue de la Paix',
    city: 'Paris',
    latitude: 48.868,
    longitude: 2.332,
    description: 'Accès libre aux outils numériques et ateliers.',
  };

  it('renders location name, category label, address and description', () => {
    render(<LocationCard location={mockLocation} />);

    expect(screen.getByText('Espace Numérique Centre')).toBeInTheDocument();
    expect(screen.getByText('Espace Numérique')).toBeInTheDocument();
    expect(screen.getByText(/10 Rue de la Paix, Paris/)).toBeInTheDocument();
    expect(screen.getByText('Accès libre aux outils numériques et ateliers.')).toBeInTheDocument();
  });

  it('triggers onSelect when clicked', () => {
    const onSelect = vi.fn();
    render(<LocationCard location={mockLocation} onSelect={onSelect} />);

    fireEvent.click(screen.getByRole('button'));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(mockLocation);
  });

  it('triggers onSelect with Enter key', () => {
    const onSelect = vi.fn();
    render(<LocationCard location={mockLocation} onSelect={onSelect} />);

    const card = screen.getByRole('button');
    fireEvent.keyDown(card, { key: 'Enter', code: 'Enter' });
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(mockLocation);
  });

  it('applies selected styles and shows selected status badge', () => {
    render(<LocationCard location={mockLocation} isSelected={true} />);

    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Sélectionné sur la carte')).toBeInTheDocument();
  });
});
