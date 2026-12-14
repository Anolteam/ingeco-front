import type { UserRead } from '../types/auth';
import type {
  BonTransport,
  ChauffeurMobiliteProfil,
  DiagnosticMobilite,
  DispositifMobilite,
  Itineraire,
  PointMobilite,
  TrajetReservation,
} from '../types/mobilite';

export const mockItineraire: Itineraire = {
  adresse_depart_resolue: '12 Rue de la République — Saint-Denis (93200)',
  adresse_arrivee_resolue: '3 Esplanade Jean Moulin — Bobigny (93000)',
  depart_lat: 48.9362,
  depart_lon: 2.3574,
  arrivee_lat: 48.9086,
  arrivee_lon: 2.4452,
  distance_km: 8.45,
  duree_minutes: 18,
  geometrie: [
    [48.9362, 2.3574],
    [48.922, 2.401],
    [48.9086, 2.4452],
  ],
  etapes: [
    'Départ de Saint-Denis.',
    'Continuer sur Avenue Jean Jaurès (6350 m).',
    'Arrivée à Bobigny.',
  ],
  tarif_solidaire_estime: '8.07',
  source_calcul: 'osrm',
};

export const mockPoints: PointMobilite[] = [
  {
    id_point: 1,
    nom: 'Gare RER D Saint-Denis',
    categorie: 'transport_commun',
    description: 'Pôle RER D, Transilien H, Tram T1 et T8.',
    adresse: 'Place du Caquet',
    commune: 'Saint-Denis',
    code_postal: '93200',
    latitude: 48.9355,
    longitude: 2.3458,
    accessible_pmr: true,
    horaires: '05h00 - 01h00',
    lien_externe: 'https://www.iledefrance-mobilites.fr',
    created_by: 1,
  },
  {
    id_point: 2,
    nom: "Station Vélib' Basilique",
    categorie: 'velo_partage',
    description: 'Vélos mécaniques et électriques.',
    adresse: '2 Rue de la République',
    commune: 'Saint-Denis',
    code_postal: '93200',
    latitude: 48.9365,
    longitude: 2.3596,
    accessible_pmr: false,
    horaires: '24h/24',
    lien_externe: null,
    created_by: 1,
  },
];

export const mockDispositifs: DispositifMobilite[] = [
  {
    id_dispositif: 1,
    titre: 'Navigo Solidarité 75 % / Gratuité',
    type_dispositif: 'aide_transport',
    organisme: 'Île-de-France Mobilités',
    description: 'Réduction sur vos abonnements transports.',
    criteres_eligibilite: 'Bénéficiaires CSS, RSA ou ASS.',
    montant_aide: '75 % à 100 %',
    etapes_demande: ['Vérifier votre attestation.', 'Créer votre dossier en ligne.'],
    lien_externe: 'https://www.solidaritetransport.fr',
    communes_couvertes: ['Tout le 93'],
    created_by: 1,
  },
  {
    id_dispositif: 2,
    titre: 'Aide Régionale au Permis B',
    type_dispositif: 'aide_permis',
    organisme: 'Région Île-de-France',
    description: 'Financement du permis pour les 18-25 ans.',
    criteres_eligibilite: 'Jeunes inscrits en Mission Locale.',
    montant_aide: "Jusqu'à 1 300 €",
    etapes_demande: ['Demander un devis auto-école.'],
    lien_externe: null,
    communes_couvertes: ['Tout le 93'],
    created_by: 1,
  },
];

export const mockDiagnostic: DiagnosticMobilite = {
  id_diagnostic: 10,
  id_utilisateur: 1,
  date_diagnostic: '2026-11-30T10:00:00',
  adresse_depart: 'Saint-Denis',
  adresse_destination_formation: 'Villepinte Paris Nord 2',
  intitule_formation: 'CAP Logistique',
  horaires_decales: true,
  permis_b: false,
  vehicule_personnel: false,
  besoin_pmr: false,
  statut_insertion: 'jeune_16_25',
  itineraire: mockItineraire,
  niveau_frein: 'eleve',
  freins_identifies: ['Horaires décalés avec transports limités.'],
  solutions_recommandees: [
    {
      categorie: 'transport_solidaire',
      titre: 'Réserver un chauffeur solidaire INGECO',
      description: 'Trajet porte-à-porte avec bon transport.',
      priorite: 1,
    },
  ],
};

