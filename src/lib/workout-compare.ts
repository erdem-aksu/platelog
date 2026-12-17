import {
  alignPreviousSets,
  getPreviousSetDelta,
  getSetMetricsMode,
  type PreviousSetDeltaDirection,
} from './labels';
import type { Workout } from './types';

export function workoutVolumeKg(workout: Pick<Workout, 'exercises'>): number {
  return workout.exercises.reduce(
    (sum, ex) => sum + ex.sets.reduce((acc, s) => acc + (s.weight_kg && s.reps ? s.weight_kg * s.reps : 0), 0),
    0
  );
}

/**
 * The most recent workout of the same routine that started before `current`.
 * `candidates` may be in any order and may include `current` itself.
 */
export function findPreviousRoutineWorkout<T extends Pick<Workout, 'id' | 'routine_id' | 'start_time'>>(
  current: Pick<Workout, 'id' | 'routine_id' | 'start_time'>,
  candidates: T[]
): T | null {
  if (!current.routine_id) return null;
  const currentMs = Date.parse(current.start_time);
  let best: T | null = null;
  for (const w of candidates) {
    if (w.id === current.id || w.routine_id !== current.routine_id) continue;
    const ms = Date.parse(w.start_time);
    if (!(ms < currentMs)) continue;
    if (!best || ms > Date.parse(best.start_time)) best = w;
  }
  return best;
}

export interface WorkoutComparison {
  /** Rounded percent change; null when the previous workout had no weighted volume. */
  volumePct: number | null;
  durationDeltaMin: number;
  setsUp: number;
  setsDown: number;
  /** Per current exercise index, per set index: direction against the aligned set of the previous session. */
  setDeltas: Array<Array<PreviousSetDeltaDirection | null>>;
}

function durationMs(w: Pick<Workout, 'start_time' | 'end_time'>): number {
  return Math.max(0, Date.parse(w.end_time) - Date.parse(w.start_time));
}

export function compareWorkouts(current: Workout, previous: Workout): WorkoutComparison {
  const prevVolume = workoutVolumeKg(previous);
  const curVolume = workoutVolumeKg(current);
  const volumePct = prevVolume > 0 ? Math.round(((curVolume - prevVolume) / prevVolume) * 100) : null;
  const durationDeltaMin = Math.round((durationMs(current) - durationMs(previous)) / 60000);

  // The same exercise can appear twice in a session; match occurrences in order.
  const prevByTemplate = new Map<string, Workout['exercises']>();
  for (const ex of previous.exercises) {
    const list = prevByTemplate.get(ex.exercise_template_id) ?? [];
    list.push(ex);
    prevByTemplate.set(ex.exercise_template_id, list);
  }
  const used = new Map<string, number>();

  let setsUp = 0;
  let setsDown = 0;
  const setDeltas = current.exercises.map((ex) => {
    const occurrence = used.get(ex.exercise_template_id) ?? 0;
    used.set(ex.exercise_template_id, occurrence + 1);
    const prevEx = prevByTemplate.get(ex.exercise_template_id)?.[occurrence];
    if (!prevEx) return ex.sets.map(() => null);
    const aligned = alignPreviousSets(ex.sets, prevEx.sets);
    const mode = getSetMetricsMode(ex.type);
    return ex.sets.map((s, i) => {
      if (s.type === 'warmup') return null;
      const delta = getPreviousSetDelta({
        mode,
        currentWeightKg: s.weight_kg,
        currentReps: s.reps,
        currentDurationSeconds: s.duration_seconds,
        currentDistanceMeters: s.distance_meters,
        previous: aligned[i],
      });
      if (delta === 'up') setsUp++;
      else if (delta === 'down') setsDown++;
      return delta;
    });
  });

  return { volumePct, durationDeltaMin, setsUp, setsDown, setDeltas };
}
