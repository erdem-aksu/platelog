export const MUSCLE_LABELS: Record<string, string> = {
  abdominals: 'Karın',
  abductors: 'Abdüktör',
  adductors: 'Addüktör',
  biceps: 'Biceps',
  calves: 'Baldır',
  cardio: 'Kardiyo',
  chest: 'Göğüs',
  forearms: 'Ön Kol',
  full_body: 'Tüm Vücut',
  glutes: 'Kalça',
  hamstrings: 'Arka Bacak',
  lats: 'Kanat (Lats)',
  lower_back: 'Bel',
  neck: 'Boyun',
  quadriceps: 'Ön Bacak',
  shoulders: 'Omuz',
  traps: 'Trapez',
  triceps: 'Triceps',
  upper_back: 'Üst Sırt',
  other: 'Diğer',
};

export const EQUIPMENT_LABELS: Record<string, string> = {
  none: 'Vücut Ağırlığı',
  barbell: 'Halter (Barbell)',
  dumbbell: 'Dambıl',
  kettlebell: 'Kettlebell',
  machine: 'Makine',
  plate: 'Plaka',
  resistance_band: 'Direnç Bandı',
  suspension: 'TRX / Askı',
  other: 'Diğer',
};

export const EXERCISE_TYPE_LABELS: Record<string, string> = {
  weight_reps: 'Ağırlık & Tekrar',
  reps_only: 'Tekrar (Ağırlıksız)',
  duration: 'Süre',
  distance_duration: 'Mesafe & Süre',
  weight_duration: 'Ağırlık & Süre',
  bodyweight_reps: 'Vücut Ağırlığı Tekrar',
  weighted_bodyweight: 'Ağırlıklı Vücut Ağırlığı',
  assisted_bodyweight: 'Destekli Vücut Ağırlığı',
};

export function muscleLabel(key?: string | null): string {
  if (!key) return 'Diğer';
  return MUSCLE_LABELS[key] || key;
}

export function equipmentLabel(key?: string | null): string {
  if (!key) return 'Diğer';
  return EQUIPMENT_LABELS[key] || key;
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
  if (mins < 60) return `${mins} dk`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h} sa ${m} dk` : `${h} sa`;
}

export function formatTurkishDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('tr-TR', {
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
