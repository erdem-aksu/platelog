import { describe, expect, it } from 'vitest';
import { computeOptimalPlates, recommendNextWeight } from '../../src/lib/plates';

describe('computeOptimalPlates', () => {
  it('uses only enough plates to make the exact per-side target', () => {
    const result = computeOptimalPlates(4, [{ weight_kg: 2, count: 4, bore: 'wide' }]);

    expect(result.achievedPerSide).toBe(4);
    expect(result.plates).toEqual([2, 2]);
    expect(result.remainderPerSide).toBe(0);
  });

  it('respects the available count on both sides', () => {
    const result = computeOptimalPlates(4, [{ weight_kg: 2, count: 2, bore: 'wide' }]);

    expect(result.achievedPerSide).toBe(2);
    expect(result.remainderPerSide).toBe(2);
  });
});

describe('recommendNextWeight', () => {
  it('returns the next physically reachable load', () => {
    const result = recommendNextWeight({
      currentWeight: 2,
      barId: 'test-bar',
      bars: [{ id: 'test-bar', name: 'Test bar', bar_weight_kg: 2, bore: 'wide' }],
      stations: [],
      inventory: [{ weight_kg: 1, count: 4, bore: 'wide' }],
    });

    expect(result.nextWeightKg).toBe(4);
    expect(result.atLimit).toBe(false);
  });

  it('reports the limit when no compatible plates are available', () => {
    const result = recommendNextWeight({
      currentWeight: 2,
      barId: 'test-bar',
      bars: [{ id: 'test-bar', name: 'Test bar', bar_weight_kg: 2, bore: 'wide' }],
      stations: [],
      inventory: [],
    });

    expect(result.nextWeightKg).toBeNull();
    expect(result.atLimit).toBe(true);
  });
});