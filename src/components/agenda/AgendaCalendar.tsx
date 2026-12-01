import type { Evenement } from '../../types/agenda';
import {
  formatDayLong,
  formatPeriodTitle,
  formatTime,
  getMonthGrid,
  getWeekDays,
  isSameDay,
  parseLocalDateTime,
  toDayKey,
  type CalendarView,
} from './calendar-utils';
import { SECONDARY_BUTTON_CLASS, TYPE_EVENEMENT_META, chipClass } from './labels';

const WEEKDAY_LABELS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

export interface AgendaCalendarProps {
  view: CalendarView;
  referenceDate: Date;
  today: Date;
  selectedDay: Date | null;
  eventsByDay: Map<string, Evenement[]>;
  onViewChange: (view: CalendarView) => void;
  onNavigate: (step: 1 | -1) => void;
  onToday: () => void;
  onSelectDay: (day: Date) => void;
}

function dayLabel(day: Date, count: number): string {
  const events =
    count === 0 ? 'aucun événement' : `${count} événement${count > 1 ? 's' : ''}`;
  return `${formatDayLong(day)}, ${events}`;
}

export function AgendaCalendar({
  view,
  referenceDate,
  today,
  selectedDay,
  eventsByDay,
  onViewChange,
  onNavigate,
  onToday,
  onSelectDay,
}: AgendaCalendarProps) {
  const periodTitle = formatPeriodTitle(view, referenceDate);
  const unit = view === 'month' ? 'Mois' : 'Semaine';

  return (
    <section
      data-slot="agenda-calendar"
      aria-label={`Calendrier : ${periodTitle}`}
      className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate(-1)}
            aria-label={`${unit} précédent${view === 'week' ? 'e' : ''}`}
            className={SECONDARY_BUTTON_CLASS}
          >
            <span aria-hidden="true">←</span>
          </button>
          <h3
            aria-live="polite"
            className="min-w-0 flex-1 text-center text-base font-bold text-slate-900 first-letter:uppercase sm:text-lg"
          >
            {periodTitle}
          </h3>
          <button
            type="button"
            onClick={() => onNavigate(1)}
            aria-label={`${unit} suivant${view === 'week' ? 'e' : ''}`}
            className={SECONDARY_BUTTON_CLASS}
          >
            <span aria-hidden="true">→</span>
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Type de vue">
          <button type="button" onClick={onToday} className={chipClass(false)}>
            Aujourd&apos;hui
          </button>
          <button
            type="button"
            aria-pressed={view === 'month'}
            onClick={() => onViewChange('month')}
            className={chipClass(view === 'month')}
          >
            Vue mois
          </button>
          <button
            type="button"
            aria-pressed={view === 'week'}
            onClick={() => onViewChange('week')}
            className={chipClass(view === 'week')}
          >
            Vue semaine
          </button>
        </div>
      </div>

      {view === 'month' ? (
        <div className="mt-4">
          <div aria-hidden="true" className="grid grid-cols-7 gap-1 pb-1 text-center">
            {WEEKDAY_LABELS.map((label) => (
              <span key={label} className="text-xs font-semibold uppercase text-slate-600">
                {label}
              </span>
            ))}
          </div>
          <div data-slot="agenda-month-grid" className="grid grid-cols-7 gap-1">
            {getMonthGrid(referenceDate).map((day) => {
              const events = eventsByDay.get(toDayKey(day)) ?? [];
              const inMonth = day.getMonth() === referenceDate.getMonth();
              const selected = selectedDay !== null && isSameDay(day, selectedDay);
              const isToday = isSameDay(day, today);
              return (
                <button
                  key={toDayKey(day)}
                  type="button"
                  onClick={() => onSelectDay(day)}
                  aria-pressed={selected}
                  aria-current={isToday ? 'date' : undefined}
                  aria-label={dayLabel(day, events.length)}
                  className={[
                    'flex min-h-[3.25rem] flex-col items-center rounded-lg border p-1 text-sm transition focus:outline-none focus:ring-2 focus:ring-brand-500 sm:min-h-[4.5rem] sm:items-start sm:p-2',
                    selected
                      ? 'border-brand-700 bg-brand-50'
                      : 'border-slate-200 hover:bg-slate-50',
                    inMonth ? 'text-slate-900' : 'text-slate-500',
                  ].join(' ')}
                >
                  <span
                    className={[
                      'inline-flex h-7 w-7 items-center justify-center rounded-full font-semibold',
                      isToday ? 'bg-brand-700 text-white' : '',
                    ].join(' ')}
                  >
                    {day.getDate()}
                  </span>
                  {events.length > 0 && (
                    <span aria-hidden="true" className="mt-1 flex flex-wrap gap-0.5">
                      {events.slice(0, 3).map((evenement) => (
                        <span
                          key={evenement.id_evenement}
                          className={`h-2 w-2 rounded-full ${TYPE_EVENEMENT_META[evenement.type_evenement].dot}`}
                        />
                      ))}
                      {events.length > 3 && (
                        <span className="text-[10px] font-semibold text-slate-700">
                          +{events.length - 3}
                        </span>
                      )}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <ol data-slot="agenda-week" className="mt-4 grid grid-cols-1 gap-2 md:grid-cols-7">
          {getWeekDays(referenceDate).map((day) => {
            const events = eventsByDay.get(toDayKey(day)) ?? [];
            const selected = selectedDay !== null && isSameDay(day, selectedDay);
            return (
              <li key={toDayKey(day)}>
                <button
                  type="button"
                  onClick={() => onSelectDay(day)}
                  aria-pressed={selected}
                  aria-current={isSameDay(day, today) ? 'date' : undefined}
                  aria-label={dayLabel(day, events.length)}
                  className={[
                    'flex h-full w-full flex-col gap-1 rounded-lg border p-2 text-left text-sm transition focus:outline-none focus:ring-2 focus:ring-brand-500 md:min-h-[8rem]',
                    selected ? 'border-brand-700 bg-brand-50' : 'border-slate-200 hover:bg-slate-50',
                  ].join(' ')}
                >
                  <span className="font-semibold text-slate-900 first-letter:uppercase">
                    {formatDayLong(day)}
                  </span>
                  {events.length === 0 ? (
                    <span className="text-xs text-slate-600">Rien de prévu</span>
                  ) : (
                    events.map((evenement) => (
                      <span
                        key={evenement.id_evenement}
                        aria-hidden="true"
                        className={`truncate rounded-md border px-1.5 py-0.5 text-xs ${TYPE_EVENEMENT_META[evenement.type_evenement].badge}`}
                      >
                        {formatTime(parseLocalDateTime(evenement.date_debut))} {evenement.titre}
                      </span>
                    ))
                  )}
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
