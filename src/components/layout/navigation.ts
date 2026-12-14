import { Calendar, Home, LayoutGrid, User, type LucideIcon } from 'lucide-react';

export type NavTabId = 'accueil' | 'services' | 'agenda' | 'profil';
export type PrimaryTabId = NavTabId | 'offers' | 'mobilite';
export type ServiceSubId =
  | 'formation'
  | 'jeunesse'
  | 'numerique'
  | 'depannage'
  | 'entrepreneuriat';
export type AppView =
  | PrimaryTabId
  | 'auth'
  | 'espace-chauffeur'
  | 'moderation'
  | 'droits-rgpd';

export interface DockItem {
  id: NavTabId;
  label: string;
  subtitle: string;
  icon: LucideIcon;
}

export const DOCK_ITEMS: readonly DockItem[] = [
  { id: 'accueil', label: 'Accueil', subtitle: 'Carte & Guichet territorial (93)', icon: Home },
  { id: 'services', label: 'Espaces', subtitle: 'Les espaces du territoire', icon: LayoutGrid },
  { id: 'agenda', label: 'Agenda', subtitle: 'Agenda & Actualités', icon: Calendar },
  { id: 'profil', label: 'Mon espace', subtitle: 'Profil, démarches & favoris', icon: User },
];

export const RETURN_LABELS: Record<PrimaryTabId, string> = {
  accueil: "Retour à l'accueil",
  offers: "Retour aux offres d'emploi",
  services: 'Retour aux espaces',
  agenda: "Retour à l'agenda",
  mobilite: 'Retour à la mobilité',
  profil: 'Retour à mon espace',
};

/**
 * Maps any application view to the corresponding top-level Figma navigation tab.
 */
export function getActiveNavTab(view: AppView): NavTabId {
  if (view === 'accueil') return 'accueil';
  if (view === 'services' || view === 'offers' || view === 'mobilite') return 'services';
  if (view === 'agenda') return 'agenda';
  return 'profil';
}
