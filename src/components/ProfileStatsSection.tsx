'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { BarChart3, CalendarDays, ChevronLeft, ChevronRight, Flame } from 'lucide-react';
import { RoutineHeatmapCard } from '@/components/RoutineHeatmapCard';
import { ProfileStatsSkeleton } from '@/components/Skeleton';
import { formatKg } from '@/lib/labels';
import type { CalendarWorkoutItem, ProfileStatsResponse } from '@/lib/types';
import { apiFetch } from '@/lib/api-client';
import { msg, getLocale, localeTag, t } from '@/lib/i18n';

type MetricTab = 'duration' | 'reps' | 'volume';

const WEEKDAY_HEADERS = ['P', 'S', 'Ç', 'P', 'C', 'C', 'P'];
const WEEKDAY_HEADERS_EN = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function formatHoursMinutes(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  if (m === 0) return t('{m}d', { m: 0 });
  const h = Math.floor(m / 60);
  const rem = m % 60;
  if (h === 0) return t('{m}d', { m: rem });
  return rem > 0 ? t('{h} sa {m}d', { h, m: rem }) : t('{h} sa', { h });
}

function formatMonthTitle(year: number, month: number): string {
  try {
    const raw = new Intl.DateTimeFormat(localeTag(), {
      month: 'long',
      year: 'numeric',
    }).format(new Date(year, month, 1));
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  } catch {
    return `${year}-${month + 1}`;
  }
}

