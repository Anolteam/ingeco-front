import { useMemo, useState } from 'react';
import { Calendar, LocateFixed, Newspaper, Plus } from 'lucide-react';
import { AgendaCalendar } from '../components/agenda/AgendaCalendar';
import { EventCard } from '../components/agenda/EventCard';
import { EventForm } from '../components/agenda/EventForm';
import { NewsFeed } from '../components/agenda/NewsFeed';
import {
  CATEGORIE_ACTUALITE_META,
  TYPE_EVENEMENT_META,
  TYPE_EVENEMENT_OPTIONS,
} from '../components/agenda/labels';
import {
  AlertBanner,
  Badge,
  Button,
  EmptyState,
  ListRowCard,
  SectionHeader,
  SegmentedControl,
  TextField,
} from '../components/ui';
import { useActualites } from '../hooks/useActualites';
import { useAgenda } from '../hooks/useAgenda';
import type { TypeEvenement } from '../types/agenda';
import type { UserRead } from '../types/auth';
import type { UserGeoPosition } from '../types/mobilite';
import {
  formatDayLong,
  formatPeriodTitle,
  getVisibleRange,
  groupByDay,
  parseLocalDateTime,
  shiftReference,
  startOfDay,
  toDayKey,
  type CalendarView,
} from '../utils/calendar';
import {
  PROXIMITY_RADIUS_KM,
  partitionByProximity,
  resolveLocationCoords,
} from '../utils/proximity';

type AgendaTab = 'agenda' | 'actualites';

export interface AgendaPageProps {
  user: UserRead | null;
  token: string | null;
  onLoginRequest: () => void;
  initialDate?: Date;
  userLocation?: UserGeoPosition | null;
  locatingUser?: boolean;
  onLocateUser?: () => void;
}

