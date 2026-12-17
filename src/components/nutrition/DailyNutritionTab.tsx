'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Apple,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Copy,
  Droplets,
  Flame,
  Moon,
  Plus,
  RotateCcw,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import {
  MEAL_LABELS,
  MEAL_ORDER,
  formatDateLabel,
  getLocalDateKey,
  parseLocalDateKey,
  shiftDateKey,
} from '@/lib/nutrition';
import { useDialog } from '@/components/DialogProvider';
import { ViewportPortal } from '@/components/ViewportPortal';
import { DailyNutritionSkeleton } from '@/components/Skeleton';
import { FoodPickerModal } from './FoodPickerModal';
import { EnergyBalanceSheet, deficitLabel, deficitTextClass, getEnergyBalanceView } from './EnergyBalanceSheet';
import { waitForModalHistoryToSettle } from '@/lib/use-modal-back-close';
import type { DailyNutritionResponse, MealType, NutritionLogEntry, CalorieBurnLogEntry } from '@/lib/types';
import { apiFetch } from '@/lib/api-client';
import { msg, getLocale, localeTag, t } from '@/lib/i18n';

interface DailyNutritionTabProps {
  profileId: string;
  goalsVersion: number;
  onOpenGoals: () => void;
  dateKey: string;
  onDateKeyChange: (dateKey: string) => void;
}

const MEAL_ICONS: Record<MealType, typeof Coffee> = {
  breakfast: Coffee,
  lunch: Sun,
  dinner: Moon,
  snack: Apple,
};

const QUICK_BURN_PRESETS = [
  { title: msg('Bisiklet Sürme'), calories: 300, duration: 45 },
  { title: msg('Tempolu Yürüyüş'), calories: 180, duration: 30 },
  { title: msg('Koşu'), calories: 320, duration: 30 },
  { title: msg('Yüzme'), calories: 260, duration: 30 },
  { title: msg('İp Atlama'), calories: 180, duration: 15 },
];

