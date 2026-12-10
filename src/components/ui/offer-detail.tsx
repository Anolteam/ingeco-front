import { useEffect, useRef, type ReactNode } from 'react';
import type { Offer } from '../../types/offer';
import {
  ArrowLeftIcon,
  BanknoteIcon,
  BriefcaseIcon,
  BuildingIcon,
  CalendarIcon,
  GraduationCapIcon,
  MapPinIcon,
} from './offer-icons';
import {
  CONTRACT_BADGE_STYLES,
  STATUS_LABELS,
  formatLongDate,
  getContactKind,
} from './offer-labels';

export interface OfferDetailProps {
  offer: Offer;
  onBack: () => void;
}

/**
 * Full page for one job offer, shown when a card of the listing is opened.
 * Mobile first: one column, with the key facts moving beside the description from `lg` up.
 */
export function OfferDetail({ offer, onBack }: OfferDetailProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Screen readers and keyboard users start reading from the offer title, at the top of the page.
  useEffect(() => {
    headingRef.current?.focus();
  }, [offer.id_offre]);

  const isClosed = offer.statut === 'closed';

  return (
    <article data-slot="offer-detail" aria-labelledby="offer-detail-title" className="space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 py-2 -ml-3 text-sm font-semibold text-brand-700 hover:bg-brand-50 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
      >
        <ArrowLeftIcon />
        Retour aux offres
      </button>

      <header className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span
            data-slot="offer-detail-badge"
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${CONTRACT_BADGE_STYLES[offer.type_contrat]}`}
          >
            {offer.type_contrat}
          </span>
          {offer.statut !== 'active' && (
            <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
              {STATUS_LABELS[offer.statut]}
            </span>
          )}
        </div>

        <h2
          id="offer-detail-title"
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 focus:outline-none"
        >
          {offer.intitule_poste}
        </h2>

        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-700">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <BuildingIcon />
            {offer.nom_entreprise}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPinIcon />
            {offer.localisation}
          </span>
        </p>
      </header>

      {isClosed && (
        <p
          role="note"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
        >
          Cette offre est clôturée : le recruteur n&apos;accepte plus de candidatures.
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Key facts and the way to apply come first on a phone; from lg up they sit on the right. */}
        <aside
          aria-labelledby="offer-detail-summary"
          className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-5 self-start lg:col-start-3 lg:row-start-1"
        >
          <h3 id="offer-detail-summary" className="text-lg font-semibold text-slate-900">
            En bref
          </h3>

          <dl className="space-y-3 text-sm">
            <Fact icon={<BriefcaseIcon />} label="Contrat">
              {offer.type_contrat}
            </Fact>
            <Fact icon={<MapPinIcon />} label="Lieu">
              {offer.localisation}
            </Fact>
            <Fact icon={<BanknoteIcon />} label="Salaire">
              {offer.salaire || 'Non précisé'}
            </Fact>
            <Fact icon={<GraduationCapIcon />} label="Niveau d'étude">
              {offer.niveau_etude_requis || 'Non précisé'}
            </Fact>
            <Fact icon={<CalendarIcon />} label="Publiée le">
              <time dateTime={offer.date_publication}>
                {formatLongDate(offer.date_publication)}
              </time>
            </Fact>
            {offer.date_fermeture_candidature && (
              <Fact icon={<CalendarIcon />} label="Candidater avant le">
                <time dateTime={offer.date_fermeture_candidature}>
                  {formatLongDate(offer.date_fermeture_candidature)}
                </time>
              </Fact>
            )}
          </dl>

          <div className="space-y-2 border-t border-slate-100 pt-4">
            <h4 className="text-sm font-semibold text-slate-900">Comment postuler</h4>
            <ContactBlock contact={offer.contact_recruteur} />
          </div>
        </aside>

        <section
          aria-labelledby="offer-detail-description"
          className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4 lg:col-span-2 lg:col-start-1 lg:row-start-1"
        >
          <h3 id="offer-detail-description" className="text-lg font-semibold text-slate-900">
            Le poste
          </h3>
          <p
            data-slot="offer-detail-body"
            className="whitespace-pre-line text-base leading-relaxed text-slate-700"
          >
            {offer.description}
          </p>

          {offer.tags.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-slate-900">Mots-clés</h4>
              <ul className="flex flex-wrap gap-2">
                {offer.tags.map((tag) => (
                  <li
                    key={tag}
                    className="inline-flex items-center rounded-lg border border-teal-100 bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700"
                  >
                    {tag}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    </article>
  );
}

interface FactProps {
  icon: ReactNode;
  label: string;
  children: ReactNode;
}

function Fact({ icon, label, children }: FactProps) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 text-slate-500">{icon}</span>
      <div className="min-w-0">
        <dt className="text-xs font-medium uppercase tracking-wide text-slate-600">{label}</dt>
        <dd className="font-medium text-slate-900 break-words">{children}</dd>
      </div>
    </div>
  );
}

function ContactBlock({ contact }: { contact?: string | null }) {
  if (!contact) {
    return (
      <p className="text-sm text-slate-700">
        Candidature via INGECO CONNECT.
      </p>
    );
  }

  const kind = getContactKind(contact);
  if (kind === 'text') {
    return <p className="text-sm font-medium text-slate-900 break-words">{contact}</p>;
  }

  const href = kind === 'email' ? `mailto:${contact.trim()}` : `tel:${contact.replace(/[^\d+]/g, '')}`;
  return (
    <a
      href={href}
      className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-800 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 break-all"
    >
      {kind === 'email' ? `Écrire à ${contact.trim()}` : `Appeler le ${contact.trim()}`}
    </a>
  );
}
