import type { StatutOffre, TypeContrat } from '../../types/offer';

export const CONTRACT_OPTIONS: readonly TypeContrat[] = [
  'CDI',
  'CDD',
  'Alternance',
  'Stage',
  'Immersion PMSMP',
  'Temps partiel',
];

export const CONTRACT_BADGE_STYLES: Record<TypeContrat, string> = {
  CDI: 'bg-brand-50 text-brand-700 border-teal-200',
  CDD: 'bg-sky-50 text-sky-700 border-sky-200',
  Alternance: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Stage: 'bg-amber-50 text-amber-700 border-amber-200',
  'Immersion PMSMP': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Temps partiel': 'bg-slate-100 text-slate-700 border-slate-200',
};

export const STATUS_LABELS: Record<StatutOffre, string> = {
  active: 'Ouverte',
  draft: 'Brouillon',
  closed: 'Clôturée',
};

/** "16 novembre 2026" — dates come from the API as ISO strings. */
export function formatLongDate(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export type ContactKind = 'email' | 'phone' | 'text';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[\d\s.-]{8,}$/;

/** Tells how a recruiter contact can be reached, so it can be offered as a link. */
export function getContactKind(contact: string): ContactKind {
  const value = contact.trim();
  if (EMAIL_PATTERN.test(value)) {
    return 'email';
  }
  if (PHONE_PATTERN.test(value)) {
    return 'phone';
  }
  return 'text';
}
