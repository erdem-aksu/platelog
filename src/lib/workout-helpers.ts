import { msg, t } from './i18n';
import { getSetMetricsMode } from './labels';
import type { ActiveWorkoutDraft, AuditItem } from './types';

export type DraftExercise = ActiveWorkoutDraft['exercises'][number];
export type DraftSet = DraftExercise['sets'][number];

function toNumOrNull(val: string): number | null {
  if (val === '') return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

export type ExerciseStatus = 'done' | 'current' | 'upcoming' | 'skipped';

export function progressionHintsForRoutine(items: AuditItem[], routineId: string): Record<string, AuditItem> {
  const hints: Record<string, AuditItem> = {};
  for (const item of items) {
    if (item.routine_id !== routineId || item.tag !== msg('KİLO ARTIR')) continue;
    if (!item.recommended_weight_kg || item.recommended_weight_kg <= item.workout_max_weight) continue;
    hints[item.exercise_template_id] = item;
  }
  return hints;
}

const isWorkingSet = (s: DraftSet) => s.type !== 'warmup';

/** Sets today's open working sets to the suggested weight; warm-ups and finished sets stay as they are. */
export function applyWorkingWeight(sets: DraftSet[], weightKg: number): DraftSet[] {
  return sets.map((s) => (isWorkingSet(s) && !s.completed ? { ...s, weight_kg: String(weightKg) } : s));
}

/** True once every working set already carries at least the suggested weight. */
export function workingWeightReached(sets: DraftSet[], weightKg: number): boolean {
  const working = sets.filter(isWorkingSet);
  return working.length > 0 && working.every((s) => (toNumOrNull(s.weight_kg) ?? 0) >= weightKg - 0.01);
}

/**
 * The exercise the lifter last touched (by draft_key) is current, so a skipped set in an earlier exercise
 * does not stay current after they have moved on. An unfinished exercise is skipped once it was collapsed or
 * a set was ticked further down (superset partners alternate, so they don't count).
 */
export function computeExerciseStatuses(exercises: DraftExercise[], activeKey?: string): ExerciseStatus[] {
  const isDone = (ex: DraftExercise) => ex.sets.length > 0 && ex.sets.every((s) => s.completed);
  const isSkipped = (ex: DraftExercise, idx: number) =>
    ex.collapsed === true ||
    exercises.some(
      (other, i) =>
        i > idx &&
        (ex.superset_id === null || other.superset_id !== ex.superset_id) &&
        other.sets.some((s) => s.completed)
    );
  const canBeCurrent = (ex: DraftExercise) => !isDone(ex) && ex.collapsed !== true;

  let currentIdx = exercises.findIndex((ex, i) => !isDone(ex) && !isSkipped(ex, i));
  if (currentIdx < 0) currentIdx = exercises.findIndex(canBeCurrent);
  if (activeKey) {
    const activeIdx = exercises.findIndex((ex) => ex.draft_key === activeKey);
    if (activeIdx >= 0) {
      currentIdx = activeIdx;
      if (!canBeCurrent(exercises[activeIdx])) {
        const after = exercises.findIndex((ex, i) => i > activeIdx && canBeCurrent(ex));
        currentIdx = after;
      }
    }
  }
  return exercises.map((ex, i) =>
    isDone(ex) ? 'done' : i === currentIdx ? 'current' : isSkipped(ex, i) ? 'skipped' : 'upcoming'
  );
}

export function summarizeCompletedSets(sets: DraftSet[], exerciseType: string): string {
  const done = sets.filter((s) => s.completed && s.type !== 'warmup');
  const count = t('{n} set', { n: done.length });
  const nums = (key: 'weight_kg' | 'reps' | 'duration_seconds') =>
    done.map((s) => toNumOrNull(s[key])).filter((n): n is number => n !== null && n > 0);
  const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
  const mode = getSetMetricsMode(exerciseType);
  if (mode === 'weight_reps') {
    const weights = nums('weight_kg');
    return weights.length ? `${count} · ${Math.max(...weights)} kg` : count;
  }
  if (mode === 'reps_only') {
    const reps = nums('reps');
    return reps.length ? `${count} · ${t('{n} tekrar', { n: sum(reps) })}` : count;
  }
  if (mode === 'duration') {
    const secs = nums('duration_seconds');
    return secs.length ? `${count} · ${t('{n} sn', { n: sum(secs) })}` : count;
  }
  return count;
}
