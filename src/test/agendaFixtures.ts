import type { Actualite, Evenement } from '../types/agenda';

export function makeEvenement(overrides: Partial<Evenement> = {}): Evenement {
  return {
    id_evenement: 1,
    titre: 'Atelier CV minute',
    description: 'Un conseiller vous aide à améliorer votre CV.',
    type_evenement: 'emploi',
    format_evenement: 'atelier',
    date_debut: '2026-12-02T14:00:00',
    date_fin: '2026-12-02T17:00:00',
    lieu: 'Maison de Quartier, Saint-Denis',
    informations_acces: 'Métro 13',
    intervenants: ['Équipe emploi INGECO'],
    nb_places_max: 15,
    public_cible: 'tous',
    created_by: 1,
    nb_inscrits: 3,
    places_restantes: 12,
    complet: false,
    ...overrides,
  };
}

export function makeActualite(overrides: Partial<Actualite> = {}): Actualite {
  return {
    id_actualite: 1,
    titre: 'La logistique recrute à Saint-Denis',
    contenu: 'Plusieurs entrepôts recrutent des préparateurs de commandes.',
    categorie: 'alerte_recrutement',
    image_url: null,
    source: 'INGECO TERRITOIRES',
    created_by: 1,
    date_publication: '2026-11-30T10:00:00',
    ...overrides,
  };
}
