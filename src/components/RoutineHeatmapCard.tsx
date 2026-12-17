'use client';

import { useMemo } from 'react';
import { muscleLabel } from '@/lib/labels';
import { SvgMuscleHeatmap } from '@/components/SvgMuscleHeatmap';
import { msg, t } from '@/lib/i18n';

export interface HeatmapExerciseInput {
  primary_muscle_group?: string | null;
  secondary_muscle_groups?: string[] | null;
  rest_seconds?: number | null;
  sets: Array<{
    duration_seconds?: number | string | null;
  }>;
}

interface RoutineHeatmapCardProps {
  title?: string;
  exercises: HeatmapExerciseInput[];
  actualMinutes?: number | null;
}

const FULL_BODY_TARGETS = [
  'chest',
  'upper_back',
  'shoulders',
  'quadriceps',
  'hamstrings',
  'glutes',
  'abdominals',
];

const HEATMAP_MUSCLE_LABELS: Record<string, string> = {
  shoulders: msg('Omuz'),
  chest: msg('Göğüs'),
  triceps: msg('Triceps (Arka Kol)'),
  biceps: msg('Biceps (Ön Kol)'),
  upper_back: msg('Üst Sırt'),
  lats: msg('Kanat'),
  lower_back: msg('Bel'),
  quadriceps: msg('Ön Bacak'),
  hamstrings: msg('Arka Bacak'),
  glutes: msg('Kalça'),
  calves: msg('Baldır'),
  abdominals: msg('Karın'),
  forearms: msg('Ön Kol (Bilek)'),
  traps: msg('Trapez'),
  neck: msg('Boyun'),
  abductors: msg('Abdüktör'),
  adductors: msg('Addüktör'),
};

function formatSetCount(n: number): string {
  const rounded = Math.round(n * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function RoutineHeatmapCard({
  title,
  exercises,
  actualMinutes,
}: RoutineHeatmapCardProps) {
  const summary = useMemo(() => {
    const muscleSets = new Map<string, number>();
    let totalSets = 0;
    let estSeconds = 0;

    for (const ex of exercises) {
      const setCount = ex.sets.length;
      if (setCount === 0) continue;
      totalSets += setCount;

      const restSec = ex.rest_seconds ?? 60;
      for (const s of ex.sets) {
        const dur = Number(s.duration_seconds);
        const workSec = !Number.isNaN(dur) && dur > 0 ? dur : 40;
        estSeconds += workSec + restSec;
      }

      const primary = ex.primary_muscle_group || 'other';
      if (primary === 'full_body') {
        for (const m of FULL_BODY_TARGETS) {
          muscleSets.set(m, (muscleSets.get(m) ?? 0) + setCount * 0.5);
        }
      } else if (primary !== 'other' && primary !== 'cardio') {
        muscleSets.set(primary, (muscleSets.get(primary) ?? 0) + setCount);
      }

      for (const sec of ex.secondary_muscle_groups || []) {
        if (!sec || sec === 'other' || sec === 'cardio' || sec === primary) continue;
        muscleSets.set(sec, (muscleSets.get(sec) ?? 0) + setCount * 0.5);
      }
    }

    const breakdown = Array.from(muscleSets.entries())
      .map(([muscle, sets]) => ({
        muscle,
        label: HEATMAP_MUSCLE_LABELS[muscle]
          ? t(HEATMAP_MUSCLE_LABELS[muscle])
          : muscleLabel(muscle),
        sets: Math.round(sets * 10) / 10,
      }))
      .sort((a, b) => b.sets - a.sets);

    const maxSets = breakdown.length > 0 ? Math.max(...breakdown.map((b) => b.sets)) : 1;
    const estMinutes =
      actualMinutes ?? Math.max(exercises.length > 0 ? 1 : 0, Math.round(estSeconds / 60));

    const intensities: Record<string, number> = {};
    for (const item of breakdown) {
      intensities[item.muscle] = Math.min(1, Math.max(0.25, item.sets / maxSets));
    }

    return {
      exerciseCount: exercises.length,
      totalSets,
      estMinutes,
      breakdown,
      maxSets,
      intensities,
    };
  }, [exercises, actualMinutes]);

  return (
    <div className="rounded-2xl border border-line bg-card p-4 space-y-4 shadow-xs">
      <div className="space-y-2.5">
        <h3 className="text-sm font-bold text-fg">{title ?? t('Rutin Özeti')}</h3>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <div className="text-[11px] text-muted">{t('Egzersizler')}</div>
            <div className="text-base font-bold text-fg">{summary.exerciseCount}</div>
          </div>
          <div>
            <div className="text-[11px] text-muted">{t('Toplam Set')}</div>
            <div className="text-base font-bold text-fg">{summary.totalSets}</div>
          </div>
          <div>
            <div className="text-[11px] text-muted">
              {actualMinutes !== undefined && actualMinutes !== null ? t('Süre') : t('Tahmini Süre')}
            </div>
            <div className="text-base font-bold text-fg">{t('{n}d', { n: summary.estMinutes })}</div>
          </div>
        </div>
      </div>

      {/* Front + Back Vector Body Heatmap */}
      <div className="rounded-2xl border border-line/60 bg-subtle/40 p-3">
        <SvgMuscleHeatmap intensities={summary.intensities} palette="sky" />
      </div>

      {/* Muscle Distribution Bars */}
      {summary.breakdown.length > 0 ? (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs font-medium text-muted">
            <span>{t('Kas')}</span>
            <span>{t('Setler')}</span>
          </div>
          <div className="space-y-2">
            {summary.breakdown.map((item) => {
              const pct = Math.max(8, Math.round((item.sets / summary.maxSets) * 100));
              return (
                <div key={item.muscle} className="grid grid-cols-12 items-center gap-2 text-xs">
                  <div className="col-span-4 truncate font-medium text-fg leading-tight">
                    {item.label}
                  </div>
                  <div className="col-span-7">
                    <div
                      className="h-5 rounded-md bg-[#0ea5e9] transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="col-span-1 text-right font-semibold text-muted">
                    {formatSetCount(item.sets)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="text-center text-xs text-muted py-1">
          {t('Isı haritası için hareket ekleyin.')}
        </div>
      )}
    </div>
  );
}
