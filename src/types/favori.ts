export type TypeEntiteFavori =
  | 'emploi'
  | 'formation'
  | 'evenement'
  | 'atelier'
  | 'guide_pratique';

export interface FavoriRead {
  id_favori: number;
  id_utilisateur: number;
  type_entite: TypeEntiteFavori;
  id_entite: number;
  date_ajout: string;
}

export interface CreateFavoriDTO {
  type_entite: TypeEntiteFavori;
  id_entite: number;
}
