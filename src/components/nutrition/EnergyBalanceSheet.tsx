'use client';

import Link from 'next/link';
import { Activity, Dumbbell, Flame, Plus, Trash2, Watch, X } from 'lucide-react';
import { t } from '@/lib/i18n';
import { DAILY_MOVEMENT_LABELS } from '@/lib/nutrition';
import { ViewportPortal } from '@/components/ViewportPortal';
import type {
  CalorieBurnLogEntry,
  DailyEnergyBalance,
  DailyNutritionResponse,
} from '@/lib/types';

const FALLBACK_ENERGY_BALANCE: DailyEnergyBalance = {
  bmr: 1700,
  sedentary_bmr: 2040,
  movement_calories: 340,
  base_burn_calories: 2040,
  calorie_estimate_source: 'movement_level',
  weight_kg_used: 75,
  has_weight_measurement: false,
  workout_calories: 0,
  manual_burn_calories: 0,
  exercise_calories: 0,
};

export interface EnergyBalanceView {
  eb: DailyEnergyBalance;
  baseBurn: number;
  totalBurned: number;
  deficit: number;
  intakePctOfBurn: number;
}

export function getEnergyBalanceView(data: DailyNutritionResponse): EnergyBalanceView {
  const eb = data.energy_balance ?? FALLBACK_ENERGY_BALANCE;
  const baseBurn = eb.base_burn_calories;
  const totalBurned = baseBurn + eb.exercise_calories;
  const deficit = Math.round(totalBurned - data.totals.calories);
  const intakePctOfBurn = Math.min(
    100,
    Math.round((data.totals.calories / Math.max(1, totalBurned)) * 100)
  );
  return { eb, baseBurn, totalBurned, deficit, intakePctOfBurn };
}

export function deficitLabel(deficit: number): string {
  return deficit > 0 ? t('Kalori Açığı') : deficit < 0 ? t('Kalori Fazlası') : t('Dengede');
}

export function deficitTextClass(deficit: number): string {
  return deficit > 0 ? 'text-emerald-500' : deficit < 0 ? 'text-amber-500' : 'text-fg';
}

interface EnergyBalanceSheetProps {
  data: DailyNutritionResponse;
  view: EnergyBalanceView;
  onClose: () => void;
  onOpenGoals: () => void;
  onAddActivity: () => void;
  onOpenWorkout: (href: string) => void;
  onDeleteBurn: (entry: CalorieBurnLogEntry) => void;
}

