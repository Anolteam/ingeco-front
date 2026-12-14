export type TypeProfil = 'usager' | 'chauffeur' | 'partenaire' | 'moderateur' | 'admin';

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

export type RoleDemande = 'chauffeur' | 'partenaire';
export type StatutRoleRequest = 'en_attente' | 'approuvee' | 'refusee';

export interface RoleRequestRead {
  id_demande: number;
  id_utilisateur: number;
  nom_utilisateur: string;
  email_utilisateur: string;
  role_actuel: TypeProfil;
  role_souhaite: RoleDemande;
  motivation: string;
  offre_proposee: string;
  structure_nom?: string | null;
  telephone_contact?: string | null;
  statut: StatutRoleRequest;
  commentaire_moderation?: string | null;
  date_creation: string;
  date_decision?: string | null;
}

export interface CreateRoleRequestDTO {
  role_souhaite: RoleDemande;
  motivation: string;
  offre_proposee: string;
  structure_nom?: string;
  telephone_contact?: string;
}

export interface RoleRequestDecisionDTO {
  statut: 'approuvee' | 'refusee';
  commentaire_moderation?: string;
}

export interface UserProfileUpdateDTO {
  nom?: string;
  prenom?: string;
  telephone?: string | null;
  commune_residence?: string | null;
}

export interface UserDataExport {
  exported_at: string;
  legal_basis_notice: string;
  profile: UserRead;
  demarches: Array<Record<string, unknown>>;
  favoris: Array<Record<string, unknown>>;
  role_requests: Array<Record<string, unknown>>;
  points_proposes: Array<Record<string, unknown>>;
  live_tracking_policy: string;
}
