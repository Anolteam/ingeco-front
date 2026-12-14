export type CategoriePointMobilite =
  | 'transport_commun'
  | 'velo_partage'
  | 'aide_navigo'
  | 'garage_solidaire'
  | 'auto_ecole_solidaire';

export type TypeDispositifMobilite =
  | 'aide_transport'
  | 'microcredit_vehicule'
  | 'garage_solidaire'
  | 'aide_permis';

export type StatutInsertionDiagnostic =
  | 'rsa_ass'
  | 'jeune_16_25'
  | 'demandeur_emploi'
  | 'salarie_insertion'
  | 'autre';

export type NiveauFrein = 'faible' | 'modere' | 'eleve';

export type StatutActiviteChauffeur = 'disponible' | 'hors_service';

export type StatutBonTransport = 'actif' | 'utilise' | 'expire';

export type StatutTrajet = 'en_attente' | 'confirmee' | 'en_cours' | 'terminee' | 'annulee';

export interface Itineraire {
  adresse_depart_resolue: string;
  adresse_arrivee_resolue: string;
  depart_lat: number;
  depart_lon: number;
  arrivee_lat: number;
  arrivee_lon: number;
  distance_km: number;
  duree_minutes: number;
  geometrie: Array<[number, number]>;
  etapes: string[];
  tarif_solidaire_estime: string | number;
  source_calcul: 'osrm' | 'estimation_locale';
}

export interface AdresseSuggestion {
  label: string;
  commune: string;
  code_postal: string;
  latitude: number;
  longitude: number;
  contexte: string;
  source: 'ban' | 'catalogue_93';
}

export type StatutValidationPoint = 'en_attente' | 'valide' | 'refuse';

export interface PointMobilite {
  id_point: number;
  nom: string;
  categorie: CategoriePointMobilite;
  description: string;
  adresse: string;
  commune: string;
  code_postal: string;
  latitude: number;
  longitude: number;
  accessible_pmr: boolean;
  horaires?: string | null;
  lien_externe?: string | null;
  created_by?: number | null;
  statut_validation?: StatutValidationPoint;
  motif_moderation?: string | null;
}

export interface CreatePointMobiliteDTO {
  nom: string;
  categorie: CategoriePointMobilite;
  description?: string;
  adresse: string;
  commune: string;
  code_postal: string;
  latitude: number;
  longitude: number;
  accessible_pmr?: boolean;
  horaires?: string | null;
  lien_externe?: string | null;
}

export interface ProposePointMobiliteDTO {
  nom: string;
  categorie: CategoriePointMobilite;
  description?: string;
  adresse: string;
  commune: string;
  code_postal: string;
  latitude?: number;
  longitude?: number;
  accessible_pmr?: boolean;
  horaires?: string | null;
  lien_externe?: string | null;
}

export interface PointModerationDecisionDTO {
  statut_validation: 'valide' | 'refuse';
  motif_moderation?: string;
}

export interface PointMobiliteFilters {
  categorie?: CategoriePointMobilite | '';
  commune?: string;
  accessible_pmr?: boolean;
  search?: string;
}

export interface DispositifMobilite {
  id_dispositif: number;
  titre: string;
  type_dispositif: TypeDispositifMobilite;
  organisme: string;
  description: string;
  criteres_eligibilite: string;
  montant_aide: string;
  etapes_demande: string[];
  lien_externe?: string | null;
  communes_couvertes: string[];
  created_by?: number | null;
}

export interface CreateDispositifMobiliteDTO {
  titre: string;
  type_dispositif: TypeDispositifMobilite;
  organisme: string;
  description: string;
  criteres_eligibilite: string;
  montant_aide: string;
  etapes_demande: string[];
  lien_externe?: string | null;
  communes_couvertes: string[];
}

export interface DispositifMobiliteFilters {
  type_dispositif?: TypeDispositifMobilite | '';
  search?: string;
}

export interface SolutionRecommandee {
  categorie: string;
  titre: string;
  description: string;
  priorite: number;
}

