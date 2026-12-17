import { describe, expect, it } from 'vitest';
import { alignPreviousSets, getPreviousSetDelta, type PreviousSetDeltaInput } from '../../src/lib/labels';

type TestSet = { type: string; weight_kg: number | null; reps: number | null };

const w = (weight: number, reps: number): TestSet => ({ type: 'warmup', weight_kg: weight, reps });
const n = (weight: number, reps: number): TestSet => ({ type: 'normal', weight_kg: weight, reps });

describe('alignPreviousSets', () => {
  it('matches warmups and working sets in order when both workouts are complete', () => {
    const current = [w(0, 0), n(0, 0), n(0, 0), n(0, 0), n(0, 0)];
    const previous = [w(21, 15), n(40, 12), n(40, 10), n(40, 8), n(40, 6)];

    expect(alignPreviousSets(current, previous)).toEqual(previous);
  });

  it('does not shift working sets when the previous warmup was skipped', () => {
    // Saving drops the uncompleted warmup, so only working sets are stored.
    const current = [w(0, 0), n(0, 0), n(0, 0), n(0, 0), n(0, 0)];
    const previous = [n(40, 12), n(40, 10), n(40, 8), n(40, 6)];

    const aligned = alignPreviousSets(current, previous);
    expect(aligned[0]).toBeUndefined();
    expect(aligned.slice(1)).toEqual(previous);
  });

  it('ignores a previous warmup when the current routine has none', () => {
    const current = [n(0, 0), n(0, 0), n(0, 0)];
    const previous = [w(21, 15), n(40, 12), n(40, 10), n(40, 8)];

    expect(alignPreviousSets(current, previous)).toEqual([n(40, 12), n(40, 10), n(40, 8)]);
  });

  it('aligns multiple warmups independently of working sets', () => {
    const current = [w(0, 0), w(0, 0), n(0, 0), n(0, 0)];
    const previous = [w(15, 15), n(30, 12), n(30, 10)];

    const aligned = alignPreviousSets(current, previous);
    expect(aligned[0]).toEqual(w(15, 15));
    expect(aligned[1]).toBeUndefined();
    expect(aligned.slice(2)).toEqual([n(30, 12), n(30, 10)]);
  });

  it('counts dropsets and failure sets as working sets', () => {
    const current = [w(0, 0), n(0, 0), { type: 'dropset', weight_kg: 0, reps: 0 }];
    const previous = [w(21, 15), n(40, 12), n(35, 9)];

    expect(alignPreviousSets(current, previous)).toEqual(previous);
  });

  it('returns undefined entries when there are no previous sets', () => {
    const current = [w(0, 0), n(0, 0)];

    expect(alignPreviousSets(current, [])).toEqual([undefined, undefined]);
  });
});

describe('getPreviousSetDelta', () => {
  const base: PreviousSetDeltaInput = {
    mode: 'weight_reps',
    currentWeightKg: null,
    currentReps: null,
    currentDurationSeconds: null,
    currentDistanceMeters: null,
    previous: { weight_kg: 40, reps: 12, duration_seconds: null, distance_meters: null },
  };

  it('reports up when the entered set beats the previous e1RM', () => {
    expect(getPreviousSetDelta({ ...base, currentWeightKg: 40, currentReps: 13 })).toBe('up');
    // Heavier but fewer reps can still be progress by e1RM (42.5x10 > 40x12).
    expect(getPreviousSetDelta({ ...base, currentWeightKg: 42.5, currentReps: 10 })).toBe('up');
  });

  it('reports down when the entered set falls below the previous e1RM', () => {
    expect(getPreviousSetDelta({ ...base, currentWeightKg: 40, currentReps: 10 })).toBe('down');
    expect(getPreviousSetDelta({ ...base, currentWeightKg: 37, currentReps: 12 })).toBe('down');
  });

  it('returns null when equal or not entered yet', () => {
    expect(getPreviousSetDelta({ ...base, currentWeightKg: 40, currentReps: 12 })).toBeNull();
    expect(getPreviousSetDelta(base)).toBeNull();
    expect(getPreviousSetDelta({ ...base, previous: undefined, currentWeightKg: 40, currentReps: 12 })).toBeNull();
  });

  it('compares reps directly in reps_only mode and duration in duration mode', () => {
    expect(
      getPreviousSetDelta({
        ...base,
        mode: 'reps_only',
        currentReps: 16,
        previous: { weight_kg: null, reps: 15, duration_seconds: null, distance_meters: null },
      })
    ).toBe('up');
    expect(
      getPreviousSetDelta({
        ...base,
        mode: 'duration',
        currentDurationSeconds: 45,
        previous: { weight_kg: null, reps: null, duration_seconds: 60, distance_meters: null },
      })
    ).toBe('down');
  });

  it('falls back to weight, then reps, when e1RM is not comparable', () => {
    expect(
      getPreviousSetDelta({
        ...base,
        currentWeightKg: 42.5,
        currentReps: null,
        previous: { weight_kg: 40, reps: null, duration_seconds: null, distance_meters: null },
      })
    ).toBe('up');
    expect(
      getPreviousSetDelta({
        ...base,
        currentWeightKg: null,
        currentReps: 14,
        previous: { weight_kg: null, reps: 12, duration_seconds: null, distance_meters: null },
      })
    ).toBe('up');
  });
});
