import { t } from '@/lib/i18n';
import type { Workout } from '@/lib/types';

export interface RoutineHistoryInfo {
  lastStart: string | null;
  typicalMinutes: number | null;
}

const MIN_PLAUSIBLE_MINUTES = 5;
const MAX_PLAUSIBLE_MINUTES = 240;

/** Last session and typical duration (median of the latest three) per routine, from recent workouts (newest first). */
export function summarizeRoutineHistory(workouts: Pick<Workout, 'routine_id' | 'start_time' | 'end_time'>[]) {
  const durations = new Map<string, number[]>();
  const result = new Map<string, RoutineHistoryInfo>();

  for (const w of workouts) {
    if (!w.routine_id) continue;
    if (!result.has(w.routine_id)) result.set(w.routine_id, { lastStart: w.start_time, typicalMinutes: null });
    const list = durations.get(w.routine_id) ?? [];
    if (list.length >= 3) continue;
    const minutes = (Date.parse(w.end_time) - Date.parse(w.start_time)) / 60000;
    if (Number.isFinite(minutes) && minutes >= MIN_PLAUSIBLE_MINUTES && minutes <= MAX_PLAUSIBLE_MINUTES) {
      list.push(minutes);
      durations.set(w.routine_id, list);
    }
  }

  for (const [id, list] of durations) {
    const sorted = [...list].sort((a, b) => a - b);
    const info = result.get(id);
    if (info) info.typicalMinutes = Math.round(sorted[Math.floor(sorted.length / 2)]);
  }
  return result;
}

/** True when the session started on the local calendar day of `now`. */
export function isSessionToday(iso: string, now = new Date()): boolean {
  const date = new Date(iso);
  return !Number.isNaN(date.getTime()) && localDayNumber(date) === localDayNumber(now);
}

function localDayNumber(d: Date) {
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
}

export function formatLastSession(iso: string, now = new Date()): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const days = localDayNumber(now) - localDayNumber(date);
  if (days <= 0) return t('Son: bugün');
  if (days === 1) return t('Son: dün');
  return t('Son: {n} gün önce', { n: days });
}
