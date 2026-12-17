import { msg, localeTag, t } from './i18n';

// Values are Turkish keys; use `t()` or the helpers below to display them.
export const MUSCLE_LABELS: Record<string, string> = {
  abdominals: msg('Karın'),
  abductors: msg('Abdüktör'),
  adductors: msg('Addüktör'),
  biceps: msg('Biceps'),
  calves: msg('Baldır'),
  cardio: msg('Kardiyo'),
  chest: msg('Göğüs'),
  forearms: msg('Ön Kol'),
  full_body: msg('Tüm Vücut'),
  glutes: msg('Kalça'),
  hamstrings: msg('Arka Bacak'),
  lats: msg('Kanat (Lats)'),
  lower_back: msg('Bel'),
  neck: msg('Boyun'),
  quadriceps: msg('Ön Bacak'),
  shoulders: msg('Omuz'),
  traps: msg('Trapez'),
  triceps: msg('Triceps'),
  upper_back: msg('Üst Sırt'),
  other: msg('Diğer'),
};

export const EQUIPMENT_LABELS: Record<string, string> = {
  none: msg('Vücut Ağırlığı'),
  barbell: msg('Halter (Barbell)'),
  dumbbell: msg('Dambıl'),
  kettlebell: msg('Kettlebell'),
  machine: msg('Makine'),
  plate: msg('Plaka'),
  resistance_band: msg('Direnç Bandı'),
  suspension: msg('TRX / Askı'),
  other: msg('Diğer'),
};

export const EXERCISE_TYPE_LABELS: Record<string, string> = {
  weight_reps: msg('Ağırlık & Tekrar'),
  reps_only: msg('Tekrar (Ağırlıksız)'),
  duration: msg('Süre'),
  distance_duration: msg('Mesafe & Süre'),
  weight_duration: msg('Ağırlık & Süre'),
  bodyweight_reps: msg('Vücut Ağırlığı Tekrar'),
  weighted_bodyweight: msg('Ağırlıklı Vücut Ağırlığı'),
  assisted_bodyweight: msg('Destekli Vücut Ağırlığı'),
};

export function muscleLabel(key?: string | null): string {
  if (!key) return t('Diğer');
  return t(MUSCLE_LABELS[key] || key);
}

export function equipmentLabel(key?: string | null): string {
  if (!key) return t('Diğer');
  return t(EQUIPMENT_LABELS[key] || key);
}

export function formatDurationSeconds(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatWorkoutDuration(startIso: string, endIso: string): string {
  const diffMs = Math.max(0, new Date(endIso).getTime() - new Date(startIso).getTime());
  const mins = Math.round(diffMs / 60000);
  if (mins < 60) return t('{m} dk', { m: mins });
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? t('{h} sa {m} dk', { h, m }) : t('{h} sa', { h });
}

export function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat(localeTag(), {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 16);
  }
}

export function formatKg(val: number): string {
  const rounded = Math.round(val * 100) / 100;
  if (Number.isInteger(rounded)) return String(rounded);
  return Number(rounded.toFixed(2)).toString();
}

// Default names created by the app; if the user renames them they are shown as is.
const BUILTIN_NAMES = new Set<string>([
  msg('Sporcu'),
  msg('Örnek Sporcu'),
  msg('Ev Salonu'),
  msg('Olimpik Barbell'),
  msg('Olimpik EZ-Bar'),
  msg('Standart Dambıl'),
  msg('Hazır Dambıl'),
  msg('Sehpa Bacak Pimi'),
  msg('Sabit Barbell (Rack)'),
  msg('Sabit Z-Bar'),
  msg('Sabit Dambıl Çifti'),
]);

/** Used when displaying profile, gym, bar and station names (not in edit fields). */
export function displayName(name: string): string {
  return BUILTIN_NAMES.has(name) ? t(name) : name;
}

export function getWorkingSetNumbers(sets: ReadonlyArray<{ type?: string | null }>): number[] {
  let working = 0;
  return sets.map((set) => {
    if (set.type === 'warmup') return 0;
    working += 1;
    return working;
  });
}

/**
 * Aligns the previous workout's sets to the current sets by kind, not by
 * absolute position: warmups match warmups in order, all other sets match
 * working sets in order. Saving a workout drops uncompleted sets (e.g. a
 * skipped warmup), so positional matching would shift every later set by one
 * and leave the last working set without a previous value.
 */
