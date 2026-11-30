import { useMemo, useState } from 'react';
import { useActualites } from '../../hooks/useActualites';
import { useAgenda } from '../../hooks/useAgenda';
import type { UserRead } from '../../types/auth';
import type { TypeEvenement } from '../../types/agenda';
import { AgendaCalendar } from './AgendaCalendar';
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
} from './calendar-utils';
import { EventCard } from './EventCard';
import { EventForm } from './EventForm';
import {
  PRIMARY_BUTTON_CLASS,
  SECONDARY_BUTTON_CLASS,
  TYPE_EVENEMENT_META,
  TYPE_EVENEMENT_OPTIONS,
  chipClass,
} from './labels';
import { NewsFeed } from './NewsFeed';

type AgendaTab = 'agenda' | 'actualites';

export interface AgendaPageProps {
  user: UserRead | null;
  token: string | null;
  onLoginRequest: () => void;
  /** Overrides "today" (used by tests and demos). */
  initialDate?: Date;
}

export function AgendaPage({ user, token, onLoginRequest, initialDate }: AgendaPageProps) {
  const [now] = useState<Date>(() => initialDate ?? new Date());
  const today = startOfDay(now);
  const [tab, setTab] = useState<AgendaTab>('agenda');
  const [view, setView] = useState<CalendarView>('month');
  const [referenceDate, setReferenceDate] = useState<Date>(today);
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [typeFilter, setTypeFilter] = useState<TypeEvenement | 'ALL'>('ALL');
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

  const nextEvent = useMemo(() => {
    const from = selectedDay ?? getVisibleRange(view, referenceDate).start;
    return filtered.find((evenement) => parseLocalDateTime(evenement.date_debut) >= from) ?? null;
  }, [filtered, selectedDay, view, referenceDate]);

  const goToEvent = (dateDebut: string) => {
    const day = startOfDay(parseLocalDateTime(dateDebut));
    setReferenceDate(day);
    setSelectedDay(day);
  };

  const listTitle = selectedDay
    ? `Événements du ${formatDayLong(selectedDay)}`
    : `Événements : ${formatPeriodTitle(view, referenceDate)}`;

  return (
    <section data-slot="agenda-page" aria-labelledby="agenda-heading" className="space-y-6">
      <div className="space-y-2">
        <h2 id="agenda-heading" className="text-2xl font-extrabold text-slate-900">
          Agenda et actualités
        </h2>
        <p className="text-sm text-slate-700">
          Trouvez un atelier, un forum ou une rencontre près de chez vous. Inscrivez-vous en un clic.
        </p>
      </div>

      <div role="group" aria-label="Choisir une rubrique" className="flex gap-2">
        <button
          type="button"
          aria-pressed={tab === 'agenda'}
          onClick={() => setTab('agenda')}
          className={chipClass(tab === 'agenda')}
        >
          <span aria-hidden="true">🗓️</span>
          Agenda
        </button>
        <button
          type="button"
          aria-pressed={tab === 'actualites'}
          onClick={() => setTab('actualites')}
          className={chipClass(tab === 'actualites')}
        >
          <span aria-hidden="true">📰</span>
          Actualités
        </button>
      </div>

      {tab === 'agenda' ? (
        <div className="space-y-5">
          {agenda.error && (
            <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              <strong>Erreur :</strong> {agenda.error}
            </div>
          )}
          {agenda.successMessage && (
            <div
              role="status"
              className="flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
            >
              <span>{agenda.successMessage}</span>
              <button
                type="button"
                onClick={agenda.clearFeedback}
                className="font-semibold underline focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                Fermer
              </button>
            </div>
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
                <button type="button" onClick={() => setShowForm(true)} className={PRIMARY_BUTTON_CLASS}>
                  Publier un événement
                </button>
              )}
            </div>
          )}

          <div className="space-y-3">
            <label htmlFor="agenda-search" className="sr-only">
              Rechercher un événement
            </label>
            <input
              id="agenda-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher : CV, forum, Bobigny…"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-600 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
            <div role="group" aria-label="Filtrer par thème" className="flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={typeFilter === 'ALL'}
                onClick={() => setTypeFilter('ALL')}
                className={chipClass(typeFilter === 'ALL')}
              >
                Tous les thèmes
              </button>
              {TYPE_EVENEMENT_OPTIONS.map((type) => (
                <button
                  key={type}
                  type="button"
                  aria-pressed={typeFilter === type}
                  onClick={() => setTypeFilter(type)}
                  className={chipClass(typeFilter === type)}
                >
                  <span aria-hidden="true">{TYPE_EVENEMENT_META[type].icon}</span>
                  {TYPE_EVENEMENT_META[type].label}
                </button>
              ))}
            </div>
          </div>

          <AgendaCalendar
            view={view}
            referenceDate={referenceDate}
            today={today}
            selectedDay={selectedDay}
            eventsByDay={eventsByDay}
            onViewChange={(next) => {
              setView(next);
              setSelectedDay(null);
            }}
            onNavigate={(step) => {
              setReferenceDate((prev) => shiftReference(view, prev, step));
              setSelectedDay(null);
            }}
            onToday={() => {
              setReferenceDate(today);
              setSelectedDay(today);
            }}
            onSelectDay={(day) => {
              setSelectedDay((prev) => (prev && toDayKey(prev) === toDayKey(day) ? null : day));
              if (view === 'month' && day.getMonth() !== referenceDate.getMonth()) {
                setReferenceDate(day);
              }
            }}
          />

          <section aria-labelledby="agenda-list-heading" className="space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <h3 id="agenda-list-heading" className="text-lg font-bold first-letter:uppercase text-slate-900">
                {listTitle}
              </h3>
              {selectedDay && (
                <button type="button" onClick={() => setSelectedDay(null)} className={SECONDARY_BUTTON_CLASS}>
                  Voir toute la période
                </button>
              )}
            </div>
            {agenda.loading ? (
              <p role="status" className="text-sm text-slate-700">
                Chargement de l&apos;agenda…
              </p>
            ) : listed.length === 0 ? (
              <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-700">
                <p>Aucun événement à cette date. Essayez un autre jour ou un autre thème.</p>
                {nextEvent && (
                  <button
                    type="button"
                    onClick={() => goToEvent(nextEvent.date_debut)}
                    className={SECONDARY_BUTTON_CLASS}
                  >
                    Voir le prochain événement ({formatDayLong(parseLocalDateTime(nextEvent.date_debut))})
                  </button>
                )}
              </div>
            ) : (
              <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {listed.map((evenement) => (
                  <li key={evenement.id_evenement}>
                    <EventCard
                      evenement={evenement}
                      now={now}
                      isAuthenticated={Boolean(token)}
                      isRegistered={agenda.registeredIds.has(evenement.id_evenement)}
                      pending={agenda.pendingId === evenement.id_evenement}
                      canDelete={
                        user?.type_profil === 'admin' ||
                        (canPublish && evenement.created_by === user?.id_utilisateur)
                      }
                      onRegister={(id) => void agenda.register(id)}
                      onCancel={(id) => void agenda.cancelRegistration(id)}
                      onLoginRequest={onLoginRequest}
                      onDelete={(id) => void agenda.removeEvenement(id)}
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : (
        <div className="space-y-4">
          {news.error && (
            <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              <strong>Erreur :</strong> {news.error}
            </div>
          )}
          <NewsFeed
            actualites={news.actualites}
            loading={news.loading}
            currentUser={user}
            onCreate={news.addActualite}
            onDelete={news.removeActualite}
          />
        </div>
      )}
    </section>
  );
}