function formatDayShort(iso: string): string {
  try {
    return new Intl.DateTimeFormat(localeTag(), {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

type RangeOption = '30d' | '12w' | '26w' | '52w';

export function ProfileStatsSection({ profileId }: { profileId: string }) {
  const [range, setRange] = useState<RangeOption>('12w');
  const [metric, setMetric] = useState<MetricTab>('duration');
  const [stats, setStats] = useState<ProfileStatsResponse | null>(null);
  const [loadedProfileId, setLoadedProfileId] = useState<string>('');
  const [selectedWeekIdx, setSelectedWeekIdx] = useState<number | null>(null);
  const [heatmapWindow, setHeatmapWindow] = useState<'7d' | '30d'>('7d');

  const now = new Date();
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);

  const weeks = range === '30d' ? 12 : Number(range.replace('w', ''));

  useEffect(() => {
    if (profileId !== loadedProfileId) {
      setStats(null);
    }
  }, [profileId, loadedProfileId]);

  const loadStats = useCallback(async (pid: string, w: number) => {
    const res = await apiFetch(
      `/api/stats?profileId=${encodeURIComponent(pid)}&weeks=${w}`,
      { cache: 'no-store' }
    );
    if (res.ok) {
      const data: ProfileStatsResponse = await res.json();
      setStats(data);
      setLoadedProfileId(pid);
      setSelectedWeekIdx(null);
    }
  }, []);

  useEffect(() => {
    if (profileId) {
      loadStats(profileId, weeks);
      setSelectedDateKey(null);
    }
  }, [profileId, weeks, loadStats]);

  // Bar Chart Calculations (daily for 30d, weekly for 12w/26w/52w)
  const chart = useMemo(() => {
    const isDaily = range === '30d';
    const list = isDaily ? (stats?.daily_30d || []) : (stats?.weekly || []);
    const values = list.map((b) =>
      metric === 'duration'
        ? b.duration_minutes
        : metric === 'reps'
          ? b.total_reps
          : b.total_volume_kg
    );
    const rawMax = values.length > 0 ? Math.max(...values) : 0;

    let niceMax = 60;
    let durationUnit: 'm' | 'h' = 'h';
    if (metric === 'duration') {
      if (isDaily && rawMax <= 180) {
        durationUnit = 'm';
        const stepMin = rawMax <= 60 ? 15 : rawMax <= 120 ? 30 : 45;
        niceMax = Math.max(60, Math.ceil(rawMax / stepMin) * stepMin);
      } else {
        const maxHours = Math.max(1, Math.ceil(rawMax / 60));
        const stepHours = maxHours <= 4 ? 1 : maxHours <= 10 ? 2 : Math.ceil(maxHours / 4);
        niceMax = Math.ceil(maxHours / stepHours) * stepHours * 60;
      }
    } else if (metric === 'reps') {
      niceMax =
        rawMax <= 100
          ? 100
          : rawMax <= 400
            ? Math.ceil(rawMax / 100) * 100
            : Math.ceil(rawMax / 200) * 200;
    } else {
      niceMax =
        rawMax <= 1000
          ? 1000
          : rawMax <= 4000
            ? Math.ceil(rawMax / 1000) * 1000
            : Math.ceil(rawMax / 2000) * 2000;
    }

    const ticks = [1, 0.75, 0.5, 0.25].map((ratio) => {
      const v = Math.round(niceMax * ratio);
      if (metric === 'duration') {
        return durationUnit === 'm' ? t('{m}d', { m: v }) : t('{h} sa.', { h: Math.round(v / 60) });
      }
      if (metric === 'reps') return `${v}`;
      return v >= 1000 ? `${(v / 1000).toFixed(1).replace(/\.0$/, '')}t` : `${v}kg`;
    });

    // Pick ~5-6 evenly spaced X-axis labels
    const xLabelStep = list.length <= 6 ? 1 : Math.max(1, Math.floor(list.length / 5));
    const activeIdx =
      selectedWeekIdx !== null ? selectedWeekIdx : isDaily ? -1 : list.length - 1;
    const activeBucket = activeIdx >= 0 ? list[activeIdx] || null : null;

    let headlineValue = t('{m}d', { m: 0 });
    let headlineSub = isDaily ? t('Son 1 ay toplamı') : t('Bu hafta');

    if (isDaily && selectedWeekIdx === null) {
      const totalDuration = list.reduce((acc, b) => acc + b.duration_minutes, 0);
      const totalReps = list.reduce((acc, b) => acc + b.total_reps, 0);
      const totalVolume = list.reduce((acc, b) => acc + b.total_volume_kg, 0);
      if (metric === 'duration') headlineValue = formatHoursMinutes(totalDuration);
      else if (metric === 'reps') headlineValue = t('{n} tekrar', { n: totalReps });
      else headlineValue = `${formatKg(Math.round(totalVolume))} kg`;
    } else if (activeBucket) {
      if (metric === 'duration') headlineValue = formatHoursMinutes(activeBucket.duration_minutes);
      else if (metric === 'reps') headlineValue = t('{n} tekrar', { n: activeBucket.total_reps });
      else headlineValue = `${formatKg(activeBucket.total_volume_kg)} kg`;

      if (isDaily) {
        headlineSub = activeBucket.label;
      } else if (selectedWeekIdx !== null && selectedWeekIdx !== list.length - 1) {
        headlineSub = t('{label} haftası', { label: activeBucket.label });
      }
    }

    return {
      isDaily,
      list,
      values,
      niceMax,
      ticks,
      xLabelStep,
      activeIdx,
      headlineValue,
      headlineSub,
    };
  }, [stats, metric, selectedWeekIdx, range]);

  // Calendar Grid Calculations
  const calendar = useMemo(() => {
    const byDate = new Map<string, CalendarWorkoutItem[]>();
    for (const item of stats?.calendar_workouts || []) {
      const arr = byDate.get(item.date_key) ?? [];
      arr.push(item);
      byDate.set(item.date_key, arr);
    }

    const firstDay = new Date(calYear, calMonth, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const prevMonthDays = new Date(calYear, calMonth, 0).getDate();

    const cells: Array<{
      day: number;
      inMonth: boolean;
      dateKey: string;
      workouts: CalendarWorkoutItem[];
    }> = [];

    for (let i = startOffset - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      const dt = new Date(calYear, calMonth - 1, d);
      const dk = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
      cells.push({ day: d, inMonth: false, dateKey: dk, workouts: byDate.get(dk) ?? [] });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const dk = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, inMonth: true, dateKey: dk, workouts: byDate.get(dk) ?? [] });
    }

    const trailing = (7 - (cells.length % 7)) % 7;
    for (let d = 1; d <= trailing; d++) {
      const dt = new Date(calYear, calMonth + 1, d);
      const dk = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
      cells.push({ day: d, inMonth: false, dateKey: dk, workouts: byDate.get(dk) ?? [] });
    }

    const selectedWorkouts = selectedDateKey ? byDate.get(selectedDateKey) ?? [] : [];
    return { cells, selectedWorkouts };
  }, [stats, calYear, calMonth, selectedDateKey]);

  function changeMonth(delta: number) {
    const dt = new Date(calYear, calMonth + delta, 1);
    setCalYear(dt.getFullYear());
    setCalMonth(dt.getMonth());
    setSelectedDateKey(null);
  }

  if (!stats || loadedProfileId !== profileId) {
    return <ProfileStatsSkeleton />;
  }

  return (
    <div className="space-y-5">
      {/* Top Summary Strip */}
      <section className="grid grid-cols-3 items-center gap-2 rounded-2xl border border-line bg-card p-3.5 text-center">
        <div className="flex flex-col items-center justify-center">
          <div className="flex h-4 items-center justify-center text-[11px] leading-none text-muted">
            {t('Antrenmanlar')}
          </div>
          <div className="mt-1 text-lg font-extrabold leading-tight text-fg">
            {stats.total_workouts}
          </div>
        </div>
        <div className="flex flex-col items-center justify-center">
          <div className="flex h-4 items-center justify-center text-[11px] leading-none text-muted">
            {t('Toplam Set')}
          </div>
          <div className="mt-1 text-lg font-extrabold leading-tight text-fg">
            {stats.total_sets}
          </div>
        </div>
        <div className="flex flex-col items-center justify-center">
          <div className="flex h-4 items-center justify-center gap-1 text-[11px] leading-none text-muted">
            <Flame className="h-3.5 w-3.5 shrink-0 text-amber-500" />
            <span>{t('Seri')}</span>
          </div>
          <div className="mt-1 text-lg font-extrabold leading-tight text-fg">
            {t('{n} hf', { n: stats.week_streak })}
          </div>
        </div>
      </section>

      {/* Weekly Statistics Chart Card */}
      <section className="rounded-2xl border border-line bg-card p-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-accent-text" />
            <h2 className="text-sm font-bold text-fg">{t('İstatistikler')}</h2>
          </div>

          <select
            value={range}
            onChange={(e) => {
              setRange(e.target.value as RangeOption);
              setSelectedWeekIdx(null);
            }}
            className="rounded-xl border border-line bg-subtle px-2.5 py-1.5 text-xs font-medium text-fg outline-none"
          >
            <option value="30d">{t('Son 1 ay')}</option>
            <option value="12w">{t('Son 12 hafta')}</option>
            <option value="26w">{t('Son 6 ay')}</option>
            <option value="52w">{t('Son 1 yıl')}</option>
          </select>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-5 border-b border-line text-xs font-semibold">
          {(
            [
              { id: 'duration', label: msg('Süre') },
              { id: 'reps', label: msg('Tekrarlar') },
              { id: 'volume', label: msg('Hacim') },
            ] as const
          ).map((tab) => {
            const active = metric === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMetric(tab.id)}
                className={`border-b-2 pb-2 transition-colors ${
                  active
                    ? 'border-[#0ea5e9] text-fg'
                    : 'border-transparent text-muted hover:text-fg'
                }`}
              >
                {t(tab.label)}
              </button>
            );
          })}
        </div>

        {/* Headline Metric */}
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-extrabold text-fg">{chart.headlineValue}</span>
          <span className="text-xs text-muted">{chart.headlineSub}</span>
        </div>

        {/* Vertical Bar Chart */}
        <div className="flex gap-2">
          {/* Y-Axis */}
          <div className="flex h-36 flex-col justify-between pb-1 text-[10px] text-muted text-right shrink-0 w-9">
            {chart.ticks.map((lbl, i) => (
              <span key={i}>{lbl}</span>
            ))}
          </div>

          {/* Bars + Grid */}
          <div className="relative flex-1">
            <div className="pointer-events-none absolute inset-0 flex flex-col justify-between pb-1">
              {chart.ticks.map((_, i) => (
                <div key={i} className="border-t border-dashed border-line/70" />
              ))}
              <div className="border-t border-line" />
            </div>

            <div
              className={`relative flex h-36 items-end pt-2 ${
                chart.isDaily ? 'gap-[2px]' : 'gap-1'
              }`}
            >
              {chart.list.map((b, idx) => {
                const val = chart.values[idx];
                const pct = val > 0 ? Math.max(6, Math.round((val / chart.niceMax) * 100)) : 0;
                const isSelected = idx === chart.activeIdx;
                return (
                  <button
                    key={b.week_start}
                    type="button"
                    onClick={() => setSelectedWeekIdx((prev) => (prev === idx ? null : idx))}
                    title={`${b.label}: ${val}`}
                    className="group flex h-full flex-1 flex-col items-center justify-end"
                  >
                    <div
                      className={`w-full max-w-[20px] rounded-t-md transition-all ${
                        val === 0
                          ? 'bg-transparent'
                          : isSelected
                            ? 'bg-[#0284c7] ring-2 ring-[#38bdf8]/50'
                            : 'bg-[#0ea5e9] opacity-85 group-hover:opacity-100'
                      }`}
                      style={{ height: `${pct}%` }}
                    />
                  </button>
                );
              })}
            </div>

            {/* X-Axis Labels */}
            {chart.isDaily ? (
              <div className="mt-1.5 flex items-center justify-between text-[10px] text-muted">
                {[0, 7, 14, 21, chart.list.length - 1]
                  .filter((i) => i >= 0 && i < chart.list.length)
                  .map((i) => (
                    <span key={chart.list[i].week_start}>{chart.list[i].label}</span>
                  ))}
              </div>
            ) : (
              <div className="mt-1.5 flex items-center justify-between text-[10px] text-muted">
                {chart.list.map((b, idx) => {
                  const show =
                    idx === chart.list.length - 1 ||
                    (idx % chart.xLabelStep === 0 && idx < chart.list.length - 1);
                  return (
                    <span
                      key={b.week_start}
                      // Keep the day from being cut off in English labels ("Sep 28").
                      className={
                        getLocale() === 'en'
                          ? 'flex min-w-0 flex-1 justify-center whitespace-nowrap'
                          : 'flex-1 truncate text-center'
                      }
                    >
                      {show ? b.label : ''}
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Interactive Workout Calendar Card */}
      <section className="rounded-2xl border border-line bg-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-accent-text" />
            <h2 className="text-sm font-bold text-fg">{formatMonthTitle(calYear, calMonth)}</h2>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => changeMonth(-1)}
              className="rounded-full bg-subtle p-1.5 text-fg-secondary hover:text-fg"
              title={t('Önceki Ay')}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => changeMonth(1)}
              className="rounded-full bg-subtle p-1.5 text-fg-secondary hover:text-fg"
              title={t('Sonraki Ay')}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Selected Day Details */}
        {selectedDateKey && calendar.selectedWorkouts.length > 0 && (
          <div className="rounded-2xl border border-line bg-subtle/70 p-3 space-y-2.5">
            {calendar.selectedWorkouts.map((w) => (
              <div
                key={w.id}
                className="flex flex-col items-center gap-1 border-b border-line pb-2.5 last:border-b-0 last:pb-0 text-center"
              >
                <div className="text-xs font-bold text-fg">{w.title}</div>
                <div className="text-[11px] text-muted">
                  {t('{m}d', { m: w.duration_minutes })} • {formatDayShort(w.start_time)}
                </div>
                <Link
                  href={`/history/detail?id=${encodeURIComponent(w.id)}`}
                  className="mt-0.5 text-xs font-semibold text-accent-text hover:underline"
                >
                  {t('Antrenmanı Gör')}
                </Link>
              </div>
            ))}
          </div>
        )}

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-muted">
          {(getLocale() === 'en' ? WEEKDAY_HEADERS_EN : WEEKDAY_HEADERS).map((d, i) => (
            <div key={i} className="py-1">
              {d}
            </div>
          ))}
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-7 gap-y-1.5 text-center">
          {calendar.cells.map((cell) => {
            const hasWorkout = cell.workouts.length > 0;
            const isSelected = selectedDateKey === cell.dateKey;
            return (
              <div key={cell.dateKey} className="flex items-center justify-center">
                <button
                  type="button"
                  disabled={!hasWorkout}
                  onClick={() =>
                    setSelectedDateKey((prev) => (prev === cell.dateKey ? null : cell.dateKey))
                  }
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-xs transition-transform ${
                    hasWorkout
                      ? isSelected
                        ? 'bg-[#0284c7] font-bold text-white ring-2 ring-[#38bdf8]'
                        : 'bg-[#0ea5e9] font-bold text-white hover:scale-105'
                      : cell.inMonth
                        ? 'text-fg cursor-default!'
                        : 'text-muted/45 cursor-default!'
                  }`}
                >
                  {cell.day}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Weekly / Monthly Overall Muscle Heatmap */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-bold uppercase tracking-wider text-fg-secondary">
            {t('Çalışılan Kaslar (Isı Haritası)')}
          </h2>
          <div className="flex items-center gap-1 rounded-full border border-line bg-card p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => setHeatmapWindow('7d')}
              className={`rounded-full px-2.5 py-1 transition-colors ${
                heatmapWindow === '7d' ? 'bg-accent text-white' : 'text-muted'
              }`}
            >
              {t('Son 7 Gün')}
            </button>
            <button
              type="button"
              onClick={() => setHeatmapWindow('30d')}
              className={`rounded-full px-2.5 py-1 transition-colors ${
                heatmapWindow === '30d' ? 'bg-accent text-white' : 'text-muted'
              }`}
            >
              {t('Son 30 Gün')}
            </button>
          </div>
        </div>

        <RoutineHeatmapCard
          title={heatmapWindow === '7d' ? t('Son 7 Gün Kas Dağılımı') : t('Son 30 Gün Kas Dağılımı')}
          exercises={heatmapWindow === '7d' ? stats.heatmap_7d : stats.heatmap_30d}
          actualMinutes={heatmapWindow === '7d' ? stats.duration_7d_minutes : stats.duration_30d_minutes}
        />
      </div>
    </div>
  );
}
