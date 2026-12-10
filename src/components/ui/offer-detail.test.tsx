import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Offer } from '../../types/offer';
import { OfferDetail } from './offer-detail';

const fullOffer: Offer = {
  id_offre: 1,
  created_by: 10,
  intitule_poste: 'Préparateur de commandes logistique',
  description: 'Poste en entrepôt à Saint-Denis.\nFormation assurée à la prise de poste.',
  type_contrat: 'CDI',
  nom_entreprise: 'LogiPlateforme 93',
  localisation: 'Saint-Denis (93)',
  salaire: '1 850 € brut / mois',
  niveau_etude_requis: 'Sans diplôme',
  contact_recruteur: 'recrutement@logi93.fr',
  date_publication: '2026-11-16T09:00:00',
  date_fermeture_candidature: '2026-12-20T09:00:00',
  statut: 'active',
  tags: ['Logistique & Transport', 'Temps plein'],
  updated_at: '2026-11-16T10:00:00Z',
};

const minimalOffer: Offer = {
  id_offre: 2,
  created_by: null,
  intitule_poste: 'Développeur web alternance',
  description: 'Alternance React et Python à Bobigny.',
  type_contrat: 'Alternance',
  nom_entreprise: 'Tech Insertion 93',
  localisation: 'Bobigny (93)',
  salaire: null,
  niveau_etude_requis: null,
  contact_recruteur: null,
  date_publication: '2026-11-16T09:00:00',
  statut: 'active',
  tags: [],
  updated_at: '2026-11-16T10:00:00Z',
};

function factValue(label: string): string | null {
  const term = screen.getByText(label, { selector: 'dt' });
  return term.nextElementSibling?.textContent ?? null;
}

describe('OfferDetail', () => {
  it('shows every detail of the offer and moves focus to its title', () => {
    const { container } = render(<OfferDetail offer={fullOffer} onBack={vi.fn()} />);

    const article = screen.getByRole('article', { name: fullOffer.intitule_poste });
    expect(article).toHaveAttribute('data-slot', 'offer-detail');

    const title = screen.getByRole('heading', { level: 2, name: fullOffer.intitule_poste });
    expect(title).toHaveFocus();

    expect(container.querySelector('[data-slot="offer-detail-badge"]')).toHaveTextContent('CDI');
    expect(screen.queryByText('Ouverte')).not.toBeInTheDocument();
    expect(screen.queryByRole('note')).not.toBeInTheDocument();

    expect(container.querySelector('[data-slot="offer-detail-body"]')).toHaveTextContent(
      'Poste en entrepôt à Saint-Denis. Formation assurée à la prise de poste.',
    );

    expect(factValue('Contrat')).toBe('CDI');
    expect(factValue('Lieu')).toBe('Saint-Denis (93)');
    expect(factValue('Salaire')).toBe('1 850 € brut / mois');
    expect(factValue("Niveau d'étude")).toBe('Sans diplôme');
    expect(factValue('Publiée le')).toBe('16 novembre 2026');
    expect(factValue('Candidater avant le')).toBe('20 décembre 2026');

    const keywords = screen.getByRole('heading', { name: 'Mots-clés' }).nextElementSibling as HTMLElement;
    expect(within(keywords).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Logistique & Transport',
      'Temps plein',
    ]);

    const contact = screen.getByRole('link', { name: 'Écrire à recrutement@logi93.fr' });
    expect(contact).toHaveAttribute('href', 'mailto:recrutement@logi93.fr');
  });

  it('marks the missing information instead of leaving blanks', () => {
    render(<OfferDetail offer={minimalOffer} onBack={vi.fn()} />);

    expect(factValue('Salaire')).toBe('Non précisé');
    expect(factValue("Niveau d'étude")).toBe('Non précisé');
    expect(screen.queryByText('Candidater avant le')).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Mots-clés' })).not.toBeInTheDocument();
    expect(screen.getByText('Candidature via INGECO CONNECT.')).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('warns that a closed offer no longer accepts applications', () => {
    render(<OfferDetail offer={{ ...fullOffer, statut: 'closed' }} onBack={vi.fn()} />);

    expect(screen.getByText('Clôturée')).toBeInTheDocument();
    expect(screen.getByRole('note')).toHaveTextContent(
      "Cette offre est clôturée : le recruteur n'accepte plus de candidatures.",
    );
  });

  it('shows the draft status without the closed warning', () => {
    render(<OfferDetail offer={{ ...fullOffer, statut: 'draft' }} onBack={vi.fn()} />);

    expect(screen.getByText('Brouillon')).toBeInTheDocument();
    expect(screen.queryByRole('note')).not.toBeInTheDocument();
  });

  it('offers a phone link when the contact is a phone number', () => {
    render(
      <OfferDetail offer={{ ...fullOffer, contact_recruteur: '01 48 13 00 00' }} onBack={vi.fn()} />,
    );

    expect(screen.getByRole('link', { name: 'Appeler le 01 48 13 00 00' })).toHaveAttribute(
      'href',
      'tel:0148130000',
    );
  });

  it('prints any other contact as plain text', () => {
    render(
      <OfferDetail
        offer={{ ...fullOffer, contact_recruteur: 'Accueil de la Mission Locale de Bobigny' }}
        onBack={vi.fn()}
      />,
    );

    expect(screen.getByText('Accueil de la Mission Locale de Bobigny')).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('goes back to the list', async () => {
    const user = userEvent.setup();
    const onBack = vi.fn();
    render(<OfferDetail offer={fullOffer} onBack={onBack} />);

    await user.click(screen.getByRole('button', { name: 'Retour aux offres' }));

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('hides the decorative icons from screen readers', () => {
    const { container } = render(<OfferDetail offer={fullOffer} onBack={vi.fn()} />);

    const icons = container.querySelectorAll('svg');
    expect(icons.length).toBeGreaterThan(0);
    icons.forEach((icon) => expect(icon).toHaveAttribute('aria-hidden', 'true'));
  });
});
