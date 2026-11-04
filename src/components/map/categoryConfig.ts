import type { LocationCategory } from '../../types/location';

export interface CategoryVisualConfig {
  label: string;
  borderActive: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  accentColor: string;
  glowClass: string;
}

export const CATEGORY_CONFIG: Record<LocationCategory, CategoryVisualConfig> = {
  hub_jeunesse: {
    label: 'Hub Jeunesse',
    borderActive: 'border-emerald-500/80',
    badgeBg: 'bg-emerald-500/10',
    badgeText: 'text-emerald-400',
    badgeBorder: 'border-emerald-500/30',
    accentColor: '#10b981',
    glowClass: 'shadow-[0_0_15px_rgba(16,185,129,0.25)]',
  },
  espace_numerique: {
    label: 'Espace Numérique',
    borderActive: 'border-cyan-500/80',
    badgeBg: 'bg-cyan-500/10',
    badgeText: 'text-cyan-400',
    badgeBorder: 'border-cyan-500/30',
    accentColor: '#06b6d4',
    glowClass: 'shadow-[0_0_15px_rgba(6,182,212,0.25)]',
  },
  proximite: {
    label: 'Proximité',
    borderActive: 'border-amber-500/80',
    badgeBg: 'bg-amber-500/10',
    badgeText: 'text-amber-400',
    badgeBorder: 'border-amber-500/30',
    accentColor: '#f59e0b',
    glowClass: 'shadow-[0_0_15px_rgba(245,158,11,0.25)]',
  },
  formation: {
    label: 'Formation',
    borderActive: 'border-violet-500/80',
    badgeBg: 'bg-violet-500/10',
    badgeText: 'text-violet-400',
    badgeBorder: 'border-violet-500/30',
    accentColor: '#8b5cf6',
    glowClass: 'shadow-[0_0_15px_rgba(139,92,246,0.25)]',
  },
  entrepreneuriat: {
    label: 'Entrepreneuriat',
    borderActive: 'border-indigo-500/80',
    badgeBg: 'bg-indigo-500/10',
    badgeText: 'text-indigo-400',
    badgeBorder: 'border-indigo-500/30',
    accentColor: '#6366f1',
    glowClass: 'shadow-[0_0_15px_rgba(99,102,241,0.25)]',
  },
};
