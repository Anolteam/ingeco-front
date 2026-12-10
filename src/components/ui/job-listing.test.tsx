import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { UserRead } from '../../types/auth';
import type { Offer } from '../../types/offer';
import { JobListing } from './job-listing';

const sampleOffers: Offer[] = [
  {
    id_offre: 1,
    created_by: 10,
    intitule_poste: 'Préparateur de commandes logistique',
    description: 'Poste en entrepôt à Saint-Denis.',
    type_contrat: 'CDI',
    nom_entreprise: 'LogiPlateforme 93',
    localisation: 'Saint-Denis (93)',
    salaire: '1 850 € brut / mois',
    niveau_etude_requis: 'Sans diplôme',
    contact_recruteur: 'recrutement@logi93.fr',
    date_publication: '2026-11-16',
    statut: 'active',
    tags: ['Logistique & Transport', 'Temps plein'],
    updated_at: '2026-11-16T10:00:00Z',
  },
  {
    id_offre: 2,
    created_by: 20,
    intitule_poste: 'Développeur web alternance',
    description: 'Alternance React et Python à Bobigny.',
    type_contrat: 'Alternance',
    nom_entreprise: 'Tech Insertion 93',
    localisation: 'Bobigny (93)',
    salaire: null,
    niveau_etude_requis: null,
    contact_recruteur: null,
    date_publication: '2026-11-16',
    statut: 'closed',
    tags: ['Numérique'],
    updated_at: '2026-11-16T10:00:00Z',
  },
];

const makeUser = (id: number, type_profil: UserRead['type_profil']): UserRead => ({
  id_utilisateur: id,
  nom: 'Test',
  prenom: 'User',
  email: 'user@example.com',
  type_profil,
  date_creation: '2026-11-16',
});