export const mockBon: BonTransport = {
  id_bon: 1,
  code_bon: 'BON-93-001-8E',
  montant_charge: '8.00',
  date_emission: '2026-11-30',
  date_expiration: '2027-02-28',
  statut: 'actif',
  id_structure: 1,
  id_usager: 1,
  nom_structure: 'INGECO Territoires 93',
};

export const mockTrajetEnAttente: TrajetReservation = {
  id_trajet: 12,
  canal_reservation: 'web',
  adresse_depart: '12 Rue de la République, Saint-Denis',
  adresse_arrivee: '3 Esplanade Jean Moulin, Bobigny',
  date_heure_depart: '2026-12-05T09:30:00',
  statut_trajet: 'en_attente',
  tarif_total: '8.07',
  reste_a_charger_usager: '0.07',
  note_evaluation: null,
  id_usager: 1,
  id_chauffeur: null,
  id_bon: 1,
  besoin_pmr: true,
  motif_deplacement: 'Formation CAP Logistique',
  itineraire: mockItineraire,
  nom_usager: 'Karim Benali',
  nom_chauffeur: null,
  vehicule_resume: null,
  code_bon_applique: 'BON-93-001-8E',
  montant_bon_applique: '8.00',
  notifications: ['SMS / In-App : Réservation enregistrée.'],
};

export const mockTrajetConfirme: TrajetReservation = {
  ...mockTrajetEnAttente,
  statut_trajet: 'confirmee',
  id_chauffeur: 2,
  nom_chauffeur: 'Moussa Diallo',
  vehicule_resume: 'Renault Kangoo E-Tech (FG-123-AB)',
  notifications: [
    'SMS / In-App : Réservation enregistrée.',
    'SMS / In-App : Course confirmée par Moussa Diallo.',
  ],
};

export const mockTrajetTermine: TrajetReservation = {
  ...mockTrajetConfirme,
  statut_trajet: 'terminee',
};

export const mockChauffeurProfil: ChauffeurMobiliteProfil = {
  id_chauffeur: 2,
  num_permis: '93-PERM-001',
  num_carte_vtc: 'VTC-93-442',
  en_insertion: true,
  statut_activite: 'disponible',
  zone_intervention: 'Plaine Commune & Bobigny',
  vehicule: {
    id_vehicule: 1,
    immatriculation: 'FG-123-AB',
    marque: 'Renault',
    modele: 'Kangoo E-Tech',
    capacite: 4,
    adapte_pmr: true,
  },
};

export const mockUsagerUser: UserRead = {
  id_utilisateur: 1,
  nom: 'Benali',
  prenom: 'Karim',
  email: 'karim@ingeco.fr',
  type_profil: 'usager',
  date_creation: '2026-11-30',
};

export const mockChauffeurUser: UserRead = {
  id_utilisateur: 2,
  nom: 'Diallo',
  prenom: 'Moussa',
  email: 'moussa@ingeco.fr',
  type_profil: 'chauffeur',
  date_creation: '2026-11-30',
};

export const mockPartenaireUser: UserRead = {
  id_utilisateur: 3,
  nom: 'Martin',
  prenom: 'Claire',
  email: 'claire@ingeco.fr',
  type_profil: 'partenaire',
  date_creation: '2026-11-30',
};

export const mockAdminUser: UserRead = {
  id_utilisateur: 99,
  nom: 'Usager',
  prenom: 'Usager',
  email: 'usager@gmail.com',
  type_profil: 'admin',
  date_creation: '2026-12-01',
};
