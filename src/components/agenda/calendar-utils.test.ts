import { describe, expect, it } from 'vitest';
import {
  addMonths,
  formatEventSchedule,
  formatPeriodTitle,
  getMonthGrid,
  getVisibleRange,
  getWeekDays,
  groupByDay,
  hasStarted,
  isFinished,
  parseLocalDateTime,
  shiftReference,
  startOfWeek,
  toDayKey,
} from './calendar-utils';
import { makeEvenement } from '../../test/agendaFixtures';

describe('calendar-utils', () => {
  const tuesday = new Date(2026, 11, 1, 9, 30);

  it('computes weeks starting on Monday', () => {
    expect(toDayKey(startOfWeek(tuesday))).toBe('2026-11-30');
    expect(toDayKey(startOfWeek(new Date(2026, 11, 6)))).toBe('2026-11-30');
    const week = getWeekDays(tuesday);
    expect(week).toHaveLength(7);
    expect(toDayKey(week[6])).toBe('2026-12-06');
  });

  it('builds a month grid made of full weeks', () => {
    const grid = getMonthGrid(tuesday);
    expect(grid.length % 7).toBe(0);
    expect(toDayKey(grid[0])).toBe('2026-11-30');
    expect(toDayKey(grid[grid.length - 1])).toBe('2027-01-03');
    expect(getMonthGrid(new Date(2027, 1, 10))).toHaveLength(28);
  });

  it('computes visible ranges and navigation', () => {
    const month = getVisibleRange('month', tuesday);
    expect(toDayKey(month.start)).toBe('2026-12-01');
    expect(toDayKey(month.end)).toBe('2027-01-01');
    const week = getVisibleRange('week', tuesday);
    expect(toDayKey(week.end)).toBe('2026-12-07');
    expect(toDayKey(shiftReference('week', tuesday, 1))).toBe('2026-12-08');
    expect(toDayKey(shiftReference('month', tuesday, -1))).toBe('2026-11-01');
    expect(toDayKey(addMonths(tuesday, 1))).toBe('2027-01-01');
  });

  it('formats titles and schedules in French', () => {
    expect(formatPeriodTitle('month', tuesday)).toBe('décembre 2026');
    expect(formatPeriodTitle('week', tuesday)).toBe('Semaine du 30 novembre au 6 décembre');
    expect(formatEventSchedule(makeEvenement())).toBe('mercredi 2 décembre, de 14:00 à 17:00');
    expect(formatEventSchedule(makeEvenement({ date_fin: null }))).toBe(
      'mercredi 2 décembre à 14:00',
    );
    expect(formatEventSchedule(makeEvenement({ date_fin: '2026-12-03T12:00:00' }))).toBe(
      'Du mercredi 2 décembre à 14:00 au jeudi 3 décembre à 12:00',
    );
  });

  it('groups events by day and reads local datetimes', () => {
    const groups = groupByDay([
      makeEvenement({ id_evenement: 2, date_debut: '2026-12-02T18:00:00' }),
      makeEvenement({ id_evenement: 1 }),
      makeEvenement({ id_evenement: 3, date_debut: '2026-12-05T10:00:00' }),
    ]);
    expect(groups.get('2026-12-02')?.map((e) => e.id_evenement)).toEqual([1, 2]);
    expect(groups.get('2026-12-05')).toHaveLength(1);
    expect(parseLocalDateTime('2026-12-02').getHours()).toBe(0);
  });

  it('tells whether an event started or finished', () => {
    const evenement = makeEvenement();
    expect(hasStarted(evenement, tuesday)).toBe(false);
    expect(isFinished(evenement, tuesday)).toBe(false);
    const during = new Date(2026, 11, 2, 15);
    expect(hasStarted(evenement, during)).toBe(true);
    expect(isFinished(evenement, during)).toBe(false);
    expect(isFinished(makeEvenement({ date_fin: null }), during)).toBe(true);
    expect(isFinished(makeEvenement({ date_debut: '2020-01-01T10:00:00', date_fin: null }))).toBe(
      true,
    );
  });
});
