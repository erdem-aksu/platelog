'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Minus,
  Plus,
  Scale,
  Target,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  formatShortDate,
  formatShortDateWithYearIfDifferent,
  getLocalDateKey,
} from '@/lib/nutrition';
import { useDialog } from '@/components/DialogProvider';
import { WeightTrackerSkeleton } from '@/components/Skeleton';
import type {
  MonthlyCorrelationBucket,
  NutritionGoals,
  WeeklyCorrelationBucket,
  WeightSummary,
  WeightTrendPoint,
} from '@/lib/types';
import { apiFetch } from '@/lib/api-client';
import { t } from '@/lib/i18n';

interface WeightTrackerTabProps {
  profileId: string;
  goals: NutritionGoals;
  goalsVersion: number;
  onOpenGoals: () => void;
  onLatestWeightChange?: (weightKg: number | null) => void;
}

type RangeFilter = '30' | '90' | 'all';
const HISTORY_PAGE_SIZE = 10;

function formatStepDelta(absVal: number): string {
  if (Math.abs(absVal * 10 - Math.round(absVal * 10)) > 0.001) {
    return absVal.toFixed(2);
  }
  return absVal.toFixed(1);
}

export function WeightTrackerTab({
  profileId,
  goals,
  goalsVersion,
  onOpenGoals,
  onLatestWeightChange,
}: WeightTrackerTabProps) {
  const { toast } = useDialog();
  const [summary, setSummary] = useState<WeightSummary | null>(null);
  const [loadedProfileId, setLoadedProfileId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [correlation, setCorrelation] = useState<WeeklyCorrelationBucket[]>([]);
  const [monthlyCorrelation, setMonthlyCorrelation] = useState<MonthlyCorrelationBucket[]>([]);
  const [summaryMode, setSummaryMode] = useState<'weekly' | 'monthly'>('weekly');
  const [range, setRange] = useState<RangeFilter>('30');
  const [historyPage, setHistoryPage] = useState(1);
  const [selectedPoint, setSelectedPoint] = useState<WeightTrendPoint | null>(null);
  const reqSeqRef = useRef(0);

  const [weightInput, setWeightInput] = useState('');
  const [dateKey, setDateKey] = useState(() => getLocalDateKey());
  const [showExtras, setShowExtras] = useState(false);
  const [waistInput, setWaistInput] = useState('');
  const [bodyFatInput, setBodyFatInput] = useState('');
  const [notesInput, setNotesInput] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profileId !== loadedProfileId) {
      setSummary(null);
      setCorrelation([]);
      setMonthlyCorrelation([]);
      setWeightInput('');
      setSelectedPoint(null);
      setHistoryPage(1);
    }
  }, [profileId, loadedProfileId]);

  useEffect(() => {
    setHistoryPage(1);
  }, [range]);

  const loadData = useCallback(async () => {
    if (!profileId) return;
    const seq = ++reqSeqRef.current;
    setLoading(true);
    try {
      const daysQuery = range === 'all' ? '' : `&days=${range}`;
      const [mRes, cRes] = await Promise.all([
        apiFetch(`/api/measurements?profileId=${encodeURIComponent(profileId)}${daysQuery}`, {
          cache: 'no-store',
        }),
        apiFetch(`/api/nutrition/summary?profileId=${encodeURIComponent(profileId)}&weeks=4&months=12`, {
          cache: 'no-store',
        }),
      ]);
      if (seq !== reqSeqRef.current) return;

      if (mRes.ok) {
        const mJson = (await mRes.json()) as WeightSummary;
        setSummary(mJson);
        setLoadedProfileId(profileId);
        if (mJson.latest) {
          onLatestWeightChange?.(mJson.latest.weight_kg);
          setWeightInput((prev) => (prev === '' ? String(mJson.latest!.weight_kg) : prev));
          setSelectedPoint(mJson.points[mJson.points.length - 1] ?? null);
        } else {
          onLatestWeightChange?.(null);
          setWeightInput((prev) => (prev === '' ? '75.0' : prev));
          setSelectedPoint(null);
        }
      }
      if (cRes.ok) {
        const cJson = (await cRes.json()) as {
          weeks?: WeeklyCorrelationBucket[];
          months?: MonthlyCorrelationBucket[];
        };
        setCorrelation(cJson.weeks || []);
        setMonthlyCorrelation(cJson.months || []);
      }
    } catch {
      // ignore
    } finally {
      if (seq === reqSeqRef.current) {
        setLoading(false);
      }
    }
  }, [profileId, range, onLatestWeightChange]);

  useEffect(() => {
    loadData();
  }, [loadData, goalsVersion]);

  async function handleSaveWeighIn(e: React.FormEvent) {
    e.preventDefault();
    const w = Number(weightInput.replace(',', '.'));
    if (!Number.isFinite(w) || w < 20 || w > 350) {
      toast(t('Geçerli bir kilo değeri girin (20-350 kg).'), 'error');
      return;
    }
    setSaving(true);
    try {
      const res = await apiFetch('/api/measurements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile_id: profileId,
          date_key: dateKey,
          weight_kg: w,
          waist_cm: waistInput.trim() ? Number(waistInput.replace(',', '.')) : null,
          body_fat_pct: bodyFatInput.trim() ? Number(bodyFatInput.replace(',', '.')) : null,
          notes: notesInput.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || t('Kilo kaydedilemedi.'), 'error');
        return;
      }
      toast(t('Tartı kaydı güncellendi.'), 'success');
      setNotesInput('');
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteMeasurement(point: WeightTrendPoint) {
    const res = await apiFetch(
      `/api/measurements/${point.id}?profileId=${encodeURIComponent(profileId)}`,
      { method: 'DELETE' }
    ).catch(() => null);
    if (!res?.ok) {
      toast(t('Ölçüm silinemedi.'), 'error');
      return;
    }
    await loadData();
    toast(t('{date} ölçümü silindi.', { date: formatShortDate(point.date_key) }), 'info', {
      actionLabel: t('Geri Al'),
      // Measurements are unique per date, so re-saving the same values restores the row.
      onAction: async () => {
        const restored = await apiFetch('/api/measurements', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...point, profile_id: profileId }),
        }).catch(() => null);
        if (restored?.ok) await loadData();
        else toast(t('Ölçüm geri alınamadı.'), 'error');
      },
    });
  }

  function stepWeight(delta: number) {
    const current = Number(weightInput.replace(',', '.')) || 75;
    const next = Math.max(20, Math.round((current + delta) * 10) / 10);
    setWeightInput(next.toFixed(1));
  }

  const points = useMemo(() => summary?.points ?? [], [summary]);
  const reversedPoints = useMemo(() => points.slice().reverse(), [points]);
  const totalHistoryPages = Math.max(1, Math.ceil(reversedPoints.length / HISTORY_PAGE_SIZE));
  const safeHistoryPage = Math.min(historyPage, totalHistoryPages);
  const paginatedPoints = useMemo(() => {
    const start = (safeHistoryPage - 1) * HISTORY_PAGE_SIZE;
    return reversedPoints.slice(start, start + HISTORY_PAGE_SIZE);
  }, [reversedPoints, safeHistoryPage]);

  // SVG Chart geometry
  const chart = useMemo(() => {
    if (points.length === 0) return null;
    const W = 340;
    const H = 160;
    const padL = 36;
    const padR = 12;
    const padT = 14;
    const padB = 24;

    const values: number[] = [];
    for (const p of points) {
      values.push(p.weight_kg, p.trend_kg);
    }
    if (goals.target_weight_kg !== null) {
      values.push(goals.target_weight_kg);
    }
    let minV = Math.min(...values);
    let maxV = Math.max(...values);
    if (maxV - minV < 1.5) {
      minV -= 1;
      maxV += 1;
    } else {
      minV -= 0.4;
      maxV += 0.4;
    }

    const innerW = W - padL - padR;
    const innerH = H - padT - padB;
    const xAt = (idx: number) =>
      points.length === 1 ? padL + innerW / 2 : padL + (idx / (points.length - 1)) * innerW;
    const yAt = (val: number) => padT + ((maxV - val) / Math.max(0.1, maxV - minV)) * innerH;

    const trendPath = points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yAt(p.trend_kg).toFixed(1)}`)
      .join(' ');
    const areaPath =
      points.length > 1
        ? `${trendPath} L ${xAt(points.length - 1).toFixed(1)} ${(H - padB).toFixed(1)} L ${xAt(0).toFixed(1)} ${(H - padB).toFixed(1)} Z`
        : '';

    const targetY =
      goals.target_weight_kg !== null ? yAt(goals.target_weight_kg) : null;

    return { W, H, padL, padR, padT, padB, minV, maxV, xAt, yAt, trendPath, areaPath, targetY };
  }, [points, goals.target_weight_kg]);

  const formatDelta = (val: number | null) => {
    if (val === null) return '—';
    const sign = val > 0 ? '+' : '';
    return `${sign}${val.toFixed(2)} kg`;
  };

  if (!summary || loadedProfileId !== profileId) {
    return <WeightTrackerSkeleton />;
  }

  return (
    <div className={`space-y-4 transition-opacity duration-150 ${loading ? 'opacity-75' : 'opacity-100'}`}>
      {/* Quick Weigh-In Card */}
      <form
        onSubmit={handleSaveWeighIn}
        className="rounded-2xl border border-line bg-card p-4 space-y-3"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Scale className="h-4 w-4 text-accent-text" />
            <h2 className="text-sm font-semibold text-fg">{t('Tartı Girişi')}</h2>
          </div>
          <input
            type="date"
            value={dateKey}
            onChange={(e) => setDateKey(e.target.value)}
            className="rounded-lg border border-line bg-subtle px-2 py-1 text-xs text-fg"
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="flex flex-1 items-center rounded-xl border border-strong bg-input">
            <button
              type="button"
              onClick={() => stepWeight(-0.1)}
              className="px-3 py-2.5 text-muted hover:text-fg"
              aria-label={t('0.1 kg azalt')}
            >
              <Minus className="h-4 w-4" />
            </button>
            <input
              type="number"
              step="0.05"
              value={weightInput}
              onChange={(e) => setWeightInput(e.target.value)}
              className="w-full bg-transparent text-center text-lg font-bold text-fg outline-none"
            />
            <span className="pr-1 text-xs text-muted">kg</span>
            <button
              type="button"
              onClick={() => stepWeight(0.1)}
              className="px-3 py-2.5 text-muted hover:text-fg"
              aria-label={t('0.1 kg artır')}
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
          >
            {saving ? '...' : t('Kaydet')}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowExtras((v) => !v)}
          className="flex items-center gap-1 text-[11px] font-medium text-muted hover:text-fg"
        >
          {showExtras ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          {t('Bel çevresi, yağ oranı veya not ekle')}
        </button>

        {showExtras && (
          <div className="grid grid-cols-2 gap-2 pt-1">
            <div>
              <label className="mb-1 block text-[11px] text-muted">{t('Bel Çevresi (cm)')}</label>
              <input
                type="number"
                step="0.5"
                value={waistInput}
                onChange={(e) => setWaistInput(e.target.value)}
                placeholder="84"
                className="w-full rounded-lg border border-strong bg-input px-2.5 py-1.5 text-xs text-fg"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-muted">{t('Yağ Oranı (%)')}</label>
              <input
                type="number"
                step="0.1"
                value={bodyFatInput}
                onChange={(e) => setBodyFatInput(e.target.value)}
                placeholder="15.5"
                className="w-full rounded-lg border border-strong bg-input px-2.5 py-1.5 text-xs text-fg"
              />
            </div>
            <div className="col-span-2">
              <label className="mb-1 block text-[11px] text-muted">{t('Not')}</label>
              <input
                type="text"
                value={notesInput}
                onChange={(e) => setNotesInput(e.target.value)}
                placeholder={t('Örn: Sabah aç karnına')}
                className="w-full rounded-lg border border-strong bg-input px-2.5 py-1.5 text-xs text-fg"
              />
            </div>
          </div>
        )}
      </form>

      {/* 2x2 KPI Summary */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl border border-line bg-card p-3">
          <div className="text-[11px] text-muted">{t('7G Trend Kilo')}</div>
          <div className="mt-1 text-lg font-bold text-fg">
            {summary?.trend_kg !== null && summary?.trend_kg !== undefined
              ? `${summary.trend_kg.toFixed(1)} kg`
              : '—'}
          </div>
          <div className="text-[11px] text-muted">
            {t('Son tartı:')}{' '}
            {summary?.latest ? `${summary.latest.weight_kg.toFixed(1)} kg` : t('Henüz yok')}
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-card p-3">
          <div className="flex items-center justify-between text-[11px] text-muted">
            <span>{t('Haftalık Hız')}</span>
            {summary?.weekly_rate_kg !== null && summary?.weekly_rate_kg !== undefined && (
              summary.weekly_rate_kg <= 0 ? (
                <TrendingDown className="h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <TrendingUp className="h-3.5 w-3.5 text-blue-500" />
              )
            )}
          </div>
          <div className="mt-1 text-lg font-bold text-fg">
            {summary?.weekly_rate_kg !== null && summary?.weekly_rate_kg !== undefined
              ? t('{v} kg/hf', { v: `${summary.weekly_rate_kg > 0 ? '+' : ''}${summary.weekly_rate_kg.toFixed(2)}` })
              : '—'}
          </div>
          <div className="text-[11px] text-muted">
            {t('7g fark:')} {formatDelta(summary?.delta_7d_kg ?? null)}
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-card p-3">
          <div className="text-[11px] text-muted">{t('30 Günlük Değişim')}</div>
          <div className="mt-1 text-lg font-bold text-fg">
            {formatDelta(summary?.delta_30d_kg ?? null)}
          </div>
          <div className="text-[11px] text-muted">{t('Trend eğrisi bazlı')}</div>
        </div>

        <button
          type="button"
          onClick={onOpenGoals}
          className="rounded-2xl border border-line bg-card p-3 text-left hover:border-strong"
        >
          <div className="flex items-center justify-between text-[11px] text-muted">
            <span>{t('Hedefe Kalan')}</span>
            <Target className="h-3.5 w-3.5 text-accent-text" />
          </div>
          <div className="mt-1 text-lg font-bold text-fg">
            {goals.target_weight_kg !== null
              ? summary?.remaining_to_target_kg !== null && summary?.remaining_to_target_kg !== undefined
                ? `${summary.remaining_to_target_kg > 0 ? '+' : ''}${summary.remaining_to_target_kg.toFixed(1)} kg`
                : `${goals.target_weight_kg} kg`
              : t('Hedef Belirle')}
          </div>
          <div className="truncate text-[11px] text-muted">
            {summary?.estimated_target_date
              ? t('Tahmini: {date}', { date: formatShortDate(summary.estimated_target_date) })
              : goals.target_weight_kg !== null
                ? t('Hedef: {kg} kg', { kg: goals.target_weight_kg })
                : t('Hedef kilo eklemek için dokun')}
          </div>
        </button>

        {/* Total Change Since Start */}
        <div className="col-span-2 flex items-center justify-between gap-3 rounded-2xl border border-line bg-card p-3">
          <div className="min-w-0">
            <div className="text-[11px] text-muted">
              {summary?.total_change_kg !== null &&
              summary?.total_change_kg !== undefined &&
              summary.total_change_kg < 0
                ? t('Bugüne Kadar Kayıp')
                : t('Bugüne Kadar Değişim')}
            </div>
            <div className="mt-0.5 truncate text-[11px] text-muted">
              {summary?.first && summary?.latest
                ? t('İlk: {first} kg ({date}) → Son: {last} kg · {n} tartı', {
                    first: summary.first.weight_kg.toFixed(1),
                    date: formatShortDateWithYearIfDifferent(summary.first.date_key, summary.latest.date_key),
                    last: summary.latest.weight_kg.toFixed(1),
                    n: summary.total_count,
                  })
                : t('Kayıt ekledikçe toplam değişim burada görünür')}
            </div>
          </div>
          <div className="shrink-0 text-right">
            {summary?.total_change_kg !== null && summary?.total_change_kg !== undefined ? (
              summary.total_change_kg < 0 ? (
                <div className="inline-flex items-center gap-1 text-lg font-bold text-emerald-500">
                  <TrendingDown className="h-4 w-4" />
                  {summary.total_change_kg.toFixed(1)} kg
                </div>
              ) : summary.total_change_kg > 0 ? (
                <div className="inline-flex items-center gap-1 text-lg font-bold text-rose-500">
                  <TrendingUp className="h-4 w-4" />
                  +{summary.total_change_kg.toFixed(1)} kg
                </div>
              ) : (
                <div className="text-lg font-bold text-muted">0.0 kg</div>
              )
            ) : (
              <div className="text-lg font-bold text-muted">—</div>
            )}
          </div>
        </div>
      </div>

      {/* Interactive SVG Weight Chart */}
      <div className="rounded-2xl border border-line bg-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-fg">{t('Kilo & Trend Grafiği')}</h3>
            {selectedPoint && (
              <p className="text-[11px] text-muted">
                {formatShortDate(selectedPoint.date_key)}: {t('Tartı')}{' '}
                <strong className="text-fg">{selectedPoint.weight_kg.toFixed(1)} kg</strong> · Trend{' '}
                <strong className="text-accent-text">{selectedPoint.trend_kg.toFixed(1)} kg</strong>
              </p>
            )}
          </div>
          <div className="flex rounded-lg bg-subtle p-0.5 text-[11px]">
            {(['30', '90', 'all'] as RangeFilter[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`rounded-md px-2 py-1 font-medium ${
                  range === r ? 'bg-card text-fg shadow-xs' : 'text-muted'
                }`}
              >
                {r === 'all' ? t('Tümü') : t('{n}G', { n: r })}
              </button>
            ))}
          </div>
        </div>

        {chart && points.length > 0 ? (
          <svg viewBox={`0 0 ${chart.W} ${chart.H}`} className="w-full overflow-visible">
            <defs>
              <linearGradient id="weightTrendGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="currentColor" stopOpacity="0.22" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Y Grid lines */}
            {[0, 0.5, 1].map((ratio) => {
              const v = chart.minV + ratio * (chart.maxV - chart.minV);
              const y = chart.yAt(v);
              return (
                <g key={ratio}>
                  <line
                    x1={chart.padL}
                    x2={chart.W - chart.padR}
                    y1={y}
                    y2={y}
                    stroke="currentColor"
                    strokeDasharray="2 3"
                    className="text-line"
                  />
                  <text
                    x={chart.padL - 4}
                    y={y + 3}
                    textAnchor="end"
                    fontSize="9"
                    fill="currentColor"
                    className="text-muted"
                  >
                    {v.toFixed(1)}
                  </text>
                </g>
              );
            })}

            {/* Target line */}
            {chart.targetY !== null && goals.target_weight_kg !== null && (
              <line
                x1={chart.padL}
                x2={chart.W - chart.padR}
                y1={chart.targetY}
                y2={chart.targetY}
                stroke="#10b981"
                strokeWidth="1.2"
                strokeDasharray="4 3"
              />
            )}

            {/* Trend area + line */}
            {chart.areaPath && (
              <path d={chart.areaPath} fill="url(#weightTrendGrad)" className="text-accent-text" />
            )}
            <path
              d={chart.trendPath}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-accent-text"
            />

            {/* Raw weigh-in dots */}
            {points.map((p, idx) => {
              const cx = chart.xAt(idx);
              const cyRaw = chart.yAt(p.weight_kg);
              const isSelected = selectedPoint?.id === p.id;
              return (
                <g key={p.id} onClick={() => setSelectedPoint(p)} className="cursor-pointer">
                  <circle
                    cx={cx}
                    cy={cyRaw}
                    r={isSelected ? 5 : 3.2}
                    fill={isSelected ? '#3b82f6' : 'currentColor'}
                    className={isSelected ? '' : 'text-fg-secondary opacity-70'}
                  />
                  <circle cx={cx} cy={cyRaw} r={12} fill="transparent" />
                </g>
              );
            })}

            {/* First & Last X labels */}
            <text
              x={chart.xAt(0)}
              y={chart.H - 6}
              textAnchor="start"
              fontSize="9"
              fill="currentColor"
              className="text-muted"
            >
              {formatShortDate(points[0].date_key)}
            </text>
            {points.length > 1 && (
              <text
                x={chart.xAt(points.length - 1)}
                y={chart.H - 6}
                textAnchor="end"
                fontSize="9"
                fill="currentColor"
                className="text-muted"
              >
                {formatShortDate(points[points.length - 1].date_key)}
              </text>
            )}
          </svg>
        ) : (
          <div className="rounded-xl border border-dashed border-line py-8 text-center text-xs text-muted">
            {t('Grafik için en az 1 tartı girişi yapın.')}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-accent" /> {t('7G Trend')}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-fg-secondary" /> {t('Günlük Tartı')}
          </span>
          {goals.target_weight_kg !== null && (
            <span className="inline-flex items-center gap-1">
              <span className="h-0.5 w-3 bg-emerald-500" /> {t('Hedef ({kg} kg)', { kg: goals.target_weight_kg })}
            </span>
          )}
        </div>
      </div>

      {/* Weekly / Monthly Calorie-Weight Correlation */}
      <div className="rounded-2xl border border-line bg-card p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-fg">
              {summaryMode === 'weekly'
                ? t('Haftalık Kalori & Kilo Özeti')
                : t('Aylık Kalori & Kilo Özeti')}
            </h3>
            <span className="text-[11px] text-muted">
              {summaryMode === 'weekly'
                ? t('Son 4 Hafta')
                : t('Son {n} Ay', { n: monthlyCorrelation.length })}
            </span>
          </div>
          <div className="flex rounded-lg bg-subtle p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setSummaryMode('weekly')}
              className={`rounded-md px-2.5 py-1 font-medium ${
                summaryMode === 'weekly' ? 'bg-card text-fg shadow-xs' : 'text-muted'
              }`}
            >
              {t('Haftalık')}
            </button>
            <button
              type="button"
              onClick={() => setSummaryMode('monthly')}
              className={`rounded-md px-2.5 py-1 font-medium ${
                summaryMode === 'monthly' ? 'bg-card text-fg shadow-xs' : 'text-muted'
              }`}
            >
              {t('Aylık')}
            </button>
          </div>
        </div>

        {summaryMode === 'weekly' ? (
          <div className="space-y-1.5">
            {correlation
              .slice()
              .reverse()
              .map((w) => (
                <div
                  key={w.week_start}
                  className="flex items-center justify-between rounded-xl border border-line bg-subtle/40 px-3 py-2 text-xs"
                >
                  <div>
                    <div className="font-semibold text-fg">{w.label}</div>
                    <div className="text-[11px] text-muted">
                      {t('{n} gün beslenme', { n: w.days_logged })} ·{' '}
                      {w.avg_calories > 0 ? t('{n} kcal/gün', { n: w.avg_calories }) : t('Kalori yok')} ·{' '}
                      {w.avg_protein_g > 0 ? t('{g}g P (%{pct})', { g: w.avg_protein_g, pct: w.protein_adherence_pct }) : ''}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-semibold text-fg">
                      {w.avg_weight_kg !== null ? `${w.avg_weight_kg.toFixed(1)} kg` : '—'}
                    </div>
                    <div
                      className={`text-[11px] ${
                        w.trend_delta_kg === null
                          ? 'text-muted'
                          : w.trend_delta_kg <= 0
                            ? 'text-emerald-500'
                            : 'text-blue-500'
                      }`}
                    >
                      {w.trend_delta_kg !== null
                        ? `${w.trend_delta_kg > 0 ? '+' : ''}${w.trend_delta_kg.toFixed(2)} kg`
                        : t('Trend yok')}
                    </div>
                  </div>
                </div>
              ))}
          </div>
        ) : (
          <div className="space-y-1.5">
            {monthlyCorrelation
              .slice()
              .reverse()
              .map((m) => (
                <div
                  key={m.month_key}
                  className="flex items-center justify-between gap-2 rounded-xl border border-line bg-subtle/40 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-fg">
                      {m.label}
                      {m.weigh_in_count > 0 && (
                        <span className="ml-1.5 text-[11px] font-normal text-muted">
                          · {t('{n} tartı', { n: m.weigh_in_count })}
                        </span>
                      )}
                    </div>
                    <div className="truncate text-[11px] text-muted">
                      {m.start_weight_kg !== null &&
                      m.end_weight_kg !== null &&
                      m.weight_delta_kg !== null
                        ? `${m.start_weight_kg.toFixed(1)} → ${m.end_weight_kg.toFixed(1)} kg`
                        : null}
                      {m.days_logged > 0
                        ? `${
                            m.start_weight_kg !== null &&
                            m.end_weight_kg !== null &&
                            m.weight_delta_kg !== null
                              ? ' · '
                              : ''
                          }${t('{days}g · {kcal} kcal/g', { days: m.days_logged, kcal: m.avg_calories })}${
                            m.avg_protein_g > 0 ? ` · ${m.avg_protein_g}g P` : ''
                          }`
                        : m.weight_delta_kg === null
                          ? t('Beslenme kaydı yok')
                          : ''}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="font-semibold">
                      {m.weight_delta_kg !== null ? (
                        m.weight_delta_kg < 0 ? (
                          <span className="inline-flex items-center gap-0.5 text-emerald-500">
                            <ArrowDown className="h-3 w-3" />
                            {m.weight_delta_kg.toFixed(1)} kg
                          </span>
                        ) : m.weight_delta_kg > 0 ? (
                          <span className="inline-flex items-center gap-0.5 text-rose-500">
                            <ArrowUp className="h-3 w-3" />
                            +{m.weight_delta_kg.toFixed(1)} kg
                          </span>
                        ) : (
                          <span className="text-muted">0.0 kg</span>
                        )
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </div>
                    <div className="text-[11px] text-muted">
                      {m.avg_weight_kg !== null ? t('Ort. {kg} kg', { kg: m.avg_weight_kg.toFixed(1) }) : t('Tartı yok')}
                    </div>
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>

      {/* History List */}
      {points.length > 0 && (
        <div className="rounded-2xl border border-line bg-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-4 py-2.5 text-xs">
            <span className="font-semibold text-fg">{t('Tartı Geçmişi')} ({points.length})</span>
            {totalHistoryPages > 1 && (
              <span className="text-[11px] text-muted">
                {(safeHistoryPage - 1) * HISTORY_PAGE_SIZE + 1}–
                {Math.min(safeHistoryPage * HISTORY_PAGE_SIZE, points.length)} / {points.length}
              </span>
            )}
          </div>
          <div className="divide-y divide-line/60">
            {paginatedPoints.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between px-4 py-2.5 text-xs"
              >
                <button
                  type="button"
                  onClick={() => {
                    setWeightInput(p.weight_kg.toFixed(1));
                    setDateKey(p.date_key);
                    setWaistInput(p.waist_cm !== null ? String(p.waist_cm) : '');
                    setBodyFatInput(p.body_fat_pct !== null ? String(p.body_fat_pct) : '');
                    setNotesInput(p.notes || '');
                    toast(t('{date} düzenleme için yüklendi.', { date: formatShortDate(p.date_key) }), 'info');
                  }}
                  className="flex-1 text-left"
                >
                  <div className="flex flex-wrap items-center gap-1.5 font-semibold text-fg">
                    <span>{p.weight_kg.toFixed(1)} kg</span>
                    {p.delta_prev_kg !== null && (
                      p.delta_prev_kg < 0 ? (
                        <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-500/12 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-500">
                          <ArrowDown className="h-2.5 w-2.5" />
                          {formatStepDelta(Math.abs(p.delta_prev_kg))}
                        </span>
                      ) : p.delta_prev_kg > 0 ? (
                        <span className="inline-flex items-center gap-0.5 rounded-md bg-rose-500/12 px-1.5 py-0.5 text-[10px] font-semibold text-rose-500">
                          <ArrowUp className="h-2.5 w-2.5" />
                          {formatStepDelta(Math.abs(p.delta_prev_kg))}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-0.5 rounded-md bg-subtle px-1.5 py-0.5 text-[10px] font-medium text-muted">
                          0.0
                        </span>
                      )
                    )}
                    <span className="font-normal text-muted">
                      · Trend {p.trend_kg.toFixed(1)} kg
                    </span>
                  </div>
                  <div className="text-[11px] text-muted">
                    {formatShortDate(p.date_key)}
                    {p.waist_cm !== null ? ` · ${t('Bel {cm} cm', { cm: p.waist_cm })}` : ''}
                    {p.body_fat_pct !== null ? ` · ${t('Yağ %{n}', { n: p.body_fat_pct })}` : ''}
                    {p.notes ? ` · ${p.notes}` : ''}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteMeasurement(p)}
                  className="rounded-lg p-1.5 text-muted hover:bg-subtle hover:text-rose-500"
                  aria-label={t('Sil')}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
          {totalHistoryPages > 1 && (
            <div className="flex items-center justify-between border-t border-line px-4 py-2.5 text-xs">
              <button
                type="button"
                onClick={() => setHistoryPage((page) => Math.max(1, page - 1))}
                disabled={safeHistoryPage <= 1}
                className="inline-flex items-center gap-1 rounded-lg border border-line bg-subtle px-2.5 py-1 font-medium text-fg disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                {t('Önceki')}
              </button>
              <span className="text-[11px] text-muted">
                {t('Sayfa {page} / {total}', { page: safeHistoryPage, total: totalHistoryPages })}
              </span>
              <button
                type="button"
                onClick={() => setHistoryPage((page) => Math.min(totalHistoryPages, page + 1))}
                disabled={safeHistoryPage >= totalHistoryPages}
                className="inline-flex items-center gap-1 rounded-lg border border-line bg-subtle px-2.5 py-1 font-medium text-fg disabled:opacity-40"
              >
                {t('Sonraki')}
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
