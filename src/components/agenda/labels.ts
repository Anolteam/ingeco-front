import type {
  CategorieActualite,
  FormatEvenement,
  PublicCible,
  TypeEvenement,
} from '../../types/agenda';

/** FALC: every category comes with a short label and an explicit pictogram. */
export const TYPE_EVENEMENT_META: Record<
  TypeEvenement,
  { label: string; icon: string; badge: string; dot: string }
> = {
  emploi: {
    label: 'Emploi',
    icon: '💼',
    badge: 'bg-sky-50 text-sky-800 border-sky-200',
    dot: 'bg-sky-600',
  },
  formation: {
    label: 'Formation',
    icon: '🎓',
    badge: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    dot: 'bg-indigo-600',
  },
  culture: {
    label: 'Culture',
    icon: '🎭',
    badge: 'bg-rose-50 text-rose-800 border-rose-200',
    dot: 'bg-rose-600',
  },
  jeunesse: {
    label: 'Jeunesse',
    icon: '🧑‍🤝‍🧑',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    dot: 'bg-amber-600',
  },
  entrepreneuriat: {
    label: 'Entreprendre',
    icon: '🚀',
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dot: 'bg-emerald-600',
  },
  numerique: {
    label: 'Numérique',
    icon: '💻',
    badge: 'bg-teal-50 text-teal-800 border-teal-200',
    dot: 'bg-teal-600',
  },
};

export const TYPE_EVENEMENT_OPTIONS = Object.keys(TYPE_EVENEMENT_META) as TypeEvenement[];

export const FORMAT_LABELS: Record<FormatEvenement, string> = {
  atelier: 'Atelier',
  masterclass: 'Masterclass',
  forum: 'Forum',
  reunion_information: "Réunion d'information",
  autre: 'Autre',
};

export const PUBLIC_LABELS: Record<PublicCible, string> = {
  tous: 'Tout le monde',
  jeunes: 'Jeunes 16-25 ans',
  adultes_insertion: 'Adultes en insertion',
  porteurs_projets: 'Porteurs de projet',
  habitants: 'Habitants',
};

export const CATEGORIE_ACTUALITE_META: Record<
  CategorieActualite,
  { label: string; icon: string; badge: string }
> = {
  article: { label: 'Article', icon: '📰', badge: 'bg-slate-100 text-slate-800 border-slate-200' },
  alerte_recrutement: {
    label: 'On recrute',
    icon: '📣',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  nouveaute_partenaire: {
    label: 'Partenaires',
    icon: '🤝',
    badge: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  },
};

export const CATEGORIE_ACTUALITE_OPTIONS = Object.keys(
  CATEGORIE_ACTUALITE_META,
) as CategorieActualite[];

export const INPUT_CLASS =
  'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20';

export const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60';

export const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60';

export function chipClass(active: boolean): string {
  return [
    'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-1',
    active
      ? 'border-brand-700 bg-brand-700 text-white'
      : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100',
  ].join(' ');
}
