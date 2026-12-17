import { describe, expect, it } from 'vitest';
import { groupWorkoutsByWeek } from '../../src/lib/history-weeks';
import { compareWorkouts, findPreviousRoutineWorkout } from '../../src/lib/workout-compare';
import type { Workout } from '../../src/lib/types';

function workout(id: string, start: Date, weight: number, routineId: string | null = 'r'): Workout {
  return {
    id,
    routine_id: routineId,
    start_time: start.toISOString(),
    end_time: new Date(start.getTime() + 60 * 60000).toISOString(),
    exercises: [
      {
        exercise_template_id: 'ex',
        type: 'weight_reps',
        sets: [{ type: 'normal', weight_kg: weight, reps: 10, duration_seconds: null, distance_meters: null }],
      },
    ],
  } as unknown as Workout;
}

describe('groupWorkoutsByWeek', () => {
  it('groups by local Monday-start week, newest first', () => {
    const weeks = groupWorkoutsByWeek(
      [workout('sun', new Date(2026, 2, 8, 12), 10), workout('mon', new Date(2026, 2, 9, 12), 20)],
      new Date(2026, 2, 11)
    );
    expect(weeks.map((w) => [w.weekStart, w.volumeKg])).toEqual([
      ['2026-03-09', 200],
      ['2026-03-02', 100],
    ]);
  });
});

describe('workout comparison', () => {
  const older = workout('a', new Date(2026, 2, 1), 40);
  const current = workout('b', new Date(2026, 2, 8), 50);
  const other = workout('c', new Date(2026, 2, 5), 90, 'x');

  it('finds the previous session of the same routine and compares it', () => {
    const previous = findPreviousRoutineWorkout(current, [current, other, older]);
    expect(previous?.id).toBe('a');
    expect(compareWorkouts(current, previous!)).toMatchObject({ volumePct: 25, setsUp: 1, setsDown: 0 });
  });
});
