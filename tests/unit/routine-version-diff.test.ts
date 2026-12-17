import { describe, expect, it } from 'vitest';
import { compareRoutineVersionToCurrent } from '../../src/lib/routine-version-diff';
import type { RoutineVersionSnapshot } from '../../src/lib/queries';
import type { Routine } from '../../src/lib/types';

const previous: RoutineVersionSnapshot = {
  title: 'Rutin eski',
  notes: 'Eski not',
  sort_order: 0,
  exercises: [{
    exercise_template_id: 'squat',
    title: 'Squat',
    notes: null,
    rest_seconds: 60,
    superset_id: null,
    sets: [{
      type: 'normal',
      weight_kg: 50,
      reps: 8,
      rep_range_start: null,
      rep_range_end: null,
      duration_seconds: null,
      distance_meters: null,
      custom_metric: null,
    }],
  }],
};

const current: Routine = {
  id: 'routine-1',
  profile_id: 'profile-1',
  title: 'Rutin güncel',
  notes: 'Yeni not',
  sort_order: 0,
  weekdays: [],
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-02T00:00:00.000Z',
  exercises: [{
    id: 1,
    exercise_template_id: 'squat',
    title: 'Squat',
    notes: 'Form notu',
    rest_seconds: 90,
    superset_id: null,
    sets: [{
      id: 2,
      type: 'normal',
      weight_kg: 55,
      reps: 10,
      rep_range_start: null,
      rep_range_end: null,
      duration_seconds: null,
      distance_meters: null,
      custom_metric: null,
    }],
  }],
};

describe('routine version comparison', () => {
  it('reports routine, exercise, and set changes', () => {
    const changes = compareRoutineVersionToCurrent(previous, current);
    const keys = changes.map((change) => change.key);

    expect(keys).toEqual(expect.arrayContaining([
      'routine-title',
      'routine-notes',
      'exercise-notes:squat:0',
      'exercise-rest:squat:0',
      'set-changed:squat:0:0',
    ]));
    expect(changes.find((change) => change.key === 'set-changed:squat:0:0')?.detail)
      .toContain('50 kg → 55 kg');
  });

  it('reports added exercises and returns no changes for identical snapshots', () => {
    const emptySnapshot: RoutineVersionSnapshot = {
      title: current.title,
      notes: current.notes,
      sort_order: current.sort_order,
      exercises: [],
    };
    expect(compareRoutineVersionToCurrent(emptySnapshot, current)).toEqual([
      expect.objectContaining({
        kind: 'added',
        target: 'Squat',
      }),
    ]);

    expect(compareRoutineVersionToCurrent(previous, {
      ...current,
      title: previous.title,
      notes: previous.notes,
      exercises: [{
        ...current.exercises[0],
        notes: previous.exercises[0].notes,
        rest_seconds: previous.exercises[0].rest_seconds,
        sets: [{
          ...current.exercises[0].sets[0],
          weight_kg: previous.exercises[0].sets[0].weight_kg,
          reps: previous.exercises[0].sets[0].reps,
        }],
      }],
    })).toEqual([]);
  });
});
