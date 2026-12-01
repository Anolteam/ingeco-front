export type TypeDemarche =
  | 'candidature_emploi'
  | 'preinscription_formation'
  | 'demande_depannage'
  | 'reservation_espace'
  | 'orientation_projet';

export type StatutDemarche =
  | 'en_attente'
  | 'en_cours'
  | 'validee'
  | 'rejetee'
  | 'terminee';

export interface DemarcheRead {
  id_demarche: number;
  id_utilisateur: number;
  type_demarche: TypeDemarche;
  reference_id?: number | null;
  statut_demarche: StatutDemarche;
  date_mise_a_jour: string;
}

export interface CreateDemarcheDTO {
  type_demarche: TypeDemarche;
  reference_id?: number | null;
}

export interface UpdateDemarcheDTO {
  statut_demarche: StatutDemarche;
}

export interface DemarcheFilters {
  type_demarche?: TypeDemarche | '';
  statut_demarche?: StatutDemarche | '';
}
