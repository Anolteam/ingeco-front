import { useMemo, useState } from 'react';
import { ArrowRight, Briefcase, Search } from 'lucide-react';
import { DesktopHeroBanner } from '../components/home/DesktopHeroBanner';
import type { PrimaryTabId, ServiceSubId } from '../components/layout/navigation';
import { SPACES_CATALOG } from '../components/services/spacesCatalog';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EventSummaryCard,
  SectionHeader,
} from '../components/ui';
import type { Evenement } from '../types/agenda';
import type { DispositifMobilite } from '../types/mobilite';
import type { Offer } from '../types/offer';
import { formatEventSchedule, parseLocalDateTime } from '../utils/calendar';

export interface HomePageProps {
  offers: Offer[];
  evenements: Evenement[];
  dispositifs: DispositifMobilite[];
  onNavigateTab: (tab: PrimaryTabId) => void;
  onOpenService: (service: ServiceSubId) => void;
}

interface SearchHit {
  key: string;
  category: string;
  title: string;
  meta: string;
  onOpen: () => void;
}

const SHORT_MONTHS = [
  'janv.',
  'févr.',
  'mars',
  'avr.',
  'mai',
  'juin',
  'juil.',
  'août',
  'sept.',
  'oct.',
  'nov.',
  'déc.',
];

export function HomePage({
  offers,
  evenements,
  dispositifs,
  onNavigateTab,
  onOpenService,
}: HomePageProps) {
  const [query, setQuery] = useState('');
  const trimmed = query.trim().toLowerCase();

  const searchResults = useMemo<SearchHit[]>(() => {
    if (!trimmed) return [];

    const spaceHits: SearchHit[] = SPACES_CATALOG.filter((space) =>
      `${space.title} ${space.summary} ${space.keywords}`.toLowerCase().includes(trimmed),
    )
      .slice(0, 3)
      .map((space) => ({
        key: `space-${space.id}`,
        category: 'Espace',
        title: space.title,
        meta: space.summary,
        onOpen: () => {
          if (space.serviceId) {
            onOpenService(space.serviceId);
          } else if (space.targetTab && space.targetTab !== 'profil') {
            onNavigateTab(space.targetTab);
          } else {
            onNavigateTab('services');
          }
        },
      }));

    const offerHits: SearchHit[] = offers
      .filter((offer) =>
        `${offer.intitule_poste} ${offer.nom_entreprise} ${offer.localisation}`
          .toLowerCase()
          .includes(trimmed),
      )
      .slice(0, 3)
      .map((offer) => ({
        key: `offer-${offer.id_offre}`,
        category: 'Emploi',
        title: offer.intitule_poste,
        meta: `${offer.nom_entreprise} · ${offer.localisation}`,
        onOpen: () => onNavigateTab('offers'),
      }));

    const eventHits: SearchHit[] = evenements
      .filter((evt) => `${evt.titre} ${evt.lieu}`.toLowerCase().includes(trimmed))
      .slice(0, 2)
      .map((evt) => ({
        key: `event-${evt.id_evenement}`,
        category: 'Agenda',
        title: evt.titre,
        meta: `${evt.lieu} · ${formatEventSchedule(evt)}`,
        onOpen: () => onNavigateTab('agenda'),
      }));

    const mobilityHits: SearchHit[] = dispositifs
      .filter((disp) => `${disp.titre} ${disp.organisme}`.toLowerCase().includes(trimmed))
      .slice(0, 2)
      .map((disp) => ({
        key: `disp-${disp.id_dispositif}`,
        category: 'Mobilité',
        title: disp.titre,
        meta: `${disp.organisme} · ${disp.montant_aide}`,
        onOpen: () => onNavigateTab('mobilite'),
      }));

    return [...spaceHits, ...offerHits, ...eventHits, ...mobilityHits];
  }, [trimmed, offers, evenements, dispositifs, onNavigateTab, onOpenService]);

  const weeklyEvents = evenements.slice(0, 3);

  const searchBar = (
    <div className="space-y-3">
      <form
        role="search"
        aria-label="Recherche transversale sur INGECO CONNECT"
        onSubmit={(e) => e.preventDefault()}
        className="flex items-center gap-2.5 rounded-full bg-surface-100 p-2 pl-5 shadow-soft"
      >
        <Search size={18} strokeWidth={1.75} aria-hidden="true" className="shrink-0 text-ink-muted" />
        <label htmlFor="home-global-search" className="sr-only">
          Rechercher un service, une offre ou un atelier
        </label>
        <input
          id="home-global-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Un métier, une formation, une aide"
          className="min-h-[40px] w-full bg-transparent text-base text-ink placeholder:text-ink-muted focus:outline-none"
        />
        <Button type="submit" variant="cta" size="md" className="shrink-0">
          Rechercher
        </Button>
      </form>

      {trimmed && (
        <div aria-live="polite" className="space-y-2">
          {searchResults.length > 0 ? (
            <ul className="divide-y divide-border overflow-hidden rounded-[var(--card-radius)] bg-surface-100 shadow-soft">
              {searchResults.map((hit) => (
                <li key={hit.key}>
                  <button
                    type="button"
                    onClick={hit.onOpen}
                    className="flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors duration-[var(--transition-duration)] hover:bg-surface-200"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <Badge tone="brand">{hit.category}</Badge>
                        <span className="truncate text-sm font-semibold text-ink">
                          {hit.title}
                        </span>
                      </div>
                      <p className="truncate text-xs text-ink-muted">{hit.meta}</p>
                    </div>
                    <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" className="shrink-0 text-brand" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="typo-body-small px-2 text-ink-muted">
              Aucun résultat direct pour « {query.trim()} ».
            </p>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-10">
      <h1 id="home-heading" className="sr-only">
        Vos démarches et services en Seine-Saint-Denis
      </h1>

      <DesktopHeroBanner onNavigateTab={onNavigateTab} searchSlot={searchBar} />

      <section aria-labelledby="weekly-heading" className="space-y-4">
        <SectionHeader
          headingId="weekly-heading"
          title="Cette semaine"
          actionLabel="Tout voir"
          onAction={() => onNavigateTab('agenda')}
        />

        {weeklyEvents.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {weeklyEvents.map((evt) => {
              const dt = parseLocalDateTime(evt.date_debut);
              const day = String(dt.getDate()).padStart(2, '0');
              const month = SHORT_MONTHS[dt.getMonth()] ?? '';
              const hours = dt.getHours();
              const mins = String(dt.getMinutes()).padStart(2, '0');
              const timeStr = mins === '00' ? `${hours} h` : `${hours} h ${mins}`;

              return (
                <EventSummaryCard
                  key={evt.id_evenement}
                  day={day}
                  month={month}
                  title={evt.titre}
                  info={`${evt.lieu} · ${timeStr}`}
                  onClick={() => onNavigateTab('agenda')}
                />
              );
            })}
          </div>
        ) : (
          <Card surface="100" padding="md">
            <CardHeader>
              <CardTitle>Emploi local</CardTitle>
            </CardHeader>
            <CardContent>
              <Button variant="primary" onClick={() => onNavigateTab('offers')}>
                <Briefcase size={16} strokeWidth={1.75} aria-hidden="true" />
                Ouvrir l&apos;espace emploi
              </Button>
            </CardContent>
          </Card>
        )}
      </section>
    </div>
  );
}