export interface DiagnosticMobiliteCreateDTO {
  adresse_depart: string;
  adresse_destination_formation: string;
  intitule_formation: string;
  horaires_decales: boolean;
  permis_b: boolean;
  vehicule_personnel: boolean;
  besoin_pmr: boolean;
  statut_insertion: StatutInsertionDiagnostic;
}

export interface DiagnosticMobilite {
  id_diagnostic: number;
  id_utilisateur?: number | null;
  date_diagnostic: string;
  adresse_depart: string;
  adresse_destination_formation: string;
  intitule_formation: string;
  horaires_decales: boolean;
  permis_b: boolean;
  vehicule_personnel: boolean;
  besoin_pmr: boolean;
  statut_insertion: StatutInsertionDiagnostic;
  itineraire: Itineraire;
  niveau_frein: NiveauFrein;
  freins_identifies: string[];
  solutions_recommandees: SolutionRecommandee[];
}

export interface VehiculePayload {
  immatriculation: string;
  marque: string;
  modele: string;
  capacite: number;
  adapte_pmr: boolean;
}

export interface Vehicule extends VehiculePayload {
  id_vehicule: number;
}

export interface ChauffeurMobiliteProfil {
  id_chauffeur: number;
  num_permis: string;
  num_carte_vtc?: string | null;
  en_insertion: boolean;
  statut_activite: StatutActiviteChauffeur;
  zone_intervention: string;
  vehicule?: Vehicule | null;
}

export interface ChauffeurMobiliteProfilUpdateDTO {
  num_permis: string;
  num_carte_vtc?: string | null;
  en_insertion: boolean;
  zone_intervention: string;
  vehicule: VehiculePayload;
}

export interface BonTransport {
  id_bon: number;
  code_bon: string;
  montant_charge: string | number;
  date_emission: string;
  date_expiration: string;
  statut: StatutBonTransport;
  id_structure: number;
  id_usager: number;
  nom_structure: string;
}

export interface CreateTrajetDTO {
  adresse_depart: string;
  adresse_arrivee: string;
  date_heure_depart: string;
  besoin_pmr?: boolean;
  code_bon?: string | null;
  canal_reservation?: string;
  motif_deplacement?: string | null;
}

export interface TrajetReservation {
  id_trajet: number;
  canal_reservation: string;
  adresse_depart: string;
  adresse_arrivee: string;
  date_heure_depart: string;
  statut_trajet: StatutTrajet;
  tarif_total: string | number;
  reste_a_charger_usager: string | number;
  note_evaluation?: number | null;
  id_usager: number;
  id_chauffeur?: number | null;
  id_bon?: number | null;
  besoin_pmr: boolean;
  motif_deplacement?: string | null;
  itineraire: Itineraire;
  nom_usager?: string | null;
  nom_chauffeur?: string | null;
  vehicule_resume?: string | null;
  code_bon_applique?: string | null;
  montant_bon_applique: string | number;
  notifications: string[];
}

export interface CreateBonTransportDTO {
  id_usager: number;
  montant_charge: number;
  date_expiration: string;
  nom_structure?: string;
}

export interface TrajetFilters {
  date_depart?: string;
  statut?: StatutTrajet | '';
}

export interface UserGeoPosition {
  latitude: number;
  longitude: number;
  address: string;
  commune?: string;
  accuracy?: number;
  focusSeq?: number;
  updatedAt: number;
}

export interface TrajetSuiviLive {
  id_trajet: number;
  statut_trajet: StatutTrajet;
  latitude: number;
  longitude: number;
  heading?: number | null;
  speed_kmh?: number | null;
  distance_restante_km: number;
  eta_minutes: number;
  progression_pct: number;
  source_position: 'gps_chauffeur' | 'estimation';
  updated_at: string;
  nom_chauffeur?: string | null;
  vehicule_resume?: string | null;
}

export interface PositionChauffeurUpdateDTO {
  latitude: number;
  longitude: number;
  heading?: number | null;
  speed_kmh?: number | null;
}

export type LiveConnectionState = 'idle' | 'connecting' | 'live' | 'reconnecting' | 'polling';
