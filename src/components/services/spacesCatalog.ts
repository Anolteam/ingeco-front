import {
  Briefcase,
  Calendar,
  Compass,
  GraduationCap,
  HeartHandshake,
  Laptop,
  Navigation,
  Rocket,
  type LucideIcon,
} from 'lucide-react';
import { FIGMA_ASSETS } from '../../assets/figma';
import type { PrimaryTabId, ServiceSubId } from '../layout/navigation';

export interface SpaceDefinition {
  number: string;
  id: string;
  title: string;
  summary: string;
  image: string;
  targetTab?: PrimaryTabId;
  serviceId?: ServiceSubId;
  icon: LucideIcon;
  keywords: string;
}

export const SPACES_CATALOG: readonly SpaceDefinition[] = [
  {
    number: '01',
    id: 'emploi-opportunites',
    title: 'Emploi & opportunités',
    summary: "Offres d'emploi, alternance et immersion près de chez vous.",
    image: FIGMA_ASSETS.spaceEmploi,
    targetTab: 'offers',
    icon: Briefcase,
    keywords: 'emploi travail offre cdi cdd alternance stage pmsmp france travail',
  },
  {
    number: '02',
    id: 'formation-reussite',
    title: 'Formation - Potentiel réussite',
    summary: 'Des formations financées pour apprendre un métier ou se remettre à niveau.',
    image: FIGMA_ASSETS.spaceFormation,
    serviceId: 'formation',
    icon: GraduationCap,
    keywords: 'formation diplôme fle compétence soft skills remise à niveau',
  },
  {
    number: '03',
    id: 'hub-jeunesse',
    title: 'Hub jeunesse',
    summary: "Pour les 16-25 ans : aides, ateliers et projets à l'étranger.",
    image: FIGMA_ASSETS.spaceJeunesse,
    serviceId: 'jeunesse',
    icon: Compass,
    keywords: 'jeune jeunesse permis erasmus atelier cv entretien mission locale',
  },
  {
    number: '04',
    id: 'acces-numerique',
    title: 'Espace de travail & accès numérique',
    summary: 'Postes informatiques, impression, initiation IA utile et réservation de créneau.',
    image: FIGMA_ASSETS.spaceNumerique,
    serviceId: 'numerique',
    icon: Laptop,
    keywords: 'ordinateur imprimante coworking bureautique ia numérique réservation',
  },
  {
    number: '05',
    id: 'direct-depannage',
    title: "Service de proximité - Depann'Age",
    summary: 'Aide ménagère, courses solidaires et petits travaux à domicile à tarif solidaire.',
    image: FIGMA_ASSETS.spaceDepannage,
    serviceId: 'depannage',
    icon: HeartHandshake,
    keywords: 'ménage courses bricolage domicile senior aide proximité apa',
  },
  {
    number: '06',
    id: 'entrepreneuriat',
    title: 'Entrepreneuriat',
    summary: "De l'idée à l'immatriculation, avec les réseaux du 93.",
    image: FIGMA_ASSETS.spaceEntrepreneuriat,
    serviceId: 'entrepreneuriat',
    icon: Rocket,
    keywords: 'entreprise projet création adie bge micro-entreprise mentorat',
  },
  {
    number: '07',
    id: 'mobilite-inclusive',
    title: 'Mobilité inclusive',
    summary: 'Se déplacer pour travailler ou se former : carte, aides et transport solidaire.',
    image: FIGMA_ASSETS.spaceMobilite,
    targetTab: 'mobilite',
    icon: Navigation,
    keywords: 'mobilité transport navigo vélo garage permis trajet chauffeur',
  },
  {
    number: '08',
    id: 'agenda-actualites',
    title: 'Agenda & actualités',
    summary: 'Les nouvelles du territoire et les prochains rendez-vous.',
    image: FIGMA_ASSETS.spaceAgenda,
    targetTab: 'agenda',
    icon: Calendar,
    keywords: 'agenda calendrier atelier forum événement actualité recrutement',
  },
];
