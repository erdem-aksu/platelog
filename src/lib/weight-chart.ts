export interface WeightChartInputPoint {
  date_key: string;
  weight_kg: number;
  trend_kg: number;
}

export interface WeightChartBox {
  width: number;
  height: number;
  padL: number;
  padR: number;
  padT: number;
  padB: number;
}

export type TargetMarker =
  | { kind: 'inside'; y: number; value: number }
  | { kind: 'above' | 'below'; value: number };

export interface WeightChartTick {
  x: number;
  dateKey: string;
  anchor: 'start' | 'middle' | 'end';
}

export interface WeightChartGeometry {
  minV: number;
  maxV: number;
  xs: number[];
  weightYs: number[];
  trendYs: number[];
  yAt: (value: number) => number;
  target: TargetMarker | null;
  ticks: WeightChartTick[];
  gridValues: number[];
}

const DAY_MS = 86_400_000;

export function dateKeyToMs(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  return Date.UTC(y, (m || 1) - 1, d || 1);
}

export function msToDateKey(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function computeYRange(values: number[]): { min: number; max: number } {
  const finite = values.filter((v) => Number.isFinite(v));
  if (finite.length === 0) return { min: 0, max: 1 };
  let min = Math.min(...finite);
  let max = Math.max(...finite);
  if (max - min < 1.5) {
    min -= 1;
    max += 1;
  } else {
    min -= 0.4;
    max += 0.4;
  }
  return { min, max };
}

export function dateTickTimes(startMs: number, endMs: number, maxTicks = 4): number[] {
  if (endMs <= startMs) return [startMs];
  const spanDays = Math.round((endMs - startMs) / DAY_MS);
  const count = Math.max(2, Math.min(maxTicks, spanDays + 1));
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    const raw = startMs + ((endMs - startMs) * i) / (count - 1);
    const snapped = Math.round(raw / DAY_MS) * DAY_MS;
    if (out[out.length - 1] !== snapped) out.push(snapped);
  }
  return out;
}

export function nearestIndex(xs: number[], x: number): number {
  if (xs.length === 0) return -1;
  let best = 0;
  let bestDist = Math.abs(xs[0] - x);
  for (let i = 1; i < xs.length; i++) {
    const dist = Math.abs(xs[i] - x);
    // `<=` so that among points sharing an x position the later (newer) one wins.
    if (dist <= bestDist) {
      best = i;
      bestDist = dist;
    }
  }
  return best;
}

export function buildWeightChart(
  points: WeightChartInputPoint[],
  box: WeightChartBox,
  targetKg: number | null,
  maxTicks = 4
): WeightChartGeometry | null {
  if (points.length === 0) return null;
  const innerW = Math.max(1, box.width - box.padL - box.padR);
  const innerH = Math.max(1, box.height - box.padT - box.padB);

  const { min: minV, max: maxV } = computeYRange(
    points.flatMap((p) => [p.weight_kg, p.trend_kg])
  );
  const yAt = (value: number) =>
    box.padT + ((maxV - value) / Math.max(0.1, maxV - minV)) * innerH;

  const times = points.map((p) => dateKeyToMs(p.date_key));
  const startMs = Math.min(...times);
  const endMs = Math.max(...times);
  const span = endMs - startMs;
  const xAtMs = (ms: number) =>
    span <= 0 ? box.padL + innerW / 2 : box.padL + ((ms - startMs) / span) * innerW;

  let target: TargetMarker | null = null;
  if (targetKg !== null && Number.isFinite(targetKg)) {
    if (targetKg > maxV) target = { kind: 'above', value: targetKg };
    else if (targetKg < minV) target = { kind: 'below', value: targetKg };
    else target = { kind: 'inside', y: yAt(targetKg), value: targetKg };
  }

  const tickTimes = span <= 0 ? [startMs] : dateTickTimes(startMs, endMs, maxTicks);
  const ticks: WeightChartTick[] = tickTimes.map((ms, i) => ({
    x: xAtMs(ms),
    dateKey: msToDateKey(ms),
    anchor:
      tickTimes.length === 1
        ? 'middle'
        : i === 0
          ? 'start'
          : i === tickTimes.length - 1
            ? 'end'
            : 'middle',
  }));

  return {
    minV,
    maxV,
    xs: times.map(xAtMs),
    weightYs: points.map((p) => yAt(p.weight_kg)),
    trendYs: points.map((p) => yAt(p.trend_kg)),
    yAt,
    target,
    ticks,
    gridValues: [minV, (minV + maxV) / 2, maxV],
  };
}
