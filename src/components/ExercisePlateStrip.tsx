'use client';

import { useMemo, useState } from 'react';
import { Disc } from 'lucide-react';
import { useProfile } from '@/components/ProfileProvider';
import { t } from '@/lib/i18n';
import { formatKg } from '@/lib/labels';
import {
  DEFAULT_BAR_INVENTORY,
  DEFAULT_PLATE_INVENTORY,
  DEFAULT_STATION_PRESETS,
  calculateBarLoad,
  formatBarOptionLabel,
  getPlateStyle,
  inferBarId,
  isDumbbellBar,
} from '@/lib/plates';

interface ExercisePlateStripProps {
  title: string;
  notes?: string | null;
  equipment?: string | null;
  weights: number[];
  onOpenCalculator?: (weight: number, barId: string) => void;
  compact?: boolean;
}

function getMiniPlateHeight(weightKg: number): string {
  if (weightKg >= 10) return 'h-7';
  if (weightKg >= 7.5) return 'h-7';
  if (weightKg >= 5) return 'h-6';
  if (weightKg >= 2.5) return 'h-5.5';
  if (weightKg >= 1.25) return 'h-5';
  return 'h-4.5';
}

export function ExercisePlateStrip({
  title,
  notes,
  equipment,
  weights,
  onOpenCalculator,
  compact = false,
}: ExercisePlateStripProps) {
  const { activeProfile } = useProfile();

  const distinctWeights = useMemo(() => {
    const uniq = new Set<number>();
    for (const raw of weights) {
      if (Number.isFinite(raw) && raw > 0) {
        uniq.add(Math.round(raw * 100) / 100);
      }
    }
    return Array.from(uniq).sort((a, b) => b - a);
  }, [weights]);

  const [selectedWeight, setSelectedWeight] = useState<number | null>(null);
  const [manualBarId, setManualBarId] = useState<string | null>(null);

  const activeWeight =
    selectedWeight !== null && distinctWeights.includes(selectedWeight)
      ? selectedWeight
      : (distinctWeights[0] ?? 0);

  const bars = useMemo(
    () =>
      activeProfile?.bar_inventory && activeProfile.bar_inventory.length > 0
        ? activeProfile.bar_inventory
        : DEFAULT_BAR_INVENTORY,
    [activeProfile?.bar_inventory]
  );

  const inferredBarId = useMemo(
    () =>
      inferBarId(
        {
          title,
          notes,
          equipment,
          weightKg: activeWeight,
        },
        bars
      ),
    [title, notes, equipment, activeWeight, bars]
  );

  const activeBarId =
    manualBarId && bars.some((b) => b.id === manualBarId) ? manualBarId : inferredBarId;

  const inventory = useMemo(
    () => activeProfile?.plate_inventory ?? DEFAULT_PLATE_INVENTORY,
    [activeProfile?.plate_inventory]
  );

  const stations = useMemo(
    () => activeProfile?.station_presets ?? DEFAULT_STATION_PRESETS,
    [activeProfile?.station_presets]
  );

  const calc = useMemo(
    () =>
      calculateBarLoad({
        barId: activeBarId,
        targetWeight: activeWeight,
        inventory,
        bars,
        stations,
        pairMode: false,
      }),
    [activeBarId, activeWeight, inventory, bars, stations]
  );

  if (distinctWeights.length === 0 || activeWeight <= 0) {
    return null;
  }

  const fixedDumbbells = Boolean(activeProfile?.fixed_dumbbells);
  if (
    fixedDumbbells &&
    ((equipment || '').toLowerCase() === 'dumbbell' || isDumbbellBar(calc.bar))
  ) {
    return null;
  }

  const groupedSummary =
    calc.grouped.length > 0
      ? calc.grouped.map(([kg, cnt]) => (cnt > 1 ? `${cnt}×${formatKg(kg)}` : formatKg(kg))).join(' + ')
      : null;

  return (
    <div
      className={`rounded-xl border border-line bg-subtle/60 ${
        compact ? 'px-2.5 py-2 space-y-1.5' : 'px-3 py-2 space-y-2'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <Disc className="h-3.5 w-3.5 shrink-0 text-accent-text" />
          {compact ? (
            <span className="truncate text-[11px] font-semibold text-fg-secondary">
              {formatBarOptionLabel(calc.bar)} · {formatKg(activeWeight)} kg
            </span>
          ) : (
            <select
              value={activeBarId}
              onChange={(e) => setManualBarId(e.target.value)}
              aria-label={t('Bar tipi seç')}
              className="max-w-[185px] truncate rounded-md border border-line/70 bg-card px-1.5 py-0.5 text-[11px] font-semibold text-fg-secondary outline-none focus:border-accent"
            >
              {bars.map((b) => (
                <option key={b.id} value={b.id}>
                  {formatBarOptionLabel(b)}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {distinctWeights.length > 1 && (
            <div className="flex items-center gap-0.5 rounded-lg bg-card p-0.5 border border-line">
              {distinctWeights.slice(0, 3).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setSelectedWeight(w)}
                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold transition-colors ${
                    Math.abs(w - activeWeight) < 0.001
                      ? 'bg-accent text-white'
                      : 'text-muted hover:text-fg'
                  }`}
                >
                  {formatKg(w)}
                </button>
              ))}
            </div>
          )}

          {calc.stationHint && (
            <span
              className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                calc.stationHint.tone === 'ready'
                  ? 'bg-emerald-500/15 text-emerald-500'
                  : calc.stationHint.tone === 'borrow'
                    ? 'bg-amber-500/15 text-amber-500'
                    : 'bg-accent-soft text-accent-text'
              }`}
            >
              {calc.stationHint.badge}
            </span>
          )}
        </div>
      </div>

      <button
        type="button"
        disabled={!onOpenCalculator}
        onClick={() => onOpenCalculator?.(activeWeight, activeBarId)}
        className={`flex w-full items-center justify-between gap-2.5 rounded-lg border border-line/70 bg-card px-2.5 py-1.5 text-left transition-colors ${
          onOpenCalculator ? 'hover:border-accent/50 active:scale-[0.99]' : 'cursor-default!'
        }`}
        title={onOpenCalculator ? t('Plaka hesaplayıcıda aç') : undefined}
      >
        {/* Mini visual plate stack */}
        <div className="flex items-center gap-0.5 overflow-x-auto py-0.5">
          <span className="h-1.5 w-3.5 shrink-0 rounded-l-full bg-slate-500" />
          {calc.plates.length === 0 ? (
            <span className="px-1.5 text-[11px] font-medium text-muted">{t('Boş bar')}</span>
          ) : (
            calc.plates.map((p, idx) => {
              const style = getPlateStyle(p);
              return (
                <span
                  key={idx}
                  className={`inline-flex min-w-6 shrink-0 items-center justify-center rounded px-1 text-[10px] font-extrabold shadow-xs ${style.bg} ${getMiniPlateHeight(p)}`}
                >
                  {formatKg(p)}
                </span>
              );
            })
          )}
          <span className="h-1.5 w-2 shrink-0 rounded-r-full bg-slate-500" />
        </div>

        {/* Text summary */}
        <div className="shrink-0 text-right leading-tight">
          {groupedSummary ? (
            <>
              <div className="text-[11px] font-bold text-fg">
                {t(calc.bar.single_sided ? 'Pime: {plates}' : 'Her yana: {plates}', {
                  plates: groupedSummary,
                })}
              </div>
              <div className="text-[10px] text-muted">
                {calc.pinCapExceeded ? (
                  <span className="text-amber-500 font-semibold">
                    {t('Maks {kg} kg', { kg: formatKg(calc.bar.max_load_kg ?? 15) })}
                  </span>
                ) : calc.exceedsMax ? (
                  <span className="text-amber-500 font-semibold">
                    {t('Maks {kg} kg', { kg: formatKg(calc.maxPossibleWeight) })}
                  </span>
                ) : calc.remainderPerSide > 0 ? (
                  <span className="text-amber-500 font-semibold">
                    ≈ {formatKg(calc.achievedTotalWeight)} kg
                  </span>
                ) : (
                  <span>
                    {formatKg(calc.achievedPerSide)} kg /{' '}
                    {t(calc.bar.single_sided ? 'side_short::pim' : 'side_short::yan')}
                  </span>
                )}
              </div>
            </>
          ) : (
            <div className="text-[10px] text-muted">
              {t('{kg} kg bar', { kg: formatKg(calc.bar.bar_weight_kg) })}
            </div>
          )}
        </div>
      </button>
    </div>
  );
}
