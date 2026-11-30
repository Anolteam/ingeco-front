export type TypeEvenement =
  | 'emploi'
  | 'formation'
  | 'culture'
  | 'jeunesse'
  | 'entrepreneuriat'
  | 'numerique';

export type FormatEvenement = 'atelier' | 'masterclass' | 'forum' | 'reunion_information' | 'autre';

export type PublicCible = 'tous' | 'jeunes' | 'adultes_insertion' | 'porteurs_projets' | 'habitants';

export type StatutInscription = 'confirmee' | 'annulee' | 'present';

export interface Evenement {
  id_evenement: number;
  titre: string;
  description?: string | null;
  type_evenement: TypeEvenement;
  format_evenement: FormatEvenement;
  /** Local date-time without timezone, e.g. "2026-12-02T14:00:00". */
  date_debut: string;
  date_fin?: string | null;
  lieu: string;
  informations_acces?: string | null;
  intervenants: string[];
  nb_places_max: number;
  public_cible: PublicCible;
  created_by: number | null;
  nb_inscrits: number;
  places_restantes: number;
  complet: boolean;
}

export interface CreateEvenementDTO {
  titre: string;
  description?: string | null;
  type_evenement: TypeEvenement;
  format_evenement?: FormatEvenement;
  date_debut: string;
  date_fin?: string | null;
  lieu: string;
  informations_acces?: string | null;
  intervenants?: string[];
  nb_places_max?: number;
  public_cible?: PublicCible;
}

export type UpdateEvenementDTO = Partial<CreateEvenementDTO>;

export interface EvenementFilters {
  type_evenement?: TypeEvenement;
  format_evenement?: FormatEvenement;
  public_cible?: PublicCible;
  /** Inclusive start day, "YYYY-MM-DD". */
  date_min?: string;
  /** Inclusive end day, "YYYY-MM-DD". */
  date_max?: string;
  search?: string;
  a_venir?: boolean;
}

export interface Inscription {
  id_inscription: number;
  id_evenement: number;
  id_utilisateur: number;
  date_inscription: string;
  statut_inscription: StatutInscription;
}

export type CategorieActualite = 'article' | 'alerte_recrutement' | 'nouveaute_partenaire';

export interface Actualite {
  id_actualite: number;
  titre: string;
  contenu: string;
  categorie: CategorieActualite;
  image_url?: string | null;
  source?: string | null;
  created_by: number | null;
  date_publication: string;
}

export interface CreateActualiteDTO {
  titre: string;
  contenu: string;
  categorie?: CategorieActualite;
  image_url?: string | null;
  source?: string | null;
}

export interface ActualiteFilters {
  categorie?: CategorieActualite;
  search?: string;
}
