'use client';

import { useEffect, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { useDialog } from '@/components/DialogProvider';
import { apiFetch } from '@/lib/api-client';
import {
  DAILY_MOVEMENT_LABELS,
  formatShortDate,
  getLocalDateKey,
  shiftDateKey,
} from '@/lib/nutrition';
import { msg, localeTag, t } from '@/lib/i18n';
import type { NutritionWeekReport } from '@/lib/types';

const WEEKDAY_LABELS = [msg('Pzt'), msg('Sal'), msg('Çar'), msg('Per'), msg('Cum'), msg('Cmt'), msg('Paz')];

function getWeekStart(dateKey: string): string {
  const date = new Date(`${dateKey}T12:00:00`);
  const weekday = date.getDay();
  date.setDate(date.getDate() + (weekday === 0 ? -6 : 1 - weekday));
  return getLocalDateKey(date);
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat(localeTag()).format(value);
}

export function NutritionReportTab({
  profileId,
  goalsVersion,
}: {
  profileId: string;
  goalsVersion: number;
}) {
  const { toast } = useDialog();
  const today = getLocalDateKey();
  const dateInputRef = useRef<HTMLInputElement>(null);
  const [selectedDate, setSelectedDate] = useState(today);
  const [report, setReport] = useState<NutritionWeekReport | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setReport(null);
    apiFetch(
      `/api/nutrition/report?profileId=${encodeURIComponent(profileId)}&date=${encodeURIComponent(selectedDate)}`,
      { cache: 'no-store' }
    )
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || t('Haftalık rapor yüklenemedi.'));
        if (active) setReport(data as NutritionWeekReport);
      })
      .catch((err: unknown) => {
        if (active) {
          toast(err instanceof Error ? err.message : t('Haftalık rapor yüklenemedi.'), 'error');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [goalsVersion, profileId, selectedDate, toast]);

  const weekStart = report?.week_start ?? getWeekStart(selectedDate);
  const weekEnd = report?.week_end ?? shiftDateKey(weekStart, 6);
  const currentWeekStart = getWeekStart(today);
  const canGoForward = weekStart < currentWeekStart;

  return (
    <div className="space-y-3">
      <section className="rounded-2xl border border-line bg-card p-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setSelectedDate(shiftDateKey(weekStart, -7))}
            className="rounded-xl border border-line bg-subtle p-2 text-fg-secondary hover:text-fg"
            aria-label={t('Önceki hafta')}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0 text-center">
            <h2 className="text-sm font-bold text-fg">{t('Haftalık beslenme raporu')}</h2>
            <p className="text-xs text-muted">
              {formatShortDate(weekStart)} – {formatShortDate(weekEnd)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSelectedDate(shiftDateKey(weekStart, 7))}
            disabled={!canGoForward}
            className="rounded-xl border border-line bg-subtle p-2 text-fg-secondary hover:text-fg disabled:opacity-40"
            aria-label={t('Sonraki hafta')}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-3 flex items-center justify-center gap-2">
          <div
            onClick={(event) => {
              if (event.target === dateInputRef.current) return;
              const dateInput = dateInputRef.current;
              if (dateInput && typeof dateInput.showPicker === 'function') dateInput.showPicker();
              else dateInput?.focus();
            }}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-subtle px-3 py-2 text-xs font-medium text-fg"
          >
            <Calendar className="h-4 w-4 text-accent-text" />
            <span>{t('Hafta seç')}</span>
            <input
              ref={dateInputRef}
              type="date"
              value={selectedDate}
              max={today}
              onChange={(event) => {
                if (event.target.value) setSelectedDate(event.target.value);
              }}
              className="min-w-0 bg-transparent text-xs text-fg outline-none"
              aria-label={t('Haftası gösterilecek tarihi seç')}
            />
          </div>
          {weekStart !== currentWeekStart && (
            <button
              type="button"
              onClick={() => setSelectedDate(today)}
              className="rounded-xl px-2.5 py-2 text-xs font-semibold text-accent-text hover:bg-accent-soft"
            >
              {t('Bu hafta')}
            </button>
          )}
        </div>
      </section>

      {loading ? (
        <NutritionReportSkeleton />
      ) : report ? (
        <>
          <section className="grid grid-cols-2 gap-2">
            <div className="rounded-2xl border border-line bg-card p-3">
              <div className="text-[11px] text-muted">{t('Günlük ortalama kalori')}</div>
              <div className="mt-1 text-xl font-bold text-fg">
                {report.avg_calories === null ? '—' : `${formatNumber(report.avg_calories)} kcal`}
              </div>
              <div className="mt-0.5 text-[10px] text-muted">
                {t('{n}/7 kayıtlı gün · Hedef {kcal} kcal', { n: report.days_logged, kcal: formatNumber(report.goals.calorie_target) })}
              </div>
            </div>
            <div className="rounded-2xl border border-line bg-card p-3">
              <div className="text-[11px] text-muted">{t('Kayıtlı günlerde makro ortalaması')}</div>
              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold">
                <span className="text-blue-500">
                  P {report.avg_protein_g === null ? '—' : `${formatNumber(report.avg_protein_g)}g`}
                </span>
                <span className="text-amber-500">
                  {t('macro::K')} {report.avg_carbs_g === null ? '—' : `${formatNumber(report.avg_carbs_g)}g`}
                </span>
                <span className="text-rose-500">
                  {t('macro::Y')} {report.avg_fat_g === null ? '—' : `${formatNumber(report.avg_fat_g)}g`}
                </span>
              </div>
              <div className="mt-1 text-[10px] text-muted">{t('Protein · Karbonhidrat · Yağ')}</div>
            </div>
          </section>

          <section className="grid grid-cols-2 gap-2">
            {(() => {
              const deficit = report.total_deficit_calories;
              const weightChange = report.estimated_weight_change_kg;
              const deficitLabel =
                deficit === null
                  ? '—'
                  : deficit > 0
                    ? `+${formatNumber(deficit)} kcal`
                    : `${formatNumber(Math.abs(deficit))} kcal`;
              const weightLabel =
                deficit === null || weightChange === null
                  ? '—'
                  : deficit > 0
                    ? `≈ +${weightChange.toLocaleString(localeTag(), { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kg`
                    : weightChange < 0
                      ? `≈ -${Math.abs(weightChange).toLocaleString(localeTag(), { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kg`
                      : '≈ 0 kg';
              return (
                <>
                  <div className="rounded-2xl border border-line bg-card p-3">
                    <div className="text-[11px] text-muted">{t('Haftalık toplam harcama')}</div>
                    <div className="mt-1 text-xl font-bold text-emerald-500">
                      {report.total_burned_calories === null
                        ? '—'
                        : `${formatNumber(report.total_burned_calories)} kcal`}
                    </div>
                    <div className="mt-0.5 text-[10px] text-muted">
                      {t('BMR + günlük hareket + kayıtlı egzersiz')} ·{' '}
                      {report.calorie_estimate_source === 'weight_trend'
                        ? t('son 28 günün kilo/beslenme eğilimine göre kalibre')
                        : t('hareket düzeyi tahmini ({level})', { level: t(DAILY_MOVEMENT_LABELS[report.goals.daily_movement_level]) })}
                      {` · ${t('Alınan:')} `}
                      {report.total_intake_calories === null
                        ? '—'
                        : `${formatNumber(report.total_intake_calories)} kcal`}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-line bg-card p-3">
                    <div className="text-[11px] text-muted">
                      {deficit !== null && deficit > 0 ? t('Haftalık kalori fazlası') : t('Haftalık kalori açığı')}
                    </div>
                    <div
                      className={`mt-1 text-xl font-bold ${
                        deficit === null || deficit <= 0 ? 'text-emerald-500' : 'text-rose-500'
                      }`}
                    >
                      {deficitLabel}
                    </div>
                    <div className="mt-0.5 text-[10px] text-muted">
                      {weightLabel} · {t('7.700 kcal ≈ 1 kg')}
                    </div>
                  </div>
                </>
              );
            })()}
          </section>

          <section className="rounded-2xl border border-line bg-card p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-fg">{t('Günlük kalori ve makro dağılımı')}</h3>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-medium text-accent-text">
                <span className="h-0 w-4 border-t-2 border-dashed border-accent" />
                {t('Hedef {kcal} kcal', { kcal: formatNumber(report.goals.calorie_target) })}
              </span>
            </div>
            <p className="mt-1 text-[10px] text-muted">
              {t('Çubuk yüksekliği kaloriyi, renkli bölümler makro kcal payını gösterir.')}
            </p>

            {(() => {
              const highestValue = Math.max(
                report.goals.calorie_target,
                ...report.days.map((day) => day.calories),
                500
              );
              const chartMaximum = Math.ceil((highestValue * 1.12) / 500) * 500;
              const targetPosition = Math.min(
                100,
                (report.goals.calorie_target / chartMaximum) * 100
              );

              return (
                <div className="mt-4">
                  <div className="relative ml-8 h-48">
                    <span className="absolute -left-8 top-0 text-[9px] text-muted">
                      {formatNumber(chartMaximum)}
                    </span>
                    <span className="absolute -left-5 bottom-0 text-[9px] text-muted">0</span>
                    <div className="absolute inset-0 flex flex-col justify-between">
                      <div className="border-t border-line" />
                      <div className="border-t border-line/60" />
                      <div className="border-t border-line" />
                    </div>
                    <div
                      className="absolute inset-x-0 z-20 border-t-2 border-dashed border-accent"
                      style={{ bottom: `${targetPosition}%` }}
                    />
                    <div className="absolute inset-0 z-10 grid grid-cols-7 gap-1">
                      {report.days.map((day, index) => {
                        const macroKcal = day.protein_g * 4 + day.carbs_g * 4 + day.fat_g * 9;
                        const proteinShare = macroKcal > 0 ? (day.protein_g * 4 * 100) / macroKcal : 0;
                        const carbsShare = macroKcal > 0 ? (day.carbs_g * 4 * 100) / macroKcal : 0;
                        const fatShare = macroKcal > 0 ? (day.fat_g * 9 * 100) / macroKcal : 0;
                        const barHeight = (day.calories / chartMaximum) * 100;
                        const macroText = t('P {p}g · K {c}g · Y {f}g', {
                          p: formatNumber(day.protein_g),
                          c: formatNumber(day.carbs_g),
                          f: formatNumber(day.fat_g),
                        });
                        const tooltip = `${t(WEEKDAY_LABELS[index])} ${day.date_key}: ${formatNumber(day.calories)} kcal · ${macroText}${day.burned_calories > 0 ? ` · ${t('Harcama {kcal} kcal', { kcal: formatNumber(day.burned_calories) })}` : ''}`;

                        return (
                          <div key={day.date_key} className="relative h-full min-w-0" title={tooltip}>
                            <span
                              className="absolute left-1/2 z-30 -translate-x-1/2 whitespace-nowrap text-[9px] font-semibold text-fg"
                              style={{ bottom: `calc(${barHeight}% + 2px)` }}
                            >
                              {day.has_logs ? formatNumber(day.calories) : '—'}
                            </span>
                            {day.calories > 0 && (
                              <div
                                className={`absolute bottom-0 left-1/2 flex w-[58%] -translate-x-1/2 flex-col-reverse overflow-hidden rounded-t-sm ${
                                  macroKcal > 0 ? '' : 'bg-slate-400'
                                }`}
                                style={{ height: `${barHeight}%` }}
                              >
                                {macroKcal > 0 && (
                                  <>
                                    <div className="shrink-0 bg-blue-500" style={{ height: `${proteinShare}%` }} />
                                    <div className="shrink-0 bg-amber-500" style={{ height: `${carbsShare}%` }} />
                                    <div className="shrink-0 bg-rose-500" style={{ height: `${fatShare}%` }} />
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div className="ml-8 mt-1 grid grid-cols-7 gap-1 text-center text-[10px] text-muted">
                    {report.days.map((day, index) => (
                      <div key={day.date_key}>
                        <div className="font-semibold">{t(WEEKDAY_LABELS[index])}</div>
                        <div>{day.date_key.slice(-2)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-muted">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-blue-500" /> {t('Protein')}
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" /> {t('Karbonhidrat')}
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" /> {t('Yağ')}
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-0 w-4 border-t-2 border-dashed border-accent" /> {t('Kalori hedefi')}
              </span>
            </div>

            <div className="mt-3 overflow-hidden rounded-xl border border-line">
              <div className="grid grid-cols-[minmax(0,1.2fr)_repeat(6,minmax(0,1fr))] gap-1 bg-subtle px-2 py-2 text-[10px] font-semibold text-muted">
                <span>{t('Gün')}</span>
                <span className="text-right">kcal</span>
                <span className="text-right text-blue-500">P (g)</span>
                <span className="text-right text-amber-500">{t('K (g)')}</span>
                <span className="text-right text-rose-500">{t('Y (g)')}</span>
                <span className="text-right text-emerald-500">{t('Harcama')}</span>
                <span className="text-right">{t('Net')}</span>
              </div>
              {report.days.map((day, index) => (
                <div
                  key={day.date_key}
                  className="grid grid-cols-[minmax(0,1.2fr)_repeat(6,minmax(0,1fr))] gap-1 border-t border-line px-2 py-2 text-[10px] text-fg"
                >
                  <span>{`${t(WEEKDAY_LABELS[index])} ${day.date_key.slice(-2)}`}</span>
                  <span className="text-right">{day.has_logs ? formatNumber(day.calories) : '—'}</span>
                  <span className="text-right">{day.has_logs ? formatNumber(day.protein_g) : '—'}</span>
                  <span className="text-right">{day.has_logs ? formatNumber(day.carbs_g) : '—'}</span>
                  <span className="text-right">{day.has_logs ? formatNumber(day.fat_g) : '—'}</span>
                  <span className="text-right text-emerald-500">
                    {day.burned_calories > 0 ? formatNumber(day.burned_calories) : '—'}
                  </span>
                  <span
                    className={`text-right font-semibold ${
                      day.net_calories === null || day.net_calories <= 0
                        ? 'text-fg'
                        : 'text-rose-500'
                    }`}
                    title={t('BMR: {bmr} kcal · Günlük hareket: {movement} kcal · Antrenman: {workout} kcal · Aktivite: {activity} kcal', {
                      bmr: formatNumber(day.bmr_calories),
                      movement: formatNumber(day.movement_calories),
                      workout: formatNumber(day.workout_calories),
                      activity: formatNumber(day.manual_burn_calories),
                    })}
                  >
                    {day.net_calories === null ? '—' : formatNumber(day.net_calories)}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
}

export function NutritionReportSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label={t('Beslenme raporu yükleniyor')}>
      <div className="h-20 animate-pulse rounded-2xl border border-line bg-card" />
      <div className="grid grid-cols-2 gap-2">
        <div className="h-20 animate-pulse rounded-2xl border border-line bg-card" />
        <div className="h-20 animate-pulse rounded-2xl border border-line bg-card" />
      </div>
      <div className="h-96 animate-pulse rounded-2xl border border-line bg-card" />
    </div>
  );
}