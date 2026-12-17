import { describe, expect, it } from 'vitest';
import {
  applyWorkingWeight,
  computeExerciseStatuses,
  progressionHintsForRoutine,
  workingWeightReached,
  summarizeCompletedSets,
  type DraftExercise,
  type DraftSet,
} from '../../src/lib/workout-helpers';
import type { AuditItem } from '../../src/lib/types';

let keySeq = 0;
const set = (patch: Partial<DraftSet> = {}): DraftSet => ({
  draft_key: `s${++keySeq}`,
  type: 'normal',
  weight_kg: '',
  reps: '',
  rep_range_start: null,
  rep_range_end: null,
  duration_seconds: '',
  distance_meters: '',
  rpe: '',
  completed: false,
  ...patch,
});

const exercise = (patch: Partial<DraftExercise> = {}): DraftExercise => ({
  draft_key: `e${++keySeq}`,
  exercise_template_id: 'bench',
  title: 'Bench Press',
  type: 'weight_reps',
  primary_muscle_group: 'chest',
  equipment: 'barbell',
  thumbnail_url: null,
  notes: '',
  rest_seconds: 60,
  superset_id: null,
  previous_sets: [],
  sets: [set()],
  ...patch,
});

describe('computeExerciseStatuses', () => {
  it('marks finished exercises done and the first unfinished one current', () => {
    const exs = [
      exercise({ sets: [set({ completed: true }), set({ completed: true })] }),
      exercise({ sets: [set({ completed: true }), set()] }),
      exercise({ sets: [set()] }),
    ];
    expect(computeExerciseStatuses(exs)).toEqual(['done', 'current', 'upcoming']);
  });

  it('lets a later exercise be done while an earlier one is still current', () => {
    const exs = [exercise({ sets: [set()] }), exercise({ sets: [set({ completed: true })] })];
    expect(computeExerciseStatuses(exs)).toEqual(['current', 'done']);
  });

  it('never treats an exercise without sets as done', () => {
    expect(computeExerciseStatuses([exercise({ sets: [] })])).toEqual(['current']);
  });

  it('follows the last touched exercise instead of the first unfinished one (skipped set)', () => {
    const skipped = exercise({ sets: [set({ completed: true }), set()] });
    const next = exercise({ sets: [set()] });
    const later = exercise({ sets: [set()] });
    expect(computeExerciseStatuses([skipped, next, later], next.draft_key)).toEqual([
      'upcoming',
      'current',
      'upcoming',
    ]);
  });

  it('moves current past a finished active exercise, and falls back to first unfinished for a stale key', () => {
    const skipped = exercise({ sets: [set()] });
    const active = exercise({ sets: [set()] });
    const later = exercise({ sets: [set()] });
    const finishedActive = { ...active, sets: [set({ completed: true })] };
    expect(computeExerciseStatuses([skipped, finishedActive, later], active.draft_key)).toEqual([
      'skipped',
      'done',
      'current',
    ]);
    expect(computeExerciseStatuses([skipped, later], 'gone')).toEqual(['current', 'upcoming']);
  });
});

describe('computeExerciseStatuses with skipped exercises', () => {
  it('marks unfinished exercises above the last ticked one as skipped, also without an active key', () => {
    const exs = [
      exercise({ sets: [set()] }),
      exercise({ sets: [set({ completed: true }), set()] }),
      exercise({ sets: [set()] }),
    ];
    expect(computeExerciseStatuses(exs, exs[1].draft_key)).toEqual(['skipped', 'current', 'upcoming']);
    expect(computeExerciseStatuses(exs)).toEqual(['skipped', 'current', 'upcoming']);
  });

  it('keeps superset partners out of it', () => {
    const exs = [
      exercise({ superset_id: 1, sets: [set()] }),
      exercise({ superset_id: 1, sets: [set({ completed: true }), set()] }),
    ];
    expect(computeExerciseStatuses(exs, exs[1].draft_key)).toEqual(['upcoming', 'current']);
  });

  it('moves current past a collapsed exercise', () => {
    const exs = [exercise({ collapsed: true, sets: [set()] }), exercise({ sets: [set()] })];
    expect(computeExerciseStatuses(exs)).toEqual(['skipped', 'current']);
    expect(computeExerciseStatuses(exs, exs[0].draft_key)).toEqual(['skipped', 'current']);
  });
});

describe('summarizeCompletedSets', () => {
  it('reports working sets and the top weight, ignoring warm-ups', () => {
    const sets = [
      set({ type: 'warmup', weight_kg: '21', completed: true }),
      set({ weight_kg: '40', reps: '10', completed: true }),
      set({ weight_kg: '37', reps: '10', completed: true }),
    ];
    expect(summarizeCompletedSets(sets, 'weight_reps')).toBe('2 set · 40 kg');
  });

  it('sums reps and seconds for bodyweight and timed exercises', () => {
    expect(summarizeCompletedSets([set({ reps: '15', completed: true }), set({ reps: '12', completed: true })], 'bodyweight_reps')).toBe('2 set · 27 tekrar');
    expect(summarizeCompletedSets([set({ duration_seconds: '30', completed: true })], 'duration')).toBe('1 set · 30 sn');
  });

  it('falls back to the set count when values are empty', () => {
    expect(summarizeCompletedSets([set({ completed: true })], 'weight_reps')).toBe('1 set');
  });
});

describe('progression hints', () => {
  const audit = (patch: Partial<AuditItem>): AuditItem => ({
    routine_id: 'push',
    routine_title: 'Salı',
    workout_date: '2026-12-08',
    prev_workout_date: null,
    exercise_template_id: 'bench',
    exercise_title: 'Bench Press',
    tag: 'KİLO ARTIR',
    workout_max_weight: 40,
    routine_max_weight: 40,
    prev_max_weight: 40,
    workout_summary: '',
    routine_summary: '',
    note: null,
    recommended_weight_kg: 42.5,
    ...patch,
  });

  it('keeps only add-weight suggestions for the routine being trained', () => {
    const hints = progressionHintsForRoutine(
      [
        audit({}),
        audit({ exercise_template_id: 'fly', tag: 'HEDEF' }),
        audit({ exercise_template_id: 'row', routine_id: 'pull' }),
        audit({ exercise_template_id: 'press', recommended_weight_kg: 40 }),
      ],
      'push'
    );
    expect(Object.keys(hints)).toEqual(['bench']);
  });

  it('applies the weight to open working sets only', () => {
    const sets = [
      set({ type: 'warmup', weight_kg: '21' }),
      set({ weight_kg: '40', completed: true }),
      set({ weight_kg: '40' }),
      set({ type: 'dropset', weight_kg: '30' }),
    ];
    expect(applyWorkingWeight(sets, 42.5).map((s) => s.weight_kg)).toEqual(['21', '40', '42.5', '42.5']);
  });

  it('knows when the suggested weight is already in place', () => {
    expect(workingWeightReached([set({ type: 'warmup', weight_kg: '21' }), set({ weight_kg: '42.5' })], 42.5)).toBe(true);
    expect(workingWeightReached([set({ weight_kg: '42.5' }), set({ weight_kg: '40' })], 42.5)).toBe(false);
  });
});
