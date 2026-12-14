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

export interface UserRead {
  id_utilisateur: number;
  nom: string;
  prenom: string;
  email: string;
  telephone?: string | null;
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

export interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  user: UserRead;
}

export type OAuthProviderId = 'google' | 'indeed' | 'france_identite' | 'linkedin';

export interface OAuthProviderInfo {
  id: OAuthProviderId;
  label: string;
  configured: boolean;
  required_env_vars: string[];
  availability_note?: string | null;
}

export interface OAuthAuthorizeResponse {
  provider: OAuthProviderId;
  authorization_url: string;
}
