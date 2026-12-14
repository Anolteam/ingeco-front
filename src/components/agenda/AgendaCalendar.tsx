import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button, Card } from '../ui';
import type { Evenement } from '../../types/agenda';
import {
  formatPeriodTitle,
  getMonthGrid,
  getWeekDays,
  isSameDay,
  toDayKey,
  type CalendarView,
} from '../../utils/calendar';

const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

export interface AgendaCalendarProps {
  view: CalendarView;
  referenceDate: Date;
  today: Date;
  selectedDay: Date | null;
  eventsByDay: Map<string, Evenement[]>;
  onShiftPeriod: (step: 1 | -1) => void;
  onSelectDay: (day: Date | null) => void;
  onGoToday: () => void;
}

export function AgendaCalendar({
  view,
  referenceDate,
  today,
  selectedDay,
  eventsByDay,
  onShiftPeriod,
  onSelectDay,
  onGoToday,
}: AgendaCalendarProps) {
  const days = view === 'week' ? getWeekDays(referenceDate) : getMonthGrid(referenceDate);
  const prevLabel = view === 'week' ? 'Semaine précédente' : 'Mois précédent';
  const nextLabel = view === 'week' ? 'Semaine suivante' : 'Mois suivant';

  return (
    <Card surface="100" padding="lg" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xl font-bold capitalize text-ink">
          {formatPeriodTitle(view, referenceDate)}
        </h3>

        <div className="flex items-center gap-1.5">
          <Button variant="secondary" size="sm" onClick={onGoToday} className="min-h-[44px]">
            Aujourd&apos;hui
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={prevLabel}
            onClick={() => onShiftPeriod(-1)}
          >
            <ChevronLeft size={18} strokeWidth={1.75} aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={nextLabel}
            onClick={() => onShiftPeriod(1)}
          >
            <ChevronRight size={18} strokeWidth={1.75} aria-hidden="true" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((dayName) => (
          <div key={dayName} className="py-1.5 text-xs font-medium text-ink-muted">
            {dayName}
          </div>
        ))}

        {days.map((day) => {
          const key = toDayKey(day);
          const dayEvents = eventsByDay.get(key) ?? [];
          const isCurrentMonth = day.getMonth() === referenceDate.getMonth();
          const isSelected = selectedDay !== null && isSameDay(day, selectedDay);
          const isToday = isSameDay(day, today);
          const dotCount = Math.min(dayEvents.length, 2);

          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectDay(isSelected ? null : day)}
              aria-pressed={isSelected}
              aria-label={`${day.getDate()} (${dayEvents.length} événement${dayEvents.length > 1 ? 's' : ''})`}
              className={[
                'mx-auto flex h-11 w-11 flex-col items-center justify-center rounded-full text-sm tabular-nums',
                'transition-colors duration-[var(--transition-duration)]',
                'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]',
                isSelected
                  ? 'bg-brand font-semibold text-brand-ink'
                  : isToday
                    ? 'bg-brand-soft font-semibold text-ink ring-2 ring-brand/40'
                    : isCurrentMonth || view === 'week'
                      ? 'text-ink hover:bg-surface-200'
                      : 'text-ink-muted/50 hover:bg-surface-200',
              ].join(' ')}
            >
              <span>{day.getDate()}</span>
              {dotCount > 0 && (
                <span aria-hidden="true" className="mt-0.5 flex items-center gap-0.5">
                  {Array.from({ length: dotCount }).map((_, idx) => (
                    <span
                      key={idx}
                      className={[
                        'h-1.5 w-1.5 rounded-full',
                        isSelected ? 'bg-brand-ink' : 'bg-brand',
                      ].join(' ')}
                    />
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </Card>
  );
}