describe('JobListing', () => {
  it('renders job listing data-slots, badges, titles, bodies, and feature chips', () => {
    const { container } = render(<JobListing offers={sampleOffers} />);

    expect(container.querySelector('[data-slot="job-listing"]')).toBeInTheDocument();
    expect(container.querySelector('[data-slot="job-listing-header"]')).toBeInTheDocument();
    expect(container.querySelector('[data-slot="job-listing-grid"]')).toBeInTheDocument();
    expect(container.querySelectorAll('[data-slot="job-listing-card"]')).toHaveLength(2);
    expect(container.querySelectorAll('[data-slot="job-listing-badge"]')).toHaveLength(2);
    expect(container.querySelectorAll('[data-slot="job-listing-title"]')).toHaveLength(2);
    expect(container.querySelectorAll('[data-slot="job-listing-body"]')).toHaveLength(2);
    expect(container.querySelectorAll('[data-slot="job-listing-chips"]')).toHaveLength(2);
    expect(container.querySelectorAll('[data-slot="job-listing-chip"]').length).toBeGreaterThan(0);

    expect(screen.getByText('Préparateur de commandes logistique')).toBeInTheDocument();
    expect(screen.getByText('LogiPlateforme 93')).toBeInTheDocument();
    expect(screen.getByText('Saint-Denis (93)')).toBeInTheDocument();
    expect(screen.getByText('1 850 € brut / mois')).toBeInTheDocument();
    expect(screen.getByText('Sans diplôme')).toBeInTheDocument();
    expect(screen.getByText('Logistique & Transport')).toBeInTheDocument();
    expect(screen.getByText('Clôturée')).toBeInTheDocument();
  });

  it('renders loading and empty states', () => {
    const { rerender } = render(<JobListing offers={[]} loading />);
    expect(screen.getByRole('status', { name: 'Chargement des offres' })).toBeInTheDocument();

    rerender(<JobListing offers={[]} loading={false} />);
    expect(
      screen.getByText("Aucune offre d'emploi ne correspond à votre recherche."),
    ).toBeInTheDocument();
  });

  it('filters offers by search text and contract type', async () => {
    const user = userEvent.setup();
    render(<JobListing offers={sampleOffers} />);

    await user.type(screen.getByLabelText('Rechercher une offre'), 'Bobigny');
    expect(screen.getByText('Développeur web alternance')).toBeInTheDocument();
    expect(screen.queryByText('Préparateur de commandes logistique')).not.toBeInTheDocument();

    await user.clear(screen.getByLabelText('Rechercher une offre'));
    await user.click(screen.getByRole('button', { name: 'CDI' }));
    expect(screen.getByText('Préparateur de commandes logistique')).toBeInTheDocument();
    expect(screen.queryByText('Développeur web alternance')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Toutes' }));
    expect(screen.getByText('Développeur web alternance')).toBeInTheDocument();
  });

  it('hides management controls for usager and non-owner partenaire, shows them for creator and admin', () => {
    const { rerender } = render(
      <JobListing offers={sampleOffers} currentUser={makeUser(10, 'usager')} />,
    );
    expect(screen.queryByRole('button', { name: 'Publier une offre' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Modifier/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Supprimer/ })).not.toBeInTheDocument();

    // Partenaire #10 owns offer #1, not offer #2
    rerender(<JobListing offers={sampleOffers} currentUser={makeUser(10, 'partenaire')} />);
    expect(screen.getByRole('button', { name: 'Publier une offre' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Modifier Préparateur de commandes logistique' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Modifier Développeur web alternance' }),
    ).not.toBeInTheDocument();

    // Admin can manage all offers
    rerender(<JobListing offers={sampleOffers} currentUser={makeUser(99, 'admin')} />);
    expect(screen.getByRole('button', { name: 'Publier une offre' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^Modifier / })).toHaveLength(2);
    expect(screen.getAllByRole('button', { name: /^Supprimer / })).toHaveLength(2);
  });

  it('creates, edits, and deletes offers when authorized', async () => {
    const onCreateOffer = vi.fn().mockResolvedValue(undefined);
    const onUpdateOffer = vi.fn().mockResolvedValue(undefined);
    const onDeleteOffer = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();

    render(
      <JobListing
        offers={sampleOffers}
        currentUser={makeUser(10, 'partenaire')}
        onCreateOffer={onCreateOffer}
        onUpdateOffer={onUpdateOffer}
        onDeleteOffer={onDeleteOffer}
      />,
    );

    // Open create form and test validation
    await user.click(screen.getByRole('button', { name: 'Publier une offre' }));
    await user.click(screen.getByRole('button', { name: "Publier l'offre" }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Veuillez renseigner tous les champs obligatoires.',
    );

    await user.type(screen.getByLabelText('Intitulé du poste'), 'Animateur numérique');
    await user.type(screen.getByLabelText('Entreprise / Structure'), 'Association 93');
    await user.type(screen.getByLabelText('Localisation'), 'Pantin (93)');
    await user.selectOptions(screen.getByLabelText('Type de contrat'), 'CDD');
    await user.type(screen.getByLabelText('Salaire'), '2 000 € brut');
    await user.type(screen.getByLabelText("Niveau d'étude requis"), 'Bac');
    await user.type(screen.getByLabelText('Contact recruteur'), 'contact@assoc93.fr');
    await user.type(screen.getByLabelText('Mots-clés (séparés par des virgules)'), 'Numérique, 93');
    await user.type(screen.getByLabelText('Description'), 'Accompagnement aux outils IA.');
    await user.click(screen.getByRole('button', { name: "Publier l'offre" }));

    await waitFor(() =>
      expect(onCreateOffer).toHaveBeenCalledWith({
        intitule_poste: 'Animateur numérique',
        nom_entreprise: 'Association 93',
        localisation: 'Pantin (93)',
        type_contrat: 'CDD',
        salaire: '2 000 € brut',
        niveau_etude_requis: 'Bac',
        contact_recruteur: 'contact@assoc93.fr',
        tags: ['Numérique', '93'],
        description: 'Accompagnement aux outils IA.',
        statut: 'active',
      }),
    );

    // Edit offer #1
    await user.click(
      screen.getByRole('button', { name: 'Modifier Préparateur de commandes logistique' }),
    );
    const titleInput = screen.getByLabelText('Intitulé du poste');
    await user.clear(titleInput);
    await user.type(titleInput, 'Chef de quai logistique');
    await user.click(screen.getByRole('button', { name: 'Enregistrer les modifications' }));

    await waitFor(() =>
      expect(onUpdateOffer).toHaveBeenCalledWith(1, {
        intitule_poste: 'Chef de quai logistique',
        nom_entreprise: 'LogiPlateforme 93',
        localisation: 'Saint-Denis (93)',
        type_contrat: 'CDI',
        salaire: '1 850 € brut / mois',
        niveau_etude_requis: 'Sans diplôme',
        contact_recruteur: 'recrutement@logi93.fr',
        tags: ['Logistique & Transport', 'Temps plein'],
        description: 'Poste en entrepôt à Saint-Denis.',
        statut: 'active',
      }),
    );

    // Delete offer #1
    await user.click(
      screen.getByRole('button', { name: 'Supprimer Préparateur de commandes logistique' }),
    );
    expect(onDeleteOffer).toHaveBeenCalledWith(1);
  }, 15_000);

  it('closes the form on cancel and displays submission errors', async () => {
    const onCreateOffer = vi.fn().mockRejectedValue(new Error('Accès refusé'));
    const user = userEvent.setup();

    render(
      <JobListing
        offers={sampleOffers}
        currentUser={makeUser(10, 'partenaire')}
        onCreateOffer={onCreateOffer}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Publier une offre' }));
    expect(screen.getByRole('heading', { name: "Nouvelle offre d'emploi" })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(
      screen.queryByRole('heading', { name: "Nouvelle offre d'emploi" }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Publier une offre' }));
    await user.type(screen.getByLabelText('Intitulé du poste'), 'Médiateur');
    await user.type(screen.getByLabelText('Entreprise / Structure'), 'INGECO');
    await user.type(screen.getByLabelText('Localisation'), 'Sevran (93)');
    await user.type(screen.getByLabelText('Description'), 'Mission terrain');
    await user.click(screen.getByRole('button', { name: "Publier l'offre" }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Accès refusé');
  });

  it('paginates offers using Origin UI pagination controls and resets on filter change', async () => {
    const manyOffers: Offer[] = Array.from({ length: 25 }, (_, index) => ({
      id_offre: index + 1,
      created_by: 1,
      intitule_poste: `Offre paginée #${index + 1}`,
      description: `Description de l'offre ${index + 1}`,
      type_contrat: index % 2 === 0 ? 'CDI' : 'CDD',
      nom_entreprise: 'Entreprise 93',
      localisation: 'Bobigny (93)',
      date_publication: '2026-11-16',
      statut: 'active',
      tags: ['Insertion'],
      updated_at: '2026-11-16T10:00:00Z',
    }));

    const user = userEvent.setup();
    const { container } = render(<JobListing offers={manyOffers} pageSize={2} />);

    expect(screen.getByText(/25 offres disponibles — Page 1 sur 13/)).toBeInTheDocument();
    expect(container.querySelector('[data-slot="job-listing-pagination"]')).toBeInTheDocument();
    expect(screen.getByText('Offre paginée #1')).toBeInTheDocument();
    expect(screen.getByText('Offre paginée #2')).toBeInTheDocument();
    expect(screen.queryByText('Offre paginée #3')).not.toBeInTheDocument();

    // Navigate via Next button
    await user.click(screen.getByRole('button', { name: 'Page suivante' }));
    expect(screen.getByText('Offre paginée #3')).toBeInTheDocument();
    expect(screen.queryByText('Offre paginée #1')).not.toBeInTheDocument();

    // Navigate to last page (page 13)
    await user.click(screen.getByRole('button', { name: 'Page 13' }));
    expect(screen.getByText('Offre paginée #25')).toBeInTheDocument();

    // Navigate via Previous button to page 12
    await user.click(screen.getByRole('button', { name: 'Page précédente' }));
    expect(screen.getByText('Offre paginée #23')).toBeInTheDocument();

    // Jump back to page 1
    await user.click(screen.getByRole('button', { name: 'Page 1' }));
    expect(screen.getByText('Offre paginée #1')).toBeInTheDocument();

    // Advance to page 2 then apply filter -> resets to page 1
    await user.click(screen.getByRole('button', { name: 'Page 2' }));
    expect(screen.getByText('Offre paginée #3')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'CDD' }));
    expect(screen.getByText('Offre paginée #2')).toBeInTheDocument();
  });

  it('renders accessible favorite toggle buttons in job-listing-actions for guests and authenticated users', async () => {
    const onToggleFavorite = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();

    const { rerender } = render(
      <JobListing
        offers={sampleOffers}
        currentUser={null}
        onToggleFavorite={onToggleFavorite}
      />,
    );

    const guestBtn = screen.getByRole('button', {
      name: 'Ajouter Préparateur de commandes logistique aux favoris (connexion requise)',
    });
    expect(guestBtn).toHaveAttribute('type', 'button');
    expect(guestBtn).toHaveAttribute('aria-pressed', 'false');
    await user.click(guestBtn);
    expect(onToggleFavorite).toHaveBeenCalledWith(1);

    rerender(
      <JobListing
        offers={sampleOffers}
        currentUser={makeUser(10, 'usager')}
        favoriteOfferIds={new Set([1])}
        onToggleFavorite={onToggleFavorite}
      />,
    );

    const savedBtn = screen.getByRole('button', {
      name: 'Retirer Préparateur de commandes logistique des favoris',
    });
    expect(savedBtn).toHaveAttribute('aria-pressed', 'true');
    const unsavedBtn = screen.getByRole('button', {
      name: 'Ajouter Développeur web alternance aux favoris',
    });
    expect(unsavedBtn).toHaveAttribute('aria-pressed', 'false');

    await user.click(savedBtn);
    expect(onToggleFavorite).toHaveBeenCalledWith(1);
    await user.click(unsavedBtn);
    expect(onToggleFavorite).toHaveBeenCalledWith(2);
  });

  it('opens the detail page of an offer and comes back to the same place in the list', async () => {
    const user = userEvent.setup();
    render(<JobListing offers={sampleOffers} />);

    await user.click(screen.getByRole('button', { name: 'Alternance' }));
    await user.click(screen.getByRole('button', { name: 'Développeur web alternance' }));

    const detail = screen.getByRole('article', { name: 'Développeur web alternance' });
    expect(detail).toHaveAttribute('data-slot', 'offer-detail');
    expect(screen.getByRole('heading', { level: 2, name: 'Développeur web alternance' })).toHaveFocus();
    expect(screen.queryByLabelText('Rechercher une offre')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Retour aux offres' }));

    const trigger = screen.getByRole('button', { name: 'Développeur web alternance' });
    expect(trigger).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Alternance' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByText('Préparateur de commandes logistique')).not.toBeInTheDocument();
  });

  it('names each card after its offer and keeps management buttons separate from opening it', async () => {
    const onUpdateOffer = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(
      <JobListing
        offers={sampleOffers}
        currentUser={makeUser(99, 'admin')}
        onUpdateOffer={onUpdateOffer}
      />,
    );

    expect(screen.getByRole('article', { name: 'Préparateur de commandes logistique' })).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Modifier Préparateur de commandes logistique' }),
    );
    expect(screen.getByRole('heading', { name: "Modifier l'offre d'emploi" })).toBeInTheDocument();
    expect(document.querySelector('[data-slot="offer-detail"]')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Rechercher une offre')).toBeInTheDocument();
  });

  it('tells the reader when the opened offer has been removed in the meantime', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<JobListing offers={sampleOffers} />);

    await user.click(screen.getByRole('button', { name: 'Préparateur de commandes logistique' }));
    rerender(<JobListing offers={[sampleOffers[1]]} />);

    expect(
      screen.getByRole('heading', { name: "Cette offre n'est plus disponible" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Retour aux offres' }));

    expect(screen.getByRole('heading', { name: "Offres d'emploi et d'insertion" })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Développeur web alternance' })).toBeInTheDocument();
  });

  it('ignores a delete click when no delete handler is provided', async () => {
    const user = userEvent.setup();
    render(<JobListing offers={sampleOffers} currentUser={makeUser(99, 'admin')} />);

    await user.click(
      screen.getByRole('button', { name: 'Supprimer Préparateur de commandes logistique' }),
    );

    expect(
      screen.getByRole('button', { name: 'Supprimer Préparateur de commandes logistique' }),
    ).toBeEnabled();
    expect(screen.getByText('Préparateur de commandes logistique')).toBeInTheDocument();
  });

  it('edits an offer without optional fields and shows a generic message for unknown errors', async () => {
    const onUpdateOffer = vi.fn().mockRejectedValue('network down');
    const user = userEvent.setup();
    render(
      <JobListing
        offers={sampleOffers}
        currentUser={makeUser(99, 'admin')}
        onUpdateOffer={onUpdateOffer}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Modifier Développeur web alternance' }));

    expect(screen.getByLabelText('Salaire')).toHaveValue('');
    expect(screen.getByLabelText("Niveau d'étude requis")).toHaveValue('');
    expect(screen.getByLabelText('Contact recruteur')).toHaveValue('');

    await user.click(screen.getByRole('button', { name: 'Enregistrer les modifications' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Une erreur est survenue lors de l'enregistrement.",
    );
    expect(onUpdateOffer).toHaveBeenCalledWith(
      2,
      expect.objectContaining({ salaire: null, niveau_etude_requis: null, contact_recruteur: null }),
    );
  });
});
