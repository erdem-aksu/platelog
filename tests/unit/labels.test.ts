import { describe, expect, it } from 'vitest';
import { alignPreviousSets } from '../../src/lib/labels';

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
