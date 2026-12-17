import { describe, expect, it } from 'vitest';
import { buildWeightChart, nearestIndex } from '../../src/lib/weight-chart';

const box = { width: 300, height: 180, padL: 40, padR: 10, padT: 10, padB: 20 };
const point = (date_key: string, kg: number) => ({ date_key, weight_kg: kg, trend_kg: kg });

describe('buildWeightChart', () => {
  it('spaces points by date, not by index', () => {
    const chart = buildWeightChart([point('2026-03-01', 80), point('2026-03-02', 81), point('2026-03-11', 82)], box, null)!;
    expect(chart.xs).toEqual([40, 65, 290]);
    expect(nearestIndex(chart.xs, 60)).toBe(1);
  });

  it('marks a target outside the visible range', () => {
    expect(buildWeightChart([point('2026-03-01', 80)], box, 70)!.target).toEqual({ kind: 'below', value: 70 });
    expect(buildWeightChart([], box, null)).toBeNull();
  });
});
