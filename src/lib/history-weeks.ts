import { localeTag, t } from './i18n';
import type { Workout } from './types';
import { workoutVolumeKg } from './workout-compare';

export interface HistoryWeek {
  /** Local Monday of the week, YYYY-MM-DD. */
  weekStart: string;
  label: string;
  workouts: Workout[];
  /** Lifted volume (kg × reps). */
  volumeKg: number;
}

/** Local midnight of the Monday of the week containing `d`. */
export function localMonday(d: Date): Date {
  const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return monday;
}

function dateKey(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function addDays(d: Date, days: number): Date {
  const out = new Date(d);
  out.setDate(out.getDate() + days);
  return out;
}

/** "This week", "Last week", else a date range; the year is shown when it is not the current one. */
export function weekLabel(monday: Date, now: Date = new Date()): string {
  const key = dateKey(monday);
  if (key === dateKey(localMonday(now))) return t('Bu hafta');
  if (key === dateKey(addDays(localMonday(now), -7))) return t('Geçen hafta');
  const end = addDays(monday, 6);
  return new Intl.DateTimeFormat(localeTag(), {
    day: 'numeric',
    month: 'short',
    ...(end.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }),
  }).formatRange(monday, end);
}

/**
 * Groups workouts into local Monday-start weeks, newest first. Totals cover the workouts passed in,
 * i.e. the pages loaded so far.
 */
export function groupWorkoutsByWeek(workouts: Workout[], now: Date = new Date()): HistoryWeek[] {
  const sorted = [...workouts].sort((a, b) => Date.parse(b.start_time) - Date.parse(a.start_time));
  const weeks = new Map<string, HistoryWeek>();
  for (const workout of sorted) {
    const start = new Date(workout.start_time);
    if (Number.isNaN(start.getTime())) continue;
    const monday = localMonday(start);
    const weekStart = dateKey(monday);
    let week = weeks.get(weekStart);
    if (!week) {
      week = { weekStart, label: weekLabel(monday, now), workouts: [], volumeKg: 0 };
      weeks.set(weekStart, week);
    }
    week.workouts.push(workout);
    week.volumeKg += workoutVolumeKg(workout);
  }
  return [...weeks.values()];
}
