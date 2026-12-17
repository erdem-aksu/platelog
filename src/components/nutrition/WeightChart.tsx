'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { formatShortDate } from '@/lib/nutrition';
import { t } from '@/lib/i18n';
import { buildWeightChart, nearestIndex } from '@/lib/weight-chart';
import type { WeightTrendPoint } from '@/lib/types';

interface WeightChartProps {
  points: WeightTrendPoint[];
  targetKg: number | null;
}

const HEIGHT = 180;
const PAD = { padL: 38, padR: 10, padT: 10, padB: 24 };

export function WeightChart({ points, targetKg }: WeightChartProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [width, setWidth] = useState(320);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const beforeDragRef = useRef<string | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const update = () => {
      const w = Math.round(el.clientWidth);
      if (w > 0) setWidth(w);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const geo = useMemo(
    () => buildWeightChart(points, { width, height: HEIGHT, ...PAD }, targetKg, width < 300 ? 3 : 4),
    [points, width, targetKg]
  );

  const foundIdx = selectedDate ? points.findIndex((p) => p.date_key === selectedDate) : -1;
  const selIdx = foundIdx >= 0 ? foundIdx : points.length - 1;
  const selected = points[selIdx] ?? null;

  if (!geo || points.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-line py-8 text-center text-xs text-muted">
        {t('Grafik için en az 1 tartı girişi yapın.')}
      </div>
    );
  }

  const trendPath = geo.xs
    .map((x, i) => `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${geo.trendYs[i].toFixed(1)}`)
    .join(' ');
  const baseY = HEIGHT - PAD.padB;
  const areaPath =
    points.length > 1
      ? `${trendPath} L ${geo.xs[geo.xs.length - 1].toFixed(1)} ${baseY} L ${geo.xs[0].toFixed(1)} ${baseY} Z`
      : '';

  function selectAt(clientX: number) {
    const svg = svgRef.current;
    if (!svg || !geo) return;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0) return;
    const x = ((clientX - rect.left) / rect.width) * width;
    const idx = nearestIndex(geo.xs, x);
    if (idx >= 0) setSelectedDate(points[idx].date_key);
  }

  const selX = geo.xs[selIdx];

  return (
    <div className="space-y-1.5">
      {selected && (
        <div className="flex flex-wrap items-baseline gap-x-2 text-[11px] text-muted" aria-live="polite">
          <span className="font-semibold text-fg">{formatShortDate(selected.date_key)}</span>
          <span>
            {t('Tartı')} <strong className="text-fg">{selected.weight_kg.toFixed(1)} kg</strong>
          </span>
          <span>
            Trend <strong className="text-accent-text">{selected.trend_kg.toFixed(1)} kg</strong>
          </span>
        </div>
      )}

      <div ref={wrapRef} className="w-full">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${width} ${HEIGHT}`}
          width={width}
          height={HEIGHT}
          className="block w-full select-none overflow-visible"
          style={{ touchAction: 'pan-y' }}
          role="img"
          aria-label={t('Kilo & Trend Grafiği')}
          onPointerDown={(e) => {
            beforeDragRef.current = selectedDate;
            setDragging(true);
            selectAt(e.clientX);
          }}
          onPointerMove={(e) => {
            if (e.pointerType === 'mouse' && e.buttons === 0) return;
            if (!dragging) return;
            selectAt(e.clientX);
          }}
          onPointerUp={() => setDragging(false)}
          onPointerLeave={(e) => {
            if (e.pointerType === 'mouse') setDragging(false);
          }}
          onPointerCancel={() => {
            // The browser took over for a vertical scroll: undo the accidental selection.
            setDragging(false);
            setSelectedDate(beforeDragRef.current);
          }}
        >
          <defs>
            <linearGradient id="weightTrendGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity="0.22" />
              <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>

          {geo.gridValues.map((v) => {
            const y = geo.yAt(v);
            return (
              <g key={v}>
                <line
                  x1={PAD.padL}
                  x2={width - PAD.padR}
                  y1={y}
                  y2={y}
                  stroke="currentColor"
                  strokeDasharray="2 3"
                  className="text-line"
                />
                <text
                  x={PAD.padL - 5}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="currentColor"
                  className="text-muted"
                >
                  {v.toFixed(1)}
                </text>
              </g>
            );
          })}

          {geo.target?.kind === 'inside' && (
            <line
              x1={PAD.padL}
              x2={width - PAD.padR}
              y1={geo.target.y}
              y2={geo.target.y}
              stroke="currentColor"
              strokeWidth="1.2"
              strokeDasharray="4 3"
              className="text-emerald-500"
            />
          )}

          {areaPath && <path d={areaPath} fill="url(#weightTrendGrad)" className="text-accent-text" />}
          <path
            d={trendPath}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-accent-text"
          />

          {points.map((p, i) => (
            <circle
              key={p.id}
              cx={geo.xs[i]}
              cy={geo.weightYs[i]}
              r={3}
              fill="currentColor"
              className="text-fg-secondary opacity-60"
            />
          ))}

          {selected && (
            <g pointerEvents="none">
              <line
                x1={selX}
                x2={selX}
                y1={PAD.padT}
                y2={baseY}
                stroke="currentColor"
                strokeWidth="1"
                className="text-muted"
                opacity="0.6"
              />
              <circle
                cx={selX}
                cy={geo.trendYs[selIdx]}
                r={3.5}
                fill="currentColor"
                className="text-accent-text"
              />
              <circle
                cx={selX}
                cy={geo.weightYs[selIdx]}
                r={5.5}
                fill="currentColor"
                stroke="var(--bg-card)"
                strokeWidth="2"
                className="text-accent-text"
              />
            </g>
          )}

          {geo.ticks.map((tick) => (
            <text
              key={tick.dateKey}
              x={tick.x}
              y={HEIGHT - 6}
              textAnchor={tick.anchor}
              fontSize="11"
              fill="currentColor"
              className="text-muted"
            >
              {formatShortDate(tick.dateKey)}
            </text>
          ))}
        </svg>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-accent" /> {t('7 günlük trend')}
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-fg-secondary" /> {t('Günlük Tartı')}
        </span>
        {geo.target?.kind === 'inside' && (
          <span className="inline-flex items-center gap-1">
            <span className="h-0.5 w-3 bg-emerald-500" /> {t('Hedef ({kg} kg)', { kg: geo.target.value })}
          </span>
        )}
        {geo.target && geo.target.kind !== 'inside' && (
          <span className="ml-auto inline-flex items-center gap-1 font-medium text-emerald-500">
            {t('Hedef ({kg} kg)', { kg: geo.target.value })} {geo.target.kind === 'above' ? '↑' : '↓'}
          </span>
        )}
      </div>
    </div>
  );
}
