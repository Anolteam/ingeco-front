export type TypeContrat =
  | 'CDI'
  | 'CDD'
  | 'Alternance'
  | 'Stage'
  | 'Immersion PMSMP'
  | 'Temps partiel';

export type StatutOffre = 'active' | 'draft' | 'closed';

export interface Offer {
  id_offre: number;
  created_by: number | null;
  intitule_poste: string;
  description: string;
  type_contrat: TypeContrat;
  nom_entreprise: string;
  localisation: string;
  salaire?: string | null;
  niveau_etude_requis?: string | null;
  contact_recruteur?: string | null;
  date_publication: string;
  date_fermeture_candidature?: string | null;
  statut: StatutOffre;
  tags: string[];
  updated_at: string;
}

export interface CreateOfferDTO {
  intitule_poste: string;
  description: string;
  type_contrat: TypeContrat;
  nom_entreprise: string;
  localisation: string;
  salaire?: string | null;
  niveau_etude_requis?: string | null;
  contact_recruteur?: string | null;
  date_fermeture_candidature?: string | null;
  statut?: StatutOffre;
  tags?: string[];
}

export type UpdateOfferDTO = Partial<CreateOfferDTO>;

export interface OfferFilters {
  type_contrat?: TypeContrat | '';
  localisation?: string;
  search?: string;
}