export function alignPreviousSets<T extends { type?: string | null }>(
  currentSets: ReadonlyArray<{ type?: string | null }>,
  previousSets: ReadonlyArray<T>
): Array<T | undefined> {
  const previousWarmups = previousSets.filter((s) => s.type === 'warmup');
  const previousWorking = previousSets.filter((s) => s.type !== 'warmup');
  let warmupIdx = 0;
  let workingIdx = 0;
  return currentSets.map((s) => {
    if (s.type === 'warmup') return previousWarmups[warmupIdx++];
    return previousWorking[workingIdx++];
  });
}

export type PreviousSetDeltaDirection = 'up' | 'down';

export interface PreviousSetDeltaInput {
  mode: 'weight_reps' | 'reps_only' | 'duration' | 'distance_duration';
  currentWeightKg: number | null;
  currentReps: number | null;
  currentDurationSeconds: number | null;
  currentDistanceMeters: number | null;
  previous:
    | {
        weight_kg: number | null;
        reps: number | null;
        duration_seconds: number | null;
        distance_meters: number | null;
      }
    | undefined;
}

function compareNumbers(
  current: number | null,
  previous: number | null
): PreviousSetDeltaDirection | null {
  if (current === null || previous === null) return null;
  if (current > previous) return 'up';
  if (current < previous) return 'down';
  return null;
}

/**
 * Compares the values entered for the current set against its aligned
 * previous set. Returns 'up'/'down' when the current performance differs,
 * or null when equal or not comparable yet. Weight×reps sets compare by
 * estimated 1RM so a heavier-but-fewer-reps set still reads as progress.
 */
export function getPreviousSetDelta(input: PreviousSetDeltaInput): PreviousSetDeltaDirection | null {
  const prev = input.previous;
  if (!prev) return null;

  if (input.mode === 'duration') {
    return compareNumbers(input.currentDurationSeconds, prev.duration_seconds);
  }
  if (input.mode === 'reps_only') {
    return compareNumbers(input.currentReps, prev.reps);
  }
  if (input.mode === 'distance_duration') {
    return (
      compareNumbers(input.currentDistanceMeters, prev.distance_meters) ??
      compareNumbers(input.currentDurationSeconds, prev.duration_seconds)
    );
  }

  const curWeight = input.currentWeightKg;
  const curReps = input.currentReps;
  if (curWeight !== null && curWeight > 0 && curReps !== null && curReps > 0 && prev.weight_kg !== null && prev.weight_kg > 0 && prev.reps !== null && prev.reps > 0) {
    const curE1rm = calcEpley1RM(curWeight, curReps);
    const prevE1rm = calcEpley1RM(prev.weight_kg, prev.reps);
    if (curE1rm !== prevE1rm) return curE1rm > prevE1rm ? 'up' : 'down';
    return null;
  }
  return compareNumbers(curWeight, prev.weight_kg) ?? compareNumbers(curReps, prev.reps);
}

export function getSetMetricsMode(type?: string | null): 'weight_reps' | 'reps_only' | 'duration' | 'distance_duration' {
  if (type === 'duration') return 'duration';
  if (type === 'distance_duration') return 'distance_duration';
  if (type === 'reps_only' || type === 'bodyweight_reps') return 'reps_only';
  return 'weight_reps';
}

export function safeUuid(): string {
  if (typeof crypto !== 'undefined') {
    if (typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    if (typeof crypto.getRandomValues === 'function') {
      const bytes = new Uint8Array(16);
      crypto.getRandomValues(bytes);
      bytes[6] = (bytes[6] & 0x0f) | 0x40;
      bytes[8] = (bytes[8] & 0x3f) | 0x80;
      const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
      return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    }
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

const SUPERSET_STYLES = [
  { border: '#a855f7', badgeBg: 'bg-purple-500/15', badgeText: 'text-purple-500', letter: 'A' },
  { border: '#f59e0b', badgeBg: 'bg-amber-500/15', badgeText: 'text-amber-500', letter: 'B' },
  { border: '#06b6d4', badgeBg: 'bg-cyan-500/15', badgeText: 'text-cyan-500', letter: 'C' },
  { border: '#f43f5e', badgeBg: 'bg-rose-500/15', badgeText: 'text-rose-500', letter: 'D' },
  { border: '#10b981', badgeBg: 'bg-emerald-500/15', badgeText: 'text-emerald-500', letter: 'E' },
];

export function getSupersetStyle(supersetId: number | null | undefined) {
  if (supersetId === null || supersetId === undefined) return null;
  const idx = Math.abs(Math.floor(supersetId)) % SUPERSET_STYLES.length;
  return SUPERSET_STYLES[idx];
}

export function calcEpley1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return weightKg;
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10;
}