export function EnergyBalanceSheet({
  data,
  view,
  onClose,
  onOpenGoals,
  onAddActivity,
  onOpenWorkout,
  onDeleteBurn,
}: EnergyBalanceSheetProps) {
  const { eb, baseBurn, totalBurned, deficit, intakePctOfBurn } = view;
  const totals = data.totals;
  const burnEntries = data.burn_entries ?? [];
  const hasActivities = data.workouts.length > 0 || burnEntries.length > 0;

  return (
    <ViewportPortal
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center sm:p-4"
      onClick={onClose}
      onBackClose={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="energy-balance-title"
    >
      <div
        className="max-h-[92%] w-full max-w-sm overflow-y-auto rounded-t-2xl border border-line bg-card p-4 shadow-xl sm:rounded-2xl space-y-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Flame className="h-4 w-4 text-orange-500" />
            <h3 id="energy-balance-title" className="text-sm font-semibold text-fg">
              {t('Kalori Dengesi (Alınan / Harcanan)')}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-subtle hover:text-fg"
            aria-label={t('Kapat')}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl border border-line bg-subtle/40 px-2 py-2">
            <div className="text-[11px] font-medium text-muted">{t('Alınan')}</div>
            <div className="mt-0.5 text-sm font-bold text-fg">{totals.calories} kcal</div>
          </div>
          <div className="rounded-xl border border-line bg-subtle/40 px-2 py-2">
            <div className="text-[11px] font-medium text-muted">{t('Harcanan')}</div>
            <div className="mt-0.5 text-sm font-bold text-orange-500">{totalBurned} kcal</div>
          </div>
          <div className="rounded-xl border border-line bg-subtle/40 px-2 py-2">
            <div className="text-[11px] font-medium text-muted">{deficitLabel(deficit)}</div>
            <div className={`mt-0.5 text-sm font-bold ${deficitTextClass(deficit)}`}>
              {Math.abs(deficit)} kcal
            </div>
          </div>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-subtle">
          <div
            className={`h-full rounded-full transition-all ${deficit < 0 ? 'bg-amber-500' : 'bg-emerald-500'}`}
            style={{ width: `${intakePctOfBurn}%` }}
          />
        </div>

        <div className="divide-y divide-line/60 rounded-xl border border-line bg-subtle/30 text-xs">
          <button
            type="button"
            onClick={onOpenGoals}
            className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-subtle/60"
            title={t('Boy, doğum yılı, cinsiyet ve günlük hareket düzeyini düzenle')}
          >
            <span className="text-muted">
              {t('Bazal + günlük hareket:')}
              <span className="block text-[11px]">
                {eb.bmr} + {eb.movement_calories} · {eb.weight_kg_used} kg
                {!eb.has_weight_measurement && ` ${t('(varsayılan)')}`}
              </span>
            </span>
            <strong className="shrink-0 text-fg">{baseBurn} kcal</strong>
          </button>
          <div className="flex items-center justify-between gap-2 px-3 py-2.5">
            <span className="text-muted">
              {t('Egzersiz')}
              {eb.exercise_calories > 0 && (
                <span className="block text-[11px]">
                  {t('(Antrenman {workout} + Manuel {manual})', { workout: eb.workout_calories, manual: eb.manual_burn_calories })}
                </span>
              )}
            </span>
            <strong className="shrink-0 text-orange-500">+{eb.exercise_calories} kcal</strong>
          </div>
        </div>

        <p className="text-[11px] leading-relaxed text-muted">
          {eb.calorie_estimate_source === 'weight_trend'
            ? t('Kilo eğilimine göre kalibre')
            : t(DAILY_MOVEMENT_LABELS[data.goals.daily_movement_level])}
        </p>

        {hasActivities && (
          <div className="divide-y divide-line/60 overflow-hidden rounded-xl border border-line bg-subtle/30">
            {data.workouts.map((w) => {
              const href = `/history/detail?id=${encodeURIComponent(w.id)}`;
              return (
                <Link
                  key={`bal-w-${w.id}`}
                  href={href}
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenWorkout(href);
                  }}
                  className="flex min-h-11 items-center justify-between gap-2 px-3 py-2 transition-colors hover:bg-subtle/60"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <Dumbbell className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-medium text-fg">{w.title}</div>
                      <div className="text-[11px] text-muted">
                        {t('Antrenman · {m} dk', { m: w.duration_minutes })}
                      </div>
                    </div>
                  </div>
                  {w.calories_burned !== null && w.calories_burned !== undefined && w.calories_burned > 0 ? (
                    <span className="shrink-0 text-xs font-semibold text-orange-500">
                      {w.calories_burned} kcal
                    </span>
                  ) : (
                    <span className="shrink-0 text-[11px] font-medium text-accent-text">{t('Kalori gir →')}</span>
                  )}
                </Link>
              );
            })}

            {burnEntries.map((entry) => (
              <div key={`bal-b-${entry.id}`} className="flex items-center justify-between gap-2 py-1.5 pl-3 pr-1.5">
                <div className="flex min-w-0 items-center gap-2">
                  <Activity className="h-3.5 w-3.5 shrink-0 text-orange-500" />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-medium text-fg">{entry.title}</div>
                    {(entry.duration_minutes || entry.notes) && (
                      <div className="truncate text-[11px] text-muted">
                        {[
                          entry.duration_minutes ? t('{m} dk', { m: entry.duration_minutes }) : null,
                          entry.notes,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="text-xs font-semibold text-orange-500">{entry.calories} kcal</span>
                  <button
                    type="button"
                    onClick={() => onDeleteBurn(entry)}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-subtle hover:text-rose-500"
                    aria-label={t('Aktiviteyi sil')}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={onAddActivity}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-orange-500/15 py-2.5 text-xs font-semibold text-orange-600 hover:bg-orange-500/25 dark:text-orange-400"
        >
          <Plus className="h-3.5 w-3.5" />
          {t('Aktivite Ekle')}
        </button>
      </div>
    </ViewportPortal>
  );
}
