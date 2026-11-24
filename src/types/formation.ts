export type CategorieFormation = 'formation' | 'competences_cles' | 'remise_a_niveau';

export const FORMATION_CATEGORIES: Record<CategorieFormation, string> = {
  formation: 'Formation',
  competences_cles: 'Compétences clés',
  remise_a_niveau: 'Remise à niveau',
};

export interface FormationInput {
  titre: string;
  description: string;
  objectifs: string;
  prerequis: string;
  duree: string;
  prise_en_charge_financiere: string;
  categorie: CategorieFormation;
}

export interface Formation extends FormationInput {
  id_formation: number;
  created_at: string;
  updated_at: string;
}

export interface FormationFilters {
  categorie?: CategorieFormation;
  search?: string;
}

export interface PreinscriptionInput {
  nom: string;
  prenom: string;
  email: string;
  telephone?: string | null;
  message?: string | null;
}

export interface Preinscription extends PreinscriptionInput {
  id_preinscription: number;
  id_formation: number;
  id_utilisateur: number;
  statut: StatutPreinscription;
  created_at: string;
  updated_at: string;
}

export type StatutPreinscription = 'nouvelle' | 'en_cours' | 'traitee' | 'refusee' | 'retiree';

export const PREINSCRIPTION_STATUTS: Record<StatutPreinscription, string> = {
  nouvelle: 'Nouvelle',
  en_cours: 'En cours',
  traitee: 'Traitée',
  refusee: 'Refusée',
  retiree: 'Retirée',
};

export interface PreinscriptionAdmin extends Preinscription {
  note_interne: string | null;
}

export interface PreinscriptionFilters {
  formation_id?: number;
  statut?: StatutPreinscription;
}

export interface PreinscriptionUpdate {
  statut?: Exclude<StatutPreinscription, 'retiree'>;
  note_interne?: string | null;
}
