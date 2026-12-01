import type { Evenement } from '../../types/agenda';

export type CalendarView = 'month' | 'week';

const LOCALE = 'fr-FR';

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** Weeks start on Monday (French convention). */
export function startOfWeek(date: Date): Date {
  const offset = (date.getDay() + 6) % 7;
  return addDays(startOfDay(date), -offset);
}

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function addMonths(date: Date, months: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + months, 1);
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function toDayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Backend datetimes are local times without timezone ("2026-12-02T14:00:00"). */
export function parseLocalDateTime(value: string): Date {
  return new Date(value.length === 10 ? `${value}T00:00:00` : value);
}

export function getWeekDays(reference: Date): Date[] {
  const start = startOfWeek(reference);
  return Array.from({ length: 7 }, (_, index) => addDays(start, index));
}

/** Full weeks (Monday to Sunday) covering the month of `reference`. */
export function getMonthGrid(reference: Date): Date[] {
  const first = startOfMonth(reference);
  const gridStart = startOfWeek(first);
  const nextMonth = addMonths(first, 1);
  const days: Date[] = [];
  for (let day = gridStart; day < nextMonth || days.length % 7 !== 0; day = addDays(day, 1)) {
    days.push(day);
  }
  return days;
}

/** Visible period as [start, end) local dates. */
export function getVisibleRange(view: CalendarView, reference: Date): { start: Date; end: Date } {
  if (view === 'week') {
    const start = startOfWeek(reference);
    return { start, end: addDays(start, 7) };
  }
  const start = startOfMonth(reference);
  return { start, end: addMonths(start, 1) };
}

export function shiftReference(view: CalendarView, reference: Date, step: 1 | -1): Date {
  return view === 'week' ? addDays(reference, 7 * step) : addMonths(reference, step);
}

export function groupByDay(evenements: Evenement[]): Map<string, Evenement[]> {
  const groups = new Map<string, Evenement[]>();
  [...evenements]
    .sort((a, b) => a.date_debut.localeCompare(b.date_debut))
    .forEach((evenement) => {
      const key = toDayKey(parseLocalDateTime(evenement.date_debut));
      groups.set(key, [...(groups.get(key) ?? []), evenement]);
    });
  return groups;
}

export function formatDayLong(date: Date): string {
  return date.toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' });
}

export function formatTime(date: Date): string {
  return date.toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' });
}

export function formatMonthTitle(date: Date): string {
  return date.toLocaleDateString(LOCALE, { month: 'long', year: 'numeric' });
}

export function formatPeriodTitle(view: CalendarView, reference: Date): string {
  if (view === 'month') {
    return formatMonthTitle(reference);
  }
  const days = getWeekDays(reference);
  const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' };
  return `Semaine du ${days[0].toLocaleDateString(LOCALE, options)} au ${days[6].toLocaleDateString(LOCALE, options)}`;
}

export function formatEventSchedule(evenement: Evenement): string {
  const start = parseLocalDateTime(evenement.date_debut);
  const day = formatDayLong(start);
  if (!evenement.date_fin) {
    return `${day} à ${formatTime(start)}`;
  }
  const end = parseLocalDateTime(evenement.date_fin);
  if (isSameDay(start, end)) {
    return `${day}, de ${formatTime(start)} à ${formatTime(end)}`;
  }
  return `Du ${day} à ${formatTime(start)} au ${formatDayLong(end)} à ${formatTime(end)}`;
}

export function isFinished(evenement: Evenement, now: Date = new Date()): boolean {
  return parseLocalDateTime(evenement.date_fin ?? evenement.date_debut) < now;
}

export function hasStarted(evenement: Evenement, now: Date = new Date()): boolean {
  return parseLocalDateTime(evenement.date_debut) <= now;
}