export function DailyNutritionTab({
  profileId,
  goalsVersion,
  onOpenGoals,
  dateKey,
  onDateKeyChange: setDateKey,
}: DailyNutritionTabProps) {
  const { toast } = useDialog();
  const router = useRouter();
  const [balanceOpen, setBalanceOpen] = useState(false);
  const [showWater, setShowWater] = useState(false);
  const [data, setData] = useState<DailyNutritionResponse | null>(null);
  const [loadedProfileId, setLoadedProfileId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const reqSeqRef = useRef(0);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerMeal, setPickerMeal] = useState<MealType>('breakfast');
  const [editingEntry, setEditingEntry] = useState<NutritionLogEntry | null>(null);
  const [editGrams, setEditGrams] = useState('');
  const [editMealType, setEditMealType] = useState<MealType>('breakfast');
  const [savingEdit, setSavingEdit] = useState(false);

  const [calendarOpen, setCalendarOpen] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const dt = new Date();
    return { year: dt.getFullYear(), month: dt.getMonth() };
  });

  const [burnModalOpen, setBurnModalOpen] = useState(false);
  const [burnTitle, setBurnTitle] = useState('');
  const [burnCalories, setBurnCalories] = useState('');
  const [burnDuration, setBurnDuration] = useState('');
  const [burnNotes, setBurnNotes] = useState('');
  const [savingBurn, setSavingBurn] = useState(false);

  function openCalendar() {
    const dt = parseLocalDateKey(dateKey);
    setCalendarMonth({ year: dt.getFullYear(), month: dt.getMonth() });
    setCalendarOpen(true);
  }

  function shiftCalendarMonth(delta: number) {
    setCalendarMonth((prev) => {
      const d = new Date(prev.year, prev.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  }

  useEffect(() => {
    if (profileId !== loadedProfileId) {
      setData(null);
    }
  }, [profileId, loadedProfileId]);

  const loadDaily = useCallback(async () => {
    if (!profileId) return;
    const seq = ++reqSeqRef.current;
    setLoading(true);
    try {
      const res = await apiFetch(
        `/api/nutrition/logs?profileId=${encodeURIComponent(profileId)}&date=${encodeURIComponent(dateKey)}`,
        { cache: 'no-store' }
      );
      if (res.ok && seq === reqSeqRef.current) {
        const json = (await res.json()) as DailyNutritionResponse;
        setData(json);
        setLoadedProfileId(profileId);
      }
    } finally {
      if (seq === reqSeqRef.current) {
        setLoading(false);
      }
    }
  }, [profileId, dateKey]);

  useEffect(() => {
    loadDaily();
  }, [loadDaily, goalsVersion]);

  // Undo runs seconds later, possibly after the date changed; it must reload the day on screen then.
  const loadDailyRef = useRef(loadDaily);
  useEffect(() => {
    loadDailyRef.current = loadDaily;
  });

  async function handleAddWater(amountMl: number) {
    try {
      const res = await apiFetch('/api/hydration', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile_id: profileId, date_key: dateKey, amount_ml: amountMl }),
      });
      if (res.ok) {
        await loadDaily();
      }
    } catch {
      toast(t('Su kaydı eklenemedi.'), 'error');
    }
  }

  async function handleUndoWater() {
    const latest = data?.hydration_entries?.[0];
    if (!latest) return;
    try {
      const res = await apiFetch(
        `/api/hydration/${latest.id}?profileId=${encodeURIComponent(profileId)}`,
        { method: 'DELETE' }
      );
      if (res.ok) await loadDaily();
    } catch {
      toast(t('Son su kaydı silinemedi.'), 'error');
    }
  }

  async function restoreEntry(path: string, body: object) {
    const res = await apiFetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }).catch(() => null);
    if (res?.ok) await loadDailyRef.current();
    else toast(t('Kayıt geri alınamadı.'), 'error');
  }

  async function handleDeleteLog(entry: NutritionLogEntry) {
    try {
      const res = await apiFetch(
        `/api/nutrition/logs/${entry.id}?profileId=${encodeURIComponent(profileId)}`,
        { method: 'DELETE' }
      );
      if (!res.ok) {
        toast(t('Kayıt silinemedi.'), 'error');
        return;
      }
      await loadDaily();
      toast(t('{name} silindi.', { name: entry.food_name }), 'info', {
        actionLabel: t('Geri Al'),
        onAction: () => void restoreEntry('/api/nutrition/logs', entry),
      });
    } catch {
      toast(t('Kayıt silinemedi.'), 'error');
    }
  }

  async function handleCopyFromYesterday(meal?: MealType) {
    const yesterday = shiftDateKey(dateKey, -1);
    try {
      const res = await apiFetch('/api/nutrition/copy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile_id: profileId,
          from_date: yesterday,
          to_date: dateKey,
          meal_type: meal,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || t('Kopyalanamadı.'), 'error');
        return;
      }
      if (json.copied === 0) {
        toast(t('Dün için kayıtlı öğün bulunamadı.'), 'info');
        return;
      }
      toast(t('{n} besin kopyalandı.', { n: json.copied }), 'success');
      await loadDaily();
    } catch {
      toast(t('Kopyalama sırasında hata oluştu.'), 'error');
    }
  }

  function openEntryEdit(entry: NutritionLogEntry) {
    setEditingEntry(entry);
    setEditGrams(String(entry.grams));
    setEditMealType(entry.meal_type);
  }

  async function handleSaveEntryEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingEntry) return;
    const g = Number(editGrams);
    if (!Number.isFinite(g) || g <= 0) {
      toast(t('Geçerli bir gramaj girin.'), 'error');
      return;
    }
    setSavingEdit(true);
    try {
      const res = await apiFetch(`/api/nutrition/logs/${editingEntry.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile_id: profileId,
          meal_type: editMealType,
          grams: g,
          serving_label: `${g} g`,
          serving_qty: 1,
        }),
      });
      if (res.ok) {
        setEditingEntry(null);
        await loadDaily();
      } else {
        toast(t('Güncellenemedi.'), 'error');
      }
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleAddBurn(e: React.FormEvent) {
    e.preventDefault();
    const title = burnTitle.trim();
    const calories = Math.round(Number(burnCalories));
    if (!title) {
      toast(t('Aktivite adı girin.'), 'error');
      return;
    }
    if (!Number.isFinite(calories) || calories < 1 || calories > 10000) {
      toast(t('Geçerli bir kalori değeri girin (1-10000 kcal).'), 'error');
      return;
    }
    const durTrimmed = burnDuration.trim();
    const durationMinutes =
      durTrimmed === ''
        ? null
        : Math.round(Number(durTrimmed));
    if (
      durationMinutes !== null &&
      (!Number.isFinite(durationMinutes) || durationMinutes < 1 || durationMinutes > 1440)
    ) {
      toast(t('Geçerli bir süre girin (1-1440 dk).'), 'error');
      return;
    }

    setSavingBurn(true);
    try {
      const res = await apiFetch('/api/calorie-burns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile_id: profileId,
          date_key: dateKey,
          title,
          calories,
          duration_minutes: durationMinutes,
          notes: burnNotes.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || t('Aktivite eklenemedi.'), 'error');
        return;
      }
      setBurnModalOpen(false);
      setBurnTitle('');
      setBurnCalories('');
      setBurnDuration('');
      setBurnNotes('');
      toast(t('Aktivite kalorisi kaydedildi.'), 'success');
      await loadDaily();
    } catch {
      toast(t('Aktivite eklenirken hata oluştu.'), 'error');
    } finally {
      setSavingBurn(false);
    }
  }

  async function handleDeleteBurn(entry: CalorieBurnLogEntry) {
    try {
      const res = await apiFetch(
        `/api/calorie-burns/${entry.id}?profileId=${encodeURIComponent(profileId)}`,
        { method: 'DELETE' }
      );
      if (!res.ok) {
        toast(t('Aktivite silinemedi.'), 'error');
        return;
      }
      await loadDaily();
      toast(t('{name} silindi.', { name: entry.title }), 'info', {
        actionLabel: t('Geri Al'),
        onAction: () => void restoreEntry('/api/calorie-burns', entry),
      });
    } catch {
      toast(t('Aktivite silinemedi.'), 'error');
    }
  }

  async function openWorkoutFromSheet(href: string) {
    setBalanceOpen(false);
    // The sheet's Back-button history entry must be popped before navigating, or the pop undoes the push.
    await waitForModalHistoryToSettle();
    router.push(href);
  }

  const todayKey = getLocalDateKey();

  if (!data || loadedProfileId !== profileId) {
    return <DailyNutritionSkeleton />;
  }

  const goals = data.goals;
  const totals = data.totals;
  const calTarget = goals.calorie_target;
  const remainingKcal = Math.round(calTarget - totals.calories);
  const calRatio = Math.min(1, Math.max(0, totals.calories / Math.max(1, calTarget)));
  const overCal = totals.calories > calTarget;

  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - calRatio);

  const waterTarget = goals.water_ml;
  const waterMl = data.hydration_ml;
  const waterPct = Math.min(100, Math.round((waterMl / Math.max(1, waterTarget)) * 100));

  const totalEntriesCount = MEAL_ORDER.reduce((sum, m) => sum + (data.meals[m]?.length || 0), 0);

  const showHydration = showWater || data.hydration_recent || data.hydration_entries.length > 0;
  const balanceView = getEnergyBalanceView(data);
  const { eb, baseBurn, totalBurned, deficit } = balanceView;

  return (
    <div className={`space-y-4 transition-opacity duration-150 ${loading ? 'opacity-70' : 'opacity-100'}`}>
      {/* Date Navigator */}
      <div className="flex items-center justify-between rounded-2xl border border-line bg-card px-2 py-2">
        <button
          type="button"
          onClick={() => setDateKey(shiftDateKey(dateKey, -1))}
          className="rounded-xl p-2 text-muted hover:bg-subtle hover:text-fg"
          aria-label={t('Önceki gün')}
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={openCalendar}
          className="flex items-center gap-2 rounded-xl px-3 py-1.5 hover:bg-subtle transition-colors"
          title={t('Takvimden gün seç')}
        >
          <Calendar className="h-3.5 w-3.5 text-accent-text" />
          <span className="text-sm font-semibold text-fg">
            {formatDateLabel(dateKey, todayKey)}
          </span>
          <span className="text-xs text-muted">
            ({getLocale() === 'en'
              ? dateKey.slice(5).replace('-', '/')
              : dateKey.slice(5).split('-').reverse().join('.')})
          </span>
        </button>

        <button
          type="button"
          onClick={() => setDateKey(shiftDateKey(dateKey, 1))}
          className="rounded-xl p-2 text-muted hover:bg-subtle hover:text-fg"
          aria-label={t('Sonraki gün')}
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Calorie & Macro Summary Card */}
      <div className="rounded-2xl border border-line bg-card p-4 space-y-4">
        <div className="flex items-center gap-4">
          {/* Ring */}
          <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
            <svg className="h-24 w-24 -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r={ringRadius}
                fill="none"
                stroke="currentColor"
                strokeWidth="8"
                className="text-subtle"
              />
              <circle
                cx="50"
                cy="50"
                r={ringRadius}
                fill="none"
                stroke="currentColor"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                className={overCal ? 'text-amber-500 transition-all' : 'text-accent transition-all'}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className={`text-base font-bold leading-none ${overCal ? 'text-amber-500' : 'text-fg'}`}>
                {Math.abs(remainingKcal)}
              </span>
              <span className="mt-1 text-[10px] font-medium text-muted">
                {overCal ? t('Aşım') : t('Kalan')}
              </span>
            </div>
          </div>

          {/* Right metrics */}
          <div className="flex-1 space-y-2">
            <div className="flex items-baseline justify-between">
              <div>
                <div className="text-xs text-muted">{t('Alınan / Hedef')}</div>
                <div className="text-lg font-bold text-fg">
                  {totals.calories}{' '}
                  <span className="text-xs font-normal text-muted">/ {calTarget} kcal</span>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenGoals}
                className="rounded-lg border border-line bg-subtle px-2 py-1 text-[11px] font-medium text-fg-secondary hover:text-fg"
              >
                {t('Hedefler')}
              </button>
            </div>

            <div className="text-[11px] text-muted">
              {t('Lif')}: <strong className="text-fg">{totals.fiber_g}g</strong>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setBalanceOpen(true)}
          className="grid w-full grid-cols-3 gap-2.5 text-left"
          aria-haspopup="dialog"
          title={t('Harcama dökümü')}
        >
          <span className="rounded-xl border border-line bg-subtle/40 px-2.5 py-2">
            <span className="flex items-center gap-1 text-[11px] font-medium text-muted">
              <Flame className="h-3 w-3 text-orange-500" />
              {deficitLabel(deficit)}
            </span>
            <span className={`mt-0.5 block text-base font-bold ${deficitTextClass(deficit)}`}>
              {Math.abs(deficit)}
              <span className="ml-0.5 text-[11px] font-medium text-muted">kcal</span>
            </span>
          </span>
          <span className="rounded-xl border border-line bg-subtle/40 px-2.5 py-2">
            <span className="block text-[11px] font-medium text-muted">{t('Harcanan')}</span>
            <span className="mt-0.5 block text-base font-bold text-fg">
              {totalBurned}
              <span className="ml-0.5 text-[11px] font-medium text-muted">kcal</span>
            </span>
          </span>
          <span className="rounded-xl border border-line bg-subtle/40 px-2.5 py-2">
            <span className="flex items-center justify-between text-[11px] font-medium text-muted">
              {t('Temel + Egz.')}
              <ChevronRight className="h-3 w-3" />
            </span>
            <span className="mt-0.5 block text-base font-bold text-fg">
              {baseBurn}
              <span className="text-[11px] font-medium text-muted"> + </span>
              {eb.exercise_calories}
            </span>
          </span>
        </button>

        {/* Macro Bars */}
        <div className="grid grid-cols-3 gap-2.5">
          {[
            {
              label: msg('Protein'),
              val: totals.protein_g,
              target: goals?.protein_g ?? 150,
              barClass: 'bg-emerald-500',
              textClass: 'text-emerald-500',
            },
            {
              label: msg('Karb'),
              val: totals.carbs_g,
              target: goals?.carbs_g ?? 230,
              barClass: 'bg-blue-500',
              textClass: 'text-blue-500',
            },
            {
              label: msg('Yağ'),
              val: totals.fat_g,
              target: goals?.fat_g ?? 70,
              barClass: 'bg-amber-500',
              textClass: 'text-amber-500',
            },
          ].map((m) => {
            const pct = Math.min(100, Math.round((m.val / Math.max(1, m.target)) * 100));
            return (
              <div key={m.label} className="rounded-xl border border-line bg-subtle/40 p-2">
                <div className="mb-1 flex items-center justify-between text-[11px]">
                  <span className={`font-semibold ${m.textClass}`}>{t(m.label)}</span>
                  <span className="text-muted">
                    <strong className="text-fg">{Math.round(m.val)}</strong>/{m.target}g
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-subtle">
                  <div
                    className={`h-full rounded-full transition-all ${m.barClass}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {totalEntriesCount === 0 && !loading && (
          <button
            type="button"
            onClick={() => handleCopyFromYesterday()}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-strong bg-subtle/40 py-2 text-xs font-medium text-fg-secondary hover:text-fg"
          >
            <Copy className="h-3.5 w-3.5 text-accent-text" />
            {t('Dünkü Tüm Öğünleri Bugüne Kopyala')}
          </button>
        )}
      </div>

      {/* Meal Sections */}
      <div className="space-y-3">
        {MEAL_ORDER.map((mealType) => {
          const Icon = MEAL_ICONS[mealType];
          const entries = data?.meals?.[mealType] ?? [];
          const mealKcal = Math.round(entries.reduce((s, e) => s + e.calories, 0));
          const mealPro = Math.round(entries.reduce((s, e) => s + e.protein_g, 0));

          return (
            <div key={mealType} className="rounded-2xl border border-line bg-card overflow-hidden">
              <div className="flex items-center justify-between border-b border-line/70 px-3.5 py-2.5">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-subtle text-accent-text">
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-fg">{t(MEAL_LABELS[mealType])}</div>
                    {entries.length > 0 && (
                      <div className="text-[11px] text-muted">
                        {mealKcal} kcal · {mealPro}g protein
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {entries.length === 0 && (
                    <button
                      type="button"
                      onClick={() => handleCopyFromYesterday(mealType)}
                      className="rounded-lg border border-line bg-subtle p-1.5 text-muted hover:text-fg"
                      title={t('Dünkü bu öğünü kopyala')}
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setPickerMeal(mealType);
                      setPickerOpen(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl bg-accent-soft px-2.5 py-1.5 text-xs font-semibold text-accent-text hover:bg-accent/20"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {t('Ekle')}
                  </button>
                </div>
              </div>

              {entries.length > 0 && (
                <div className="divide-y divide-line/60">
                  {entries.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-2 px-3.5 py-2.5"
                    >
                      <button
                        type="button"
                        onClick={() => openEntryEdit(entry)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="truncate text-sm font-medium text-fg">
                          {entry.food_name}
                        </div>
                        <div className="text-[11px] text-muted">
                          {entry.brand ? `${entry.brand} · ` : ''}
                          {entry.serving_qty !== 1 ? `${entry.serving_qty} × ` : ''}
                          {entry.serving_label} ({entry.grams}g) ·{' '}
                          {t('P {p}g · K {c}g · Y {f}g', { p: entry.protein_g, c: entry.carbs_g, f: entry.fat_g })}
                        </div>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-semibold text-fg">
                          {Math.round(entry.calories)} kcal
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteLog(entry)}
                          className="rounded-lg p-1 text-muted hover:bg-subtle hover:text-rose-500"
                          aria-label={t('Sil')}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {showHydration ? (
        <div className="rounded-2xl border border-line bg-card p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Droplets className="h-4 w-4 text-sky-500" />
              <span className="text-xs font-semibold text-fg">{t('Günlük Su')}</span>
            </div>
            <div className="text-xs font-semibold text-fg">
              {(waterMl / 1000).toFixed(2)}{' '}
              <span className="font-normal text-muted">/ {(waterTarget / 1000).toFixed(2)} L</span>
            </div>
          </div>
  
          <div className="h-2 w-full overflow-hidden rounded-full bg-subtle">
            <div
              className="h-full rounded-full bg-sky-500 transition-all"
              style={{ width: `${waterPct}%` }}
            />
          </div>
  
          <div className="flex items-center gap-1.5">
            {[250, 500, 1000].map((ml) => (
              <button
                key={ml}
                type="button"
                onClick={() => handleAddWater(ml)}
                className="flex-1 rounded-xl border border-line bg-subtle py-1.5 text-xs font-medium text-fg hover:border-sky-500/50"
              >
                +{ml} ml
              </button>
            ))}
            <button
              type="button"
              disabled={!data?.hydration_entries?.length}
              onClick={handleUndoWater}
              className="inline-flex items-center gap-1 rounded-xl border border-line bg-subtle px-2.5 py-1.5 text-xs text-muted hover:text-fg disabled:opacity-40"
              title={t('Son su kaydını geri al')}
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setShowWater(true)} className="mx-auto block text-[11px] text-muted hover:text-fg">
          {t('Su takibini göster')}
        </button>
      )}

      {/* Rendered before the other modals so that they stack above the sheet. */}
      {balanceOpen && (
        <EnergyBalanceSheet
          data={data}
          view={balanceView}
          onClose={() => setBalanceOpen(false)}
          onOpenGoals={() => {
            setBalanceOpen(false);
            onOpenGoals();
          }}
          onAddActivity={() => setBurnModalOpen(true)}
          onOpenWorkout={openWorkoutFromSheet}
          onDeleteBurn={handleDeleteBurn}
        />
      )}

      {/* Food Picker Modal */}
      <FoodPickerModal
        open={pickerOpen}
        profileId={profileId}
        dateKey={dateKey}
        initialMealType={pickerMeal}
        onClose={() => setPickerOpen(false)}
        onAdded={loadDaily}
      />

      {/* Inline Entry Edit Modal */}
      {editingEntry && (
        <ViewportPortal
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center sm:p-4"
          onBackClose={() => setEditingEntry(null)}
        >
          <div className="max-h-[92%] w-full max-w-sm overflow-y-auto rounded-t-2xl border border-line bg-card p-4 shadow-xl sm:rounded-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="truncate pr-2 text-sm font-semibold text-fg">
                {editingEntry.brand ? `${editingEntry.brand} · ` : ''}
                {editingEntry.food_name}
              </h3>
              <button
                type="button"
                onClick={() => setEditingEntry(null)}
                className="rounded-lg p-1 text-muted hover:bg-subtle"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEntryEdit} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs text-muted">{t('Öğün')}</label>
                <select
                  value={editMealType}
                  onChange={(e) => setEditMealType(e.target.value as MealType)}
                  className="w-full rounded-xl border border-strong bg-input px-3 py-2 text-sm text-fg"
                >
                  {MEAL_ORDER.map((m) => (
                    <option key={m} value={m}>
                      {t(MEAL_LABELS[m])}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-muted">{t('Miktar (g / ml)')}</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={editGrams}
                  onChange={(e) => setEditGrams(e.target.value)}
                  className="w-full rounded-xl border border-strong bg-input px-3 py-2 text-sm font-semibold text-fg"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingEntry(null)}
                  className="flex-1 rounded-xl border border-line bg-subtle py-2 text-xs font-medium text-fg-secondary"
                >
                  {t('İptal')}
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="flex-1 rounded-xl bg-accent py-2 text-xs font-semibold text-white"
                >
                  {savingEdit ? t('Kaydediliyor...') : t('Güncelle')}
                </button>
              </div>
            </form>
          </div>
        </ViewportPortal>
      )}

      {/* Manual Calorie Burn Modal */}
      {burnModalOpen && (
        <ViewportPortal
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center sm:p-4"
          onClick={() => setBurnModalOpen(false)}
          onBackClose={() => setBurnModalOpen(false)}
        >
          <div
            className="max-h-[92%] w-full max-w-sm overflow-y-auto rounded-t-2xl border border-line bg-card p-4 shadow-xl sm:rounded-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-orange-500" />
                <h3 className="text-sm font-semibold text-fg">{t('Harcanan Kalori Ekle')}</h3>
              </div>
              <button
                type="button"
                onClick={() => setBurnModalOpen(false)}
                className="rounded-lg p-1 text-muted hover:bg-subtle"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {QUICK_BURN_PRESETS.map((preset) => (
                <button
                  key={preset.title}
                  type="button"
                  onClick={() => {
                    setBurnTitle(t(preset.title));
                    setBurnCalories(String(preset.calories));
                    setBurnDuration(String(preset.duration));
                  }}
                  className="rounded-lg border border-line bg-subtle px-2.5 py-1 text-[11px] font-medium text-fg-secondary hover:border-orange-500/50 hover:text-fg"
                >
                  {t(preset.title)} · {preset.calories} kcal
                </button>
              ))}
            </div>

            <form onSubmit={handleAddBurn} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs text-muted">{t('Aktivite Adı')}</label>
                <input
                  type="text"
                  required
                  value={burnTitle}
                  onChange={(e) => setBurnTitle(e.target.value)}
                  placeholder={t('Örn: Bisiklet sürme')}
                  className="w-full rounded-xl border border-strong bg-input px-3 py-2 text-sm text-fg outline-none focus:border-accent"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs text-muted">{t('Kalori (kcal)')}</label>
                  <input
                    type="number"
                    min="1"
                    max="10000"
                    required
                    inputMode="numeric"
                    value={burnCalories}
                    onChange={(e) => setBurnCalories(e.target.value)}
                    placeholder="300"
                    className="w-full rounded-xl border border-strong bg-input px-3 py-2 text-sm font-semibold text-fg outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-muted">{t('Süre (dk, opsiyonel)')}</label>
                  <input
                    type="number"
                    min="1"
                    max="1440"
                    inputMode="numeric"
                    value={burnDuration}
                    onChange={(e) => setBurnDuration(e.target.value)}
                    placeholder="45"
                    className="w-full rounded-xl border border-strong bg-input px-3 py-2 text-sm text-fg outline-none focus:border-accent"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs text-muted">{t('Not (opsiyonel)')}</label>
                <input
                  type="text"
                  value={burnNotes}
                  onChange={(e) => setBurnNotes(e.target.value)}
                  placeholder={t('Örn: Orta tempo sahil turu')}
                  className="w-full rounded-xl border border-strong bg-input px-3 py-2 text-sm text-fg outline-none focus:border-accent"
                />
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setBurnModalOpen(false)}
                  className="flex-1 rounded-xl border border-line bg-subtle py-2 text-xs font-medium text-fg-secondary"
                >
                  {t('İptal')}
                </button>
                <button
                  type="submit"
                  disabled={savingBurn}
                  className="flex-1 rounded-xl bg-orange-500 py-2 text-xs font-semibold text-white disabled:opacity-50"
                >
                  {savingBurn ? t('Kaydediliyor...') : t('Kaydet')}
                </button>
              </div>
            </form>
          </div>
        </ViewportPortal>
      )}

      {/* Interactive Calendar Modal */}
      {calendarOpen && (() => {
        const { year, month } = calendarMonth;
        const monthDate = new Date(year, month, 1);
        const monthTitle = monthDate.toLocaleDateString(localeTag(), {
          month: 'long',
          year: 'numeric',
        });
        const firstOffset = (monthDate.getDay() + 6) % 7; // Monday = 0
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const cells: Array<number | null> = [
          ...Array.from({ length: firstOffset }, () => null),
          ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
        ];
        while (cells.length % 7 !== 0) cells.push(null);

        return (
          <ViewportPortal
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center sm:p-4"
            onClick={() => setCalendarOpen(false)}
            onBackClose={() => setCalendarOpen(false)}
          >
            <div
              className="max-h-[92%] w-full max-w-sm overflow-y-auto rounded-t-2xl border border-line bg-card p-4 shadow-xl sm:rounded-2xl space-y-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => shiftCalendarMonth(-1)}
                  className="rounded-xl p-1.5 text-muted hover:bg-subtle hover:text-fg"
                  aria-label={t('Önceki ay')}
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-sm font-semibold capitalize text-fg">{monthTitle}</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => shiftCalendarMonth(1)}
                    className="rounded-xl p-1.5 text-muted hover:bg-subtle hover:text-fg"
                    aria-label={t('Sonraki ay')}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCalendarOpen(false)}
                    className="rounded-xl p-1.5 text-muted hover:bg-subtle hover:text-fg"
                    aria-label={t('Kapat')}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-muted">
                {[msg('Pzt'), msg('Sal'), msg('Çar'), msg('Per'), msg('Cum'), msg('Cmt'), msg('Paz')].map((d) => (
                  <div key={d} className="py-1">
                    {t(d)}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1 text-center">
                {cells.map((day, idx) => {
                  if (day === null) {
                    return <div key={`empty-${idx}`} className="h-9" />;
                  }
                  const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                  const isSelected = key === dateKey;
                  const isToday = key === todayKey;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setDateKey(key);
                        setCalendarOpen(false);
                      }}
                      className={`h-9 rounded-xl text-xs transition-colors ${
                        isSelected
                          ? 'bg-accent font-bold text-white'
                          : isToday
                            ? 'border border-accent font-semibold text-accent-text hover:bg-subtle'
                            : 'text-fg hover:bg-subtle'
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setDateKey(todayKey);
                    setCalendarOpen(false);
                  }}
                  className="flex-1 rounded-xl border border-accent/40 bg-accent-soft py-2 text-xs font-semibold text-accent-text hover:bg-accent/20"
                >
                  {t('Bugüne Git')}
                </button>
                <button
                  type="button"
                  onClick={() => setCalendarOpen(false)}
                  className="rounded-xl border border-line bg-subtle px-4 py-2 text-xs font-medium text-fg-secondary"
                >
                  {t('Kapat')}
                </button>
              </div>
            </div>
          </ViewportPortal>
        );
      })()}
    </div>
  );
}
