export type TypeProfil = 'usager' | 'chauffeur' | 'partenaire' | 'admin';

export interface UsagerProfile {
  statut_prioritaire: boolean;
  besoin_pmr: boolean;
}

export interface ChauffeurProfile {
  num_permis: string;
  num_carte_vtc?: string | null;
  en_insertion: boolean;
  statut_activite: string;
}

export type StatutUsager =
  | 'habitant'
  | 'jeune'
  | 'etudiant'
  | 'demandeur_emploi'
  | 'porteur_projet'
  | 'senior';

export interface UserRead {
  id_utilisateur: number;
  nom: string;
  prenom: string;
  email: string;
  telephone?: string | null;
  date_naissance?: string | null;
  commune_residence?: string | null;
  statut?: string | null;
  centres_interet?: string | null;
  type_profil: TypeProfil;
  date_creation: string;
  usager_profile?: UsagerProfile | null;
  chauffeur_profile?: ChauffeurProfile | null;
}

export interface LoginCredentialsDTO {
  email: string;
  mot_de_passe: string;
}

export interface RegisterUserDTO {
  nom: string;
  prenom: string;
  email: string;
  telephone?: string;
  type_profil?: Exclude<TypeProfil, 'admin'>;
  mot_de_passe: string;
  consentement_rgpd: boolean;
  usager_profile?: UsagerProfile;
  chauffeur_profile?: ChauffeurProfile;
}

export interface UpdateUserDTO {
  nom?: string;
  prenom?: string;
  telephone?: string | null;
  date_naissance?: string | null;
  commune_residence?: string | null;
  statut?: string | null;
  centres_interet?: string | null;
  usager_profile?: UsagerProfile | null;
  chauffeur_profile?: ChauffeurProfile | null;
}

export interface ChangePasswordDTO {
  current_password: string;
  new_password: string;
}

export interface ForgotPasswordDTO {
  email: string;
}

export interface ForgotPasswordResponse {
  message: string;
  reset_token?: string | null;
}

export interface ResetPasswordDTO {
  token: string;
  new_password: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  user: UserRead;
}
