import {
  Briefcase,
  Compass,
  GraduationCap,
  Handshake,
  Laptop,
  Megaphone,
  Newspaper,
  Palette,
  Rocket,
  type LucideIcon,
} from 'lucide-react';
import type {
  CategorieActualite,
  FormatEvenement,
  PublicCible,
  TypeEvenement,
} from '../../types/agenda';
import type { BadgeTone } from '../../utils/mobilite';

export const TYPE_EVENEMENT_META: Record<
  TypeEvenement,
  { label: string; icon: LucideIcon; tone: BadgeTone }
> = {
  emploi: { label: 'Emploi', icon: Briefcase, tone: 'brand' },
  formation: { label: 'Formation', icon: GraduationCap, tone: 'brand' },
  culture: { label: 'Culture', icon: Palette, tone: 'accent' },
  jeunesse: { label: 'Jeunesse', icon: Compass, tone: 'accent' },
  entrepreneuriat: { label: 'Entreprendre', icon: Rocket, tone: 'success' },
  numerique: { label: 'Numérique', icon: Laptop, tone: 'neutral' },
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
  { label: string; icon: LucideIcon; tone: BadgeTone }
> = {
  article: { label: 'Article', icon: Newspaper, tone: 'neutral' },
  alerte_recrutement: { label: 'On recrute', icon: Megaphone, tone: 'accent' },
  nouveaute_partenaire: { label: 'Partenaires', icon: Handshake, tone: 'brand' },
};

export const CATEGORIE_ACTUALITE_OPTIONS = Object.keys(
  CATEGORIE_ACTUALITE_META,
) as CategorieActualite[];
