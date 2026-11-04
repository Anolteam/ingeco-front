import React from 'react';
import type { LocationPoint } from '../../types/location';
import { CATEGORY_CONFIG } from './categoryConfig';

export interface LocationCardProps {
  location: LocationPoint;
  isSelected?: boolean;
  onSelect?: (location: LocationPoint) => void;
}

export const LocationCard: React.FC<LocationCardProps> = ({
  location,
  isSelected = false,
  onSelect,
}) => {
  const config = CATEGORY_CONFIG[location.category] ?? {
    label: location.category,
    borderActive: 'border-teal-500/80',
    badgeBg: 'bg-teal-500/10',
    badgeText: 'text-teal-400',
    badgeBorder: 'border-teal-500/30',
    accentColor: '#14b8a6',
    glowClass: 'shadow-[0_0_15px_rgba(20,184,166,0.25)]',
  };

  const handleClick = () => {
    if (onSelect) {
      onSelect(location);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleClick();
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      data-testid={`location-card-${location.id}`}
      aria-pressed={isSelected}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={`group relative text-left p-4 rounded-xl border transition-all duration-200 cursor-pointer bg-zinc-900/80 hover:bg-zinc-800/80 backdrop-blur-sm ${
        isSelected
          ? `${config.borderActive} ${config.glowClass} bg-zinc-800/90 ring-1 ring-white/10`
          : 'border-zinc-800/80 hover:border-zinc-700/80 hover:shadow-md'
      }`}
    >
      <div className="flex items-start justify-between gap-3 mb-2">
        <h4 className="font-medium text-sm text-zinc-100 group-hover:text-white transition-colors line-clamp-1">
          {location.name}
        </h4>
        <span
          className={`shrink-0 px-2 py-0.5 text-[11px] font-medium rounded-full border ${config.badgeBg} ${config.badgeText} ${config.badgeBorder}`}
        >
          {config.label}
        </span>
      </div>

      <div className="flex items-center gap-1.5 text-xs text-zinc-400 mb-2">
        <svg
          className="w-3.5 h-3.5 shrink-0 text-zinc-500"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
          />
        </svg>
        <span className="line-clamp-1">
          {location.address}
          {location.city ? `, ${location.city}` : ''}
        </span>
      </div>

      {location.description && (
        <p className="text-xs text-zinc-400/90 line-clamp-2 leading-relaxed">
          {location.description}
        </p>
      )}

      {isSelected && (
        <div className="mt-2.5 flex items-center gap-1 text-[11px] font-medium text-zinc-300">
          <span
            className="w-1.5 h-1.5 rounded-full animate-pulse"
            style={{ backgroundColor: config.accentColor }}
          />
          <span>Sélectionné sur la carte</span>
        </div>
      )}
    </div>
  );
};