export function AgendaPage({
  user,
  token,
  onLoginRequest,
  initialDate,
  userLocation = null,
  locatingUser = false,
  onLocateUser,
}: AgendaPageProps) {
  const [now] = useState<Date>(() => initialDate ?? new Date());
  const today = startOfDay(now);
  const [tab, setTab] = useState<AgendaTab>('agenda');
  const [view, setView] = useState<CalendarView>('month');
  const [referenceDate, setReferenceDate] = useState<Date>(today);
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [typeFilter, setTypeFilter] = useState<TypeEvenement | 'ALL'>('ALL');
  const [nearbyOnly, setNearbyOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);

  const agenda = useAgenda(token);
  const news = useActualites(token);
  const canPublish = user?.type_profil === 'admin' || user?.type_profil === 'partenaire';

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return agenda.evenements.filter((evenement) => {
      if (typeFilter !== 'ALL' && evenement.type_evenement !== typeFilter) return false;
      if (!needle) return true;
      return [evenement.titre, evenement.description ?? '', evenement.lieu, ...evenement.intervenants]
        .join(' ')
        .toLowerCase()
        .includes(needle);
    });
  }, [agenda.evenements, typeFilter, search]);

  const eventsByDay = useMemo(() => groupByDay(filtered), [filtered]);

  const listed = useMemo(() => {
    if (selectedDay) {
      return eventsByDay.get(toDayKey(selectedDay)) ?? [];
    }
    const { start, end } = getVisibleRange(view, referenceDate);
    return filtered.filter((evenement) => {
      const date = parseLocalDateTime(evenement.date_debut);
      return date >= start && date < end;
    });
  }, [selectedDay, eventsByDay, filtered, view, referenceDate]);

  const partitionedListed = useMemo(
    () =>
      partitionByProximity(
        listed,
        userLocation,
        (evt) => resolveLocationCoords(evt.lieu),
        PROXIMITY_RADIUS_KM,
      ),
    [listed, userLocation],
  );

  const displayedListed = useMemo(() => {
    if (!userLocation) {
      return listed.map((evenement) => ({
        item: evenement,
        distanceKm: null as number | null,
        isNearby: false,
      }));
    }
    const nearbyEntries = partitionedListed.nearby.map((entry) => ({
      ...entry,
      isNearby: true,
    }));
    if (nearbyOnly) return nearbyEntries;
    return [
      ...nearbyEntries,
      ...partitionedListed.other.map((entry) => ({
        ...entry,
        isNearby: false,
      })),
    ];
  }, [userLocation, partitionedListed, nearbyOnly, listed]);

  const listTitle = selectedDay
    ? `Événements du ${formatDayLong(selectedDay)}`
    : `Événements : ${formatPeriodTitle(view, referenceDate)}`;

  const latestNews = news.actualites.slice(0, 2);

  return (
    <section data-slot="agenda-page" aria-labelledby="agenda-heading" className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 id="agenda-heading" className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Agenda et actualités
        </h1>

        <SegmentedControl
          ariaLabel="Choisir une rubrique"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'agenda', label: 'Agenda', icon: Calendar },
            { value: 'actualites', label: 'Actualités', icon: Newspaper },
          ]}
        />
      </div>

      {tab === 'agenda' ? (
        <div className="space-y-5">
          {agenda.error && (
            <AlertBanner tone="danger" title="Erreur" onDismiss={agenda.clearFeedback}>
              {agenda.error}
            </AlertBanner>
          )}
          {agenda.successMessage && (
            <AlertBanner tone="success" onDismiss={agenda.clearFeedback}>
              {agenda.successMessage}
            </AlertBanner>
          )}

          {canPublish && (
            <div>
              {showForm ? (
                <EventForm
                  onSubmit={async (dto) => {
                    await agenda.addEvenement(dto);
                    setShowForm(false);
                  }}
                  onCancel={() => setShowForm(false)}
                />
              ) : (
                <Button variant="cta" onClick={() => setShowForm(true)}>
                  <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
                  Publier un événement
                </Button>
              )}
            </div>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <SegmentedControl
              ariaLabel="Choisir l'affichage du calendrier"
              value={view}
              onChange={(nextView) => {
                setView(nextView);
                setSelectedDay(null);
              }}
              options={[
                { value: 'month', label: 'Vue mois' },
                { value: 'week', label: 'Vue semaine' },
              ]}
            />

            <div className="w-full sm:max-w-xs">
              <TextField
                id="agenda-search"
                type="search"
                label="Rechercher un événement"
                hideLabel
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher : atelier, lieu"
              />
            </div>
          </div>

          <SegmentedControl
            ariaLabel="Filtrer les événements par thème"
            value={typeFilter}
            onChange={setTypeFilter}
            options={[
              { value: 'ALL', label: 'Tous' },
              ...TYPE_EVENEMENT_OPTIONS.map((opt) => ({
                value: opt,
                label: TYPE_EVENEMENT_META[opt].label,
                icon: TYPE_EVENEMENT_META[opt].icon,
              })),
            ]}
          />

          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <AgendaCalendar
                view={view}
                referenceDate={referenceDate}
                today={today}
                selectedDay={selectedDay}
                eventsByDay={eventsByDay}
                onShiftPeriod={(step) => {
                  setSelectedDay(null);
                  setReferenceDate((prev) => shiftReference(view, prev, step));
                }}
                onSelectDay={setSelectedDay}
                onGoToday={() => {
                  setReferenceDate(today);
                  setSelectedDay(null);
                }}
              />
            </div>

            <div className="space-y-6 lg:col-span-6">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xl font-bold tracking-tight text-ink">{listTitle}</h2>
                  {selectedDay && (
                    <Button variant="ghost" size="sm" onClick={() => setSelectedDay(null)}>
                      Afficher toute la période
                    </Button>
                  )}
                </div>

                {userLocation ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-brand/40 bg-brand-soft/40 px-3 py-2">
                    <Badge tone="brand">
                      {partitionedListed.nearby.length}{' '}
                      {partitionedListed.nearby.length > 1 ? 'événements' : 'événement'} à moins de{' '}
                      {PROXIMITY_RADIUS_KM} km à vol d&apos;oiseau
                    </Badge>
                    <Button
                      variant={nearbyOnly ? 'primary' : 'secondary'}
                      size="sm"
                      aria-pressed={nearbyOnly}
                      onClick={() => setNearbyOnly((prev) => !prev)}
                    >
                      À proximité (≤ {PROXIMITY_RADIUS_KM} km)
                    </Button>
                  </div>
                ) : (
                  onLocateUser && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-border bg-surface-200 px-3 py-2 text-xs text-ink-muted">
                      <span>
                        Activez votre position pour trier les événements à moins de{' '}
                        {PROXIMITY_RADIUS_KM} km à vol d&apos;oiseau.
                      </span>
                      <Button
                        variant="secondary"
                        size="sm"
                        loading={locatingUser}
                        onClick={onLocateUser}
                      >
                        <LocateFixed size={14} strokeWidth={1.75} aria-hidden="true" />
                        Me localiser
                      </Button>
                    </div>
                  )
                )}

                {agenda.loading ? (
                  <p role="status" className="typo-body-small text-ink-muted">
                    Chargement des événements…
                  </p>
                ) : displayedListed.length === 0 ? (
                  <EmptyState
                    icon={Calendar}
                    title="Aucun événement sur cette période"
                    description="Changez de mois, de semaine ou réinitialisez les filtres."
                  />
                ) : (
                  <div className="grid grid-cols-1 gap-3">
                    {displayedListed.map(({ item: evenement, distanceKm, isNearby }) => {
                      const canManage =
                        user?.type_profil === 'admin' ||
                        (user?.type_profil === 'partenaire' &&
                          evenement.created_by === user.id_utilisateur);

                      return (
                        <EventCard
                          key={evenement.id_evenement}
                          evenement={evenement}
                          isRegistered={agenda.registeredIds.has(evenement.id_evenement)}
                          isSignedIn={Boolean(token)}
                          canManage={canManage}
                          pending={agenda.pendingId === evenement.id_evenement}
                          distanceKm={distanceKm}
                          isNearby={isNearby}
                          onRegister={(id) => void agenda.register(id)}
                          onCancelRegistration={(id) => void agenda.cancelRegistration(id)}
                          onDelete={(id) => void agenda.removeEvenement(id)}
                          onLoginRequest={onLoginRequest}
                        />
                      );
                    })}
                  </div>
                )}
              </div>

              {latestNews.length > 0 && (
                <div className="hidden space-y-3 lg:block">
                  <SectionHeader
                    title="Actualités"
                    actionLabel="Tout voir"
                    onAction={() => setTab('actualites')}
                  />
                  <div className="space-y-2.5">
                    {latestNews.map((item) => {
                      const meta = CATEGORIE_ACTUALITE_META[item.categorie];
                      return (
                        <ListRowCard
                          key={item.id_actualite}
                          title={item.titre}
                          subtitle={`${item.date_publication.slice(5, 10).split('-').reverse().join('/')} · ${meta.label}`}
                          onClick={() => setTab('actualites')}
                        />
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        <NewsFeed
          actualites={news.actualites}
          loading={news.loading}
          canPublish={canPublish}
          user={user}
          onAddActualite={news.addActualite}
          onDeleteActualite={news.removeActualite}
        />
      )}
    </section>
  );
}
