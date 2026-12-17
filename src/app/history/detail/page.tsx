'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  BookmarkPlus,
  Check,
  Clock,
  Dumbbell,
  Flame,
  Link2,
  Pencil,
  Play,
  Trash2,
  Weight,
  X,
} from 'lucide-react';
import { ProgressionSuggestions } from '@/components/ProgressionSuggestions';
import { useProfile } from '@/components/ProfileProvider';
import { useDialog } from '@/components/DialogProvider';
import { ExerciseDetailModal } from '@/components/ExerciseDetailModal';
import { RoutineHeatmapCard } from '@/components/RoutineHeatmapCard';
import { apiFetch } from '@/lib/api-client';
import { estimateWorkoutCalories } from '@/lib/nutrition';
import { localeTag, t } from '@/lib/i18n';
import { compareWorkouts, findPreviousRoutineWorkout, workoutVolumeKg } from '@/lib/workout-compare';
import {
  formatKg,
  formatDateTime,
  formatWorkoutDuration,
  getSupersetStyle,
  getWorkingSetNumbers,
  safeUuid,
} from '@/lib/labels';
import type { ActiveWorkoutDraft, Workout } from '@/lib/types';

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

const PREVIOUS_PAGE_SIZE = 50;
const PREVIOUS_MAX_PAGES = 4;

async function loadPreviousRoutineWorkout(current: Workout): Promise<Workout | null> {
  for (let page = 0; page < PREVIOUS_MAX_PAGES; page++) {
    const res = await apiFetch(
      `/api/workouts?profileId=${encodeURIComponent(current.profile_id)}&limit=${PREVIOUS_PAGE_SIZE}&offset=${page * PREVIOUS_PAGE_SIZE}`,
      { cache: 'no-store' }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const list: Workout[] = Array.isArray(data?.workouts) ? data.workouts : [];
    const match = findPreviousRoutineWorkout(current, list);
    if (match) return match;
    if (list.length < PREVIOUS_PAGE_SIZE) return null;
  }
  return null;
}

function formatSigned(value: number): string {
  if (value === 0) return '0';
  return `${value > 0 ? '+' : '−'}${Math.abs(value)}`;
}

function WorkoutDetailContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get('id') || '';
  const router = useRouter();
  const { confirm, toast } = useDialog();
  const { activeProfileId, activeDraft, saveDraft } = useProfile();

  const [workout, setWorkout] = useState<Workout | null>(null);
  const [loading, setLoading] = useState(true);
  const [previous, setPrevious] = useState<{ forId: string; workout: Workout | null } | null>(null);
  const [detailExId, setDetailExId] = useState<string | null>(null);
  const [editingCalories, setEditingCalories] = useState(false);
  const [caloriesInput, setCaloriesInput] = useState('');
  const [savingCalories, setSavingCalories] = useState(false);
  const [latestWeightKg, setLatestWeightKg] = useState<number | null>(null);

  useEffect(() => {
    if (!id) {
      setWorkout(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    apiFetch(`/api/workouts/${encodeURIComponent(id)}`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        const w = (data.workout || null) as Workout | null;
        setWorkout(w);
        if (w?.profile_id) {
          apiFetch(`/api/measurements?profileId=${encodeURIComponent(w.profile_id)}&days=365`, {
            cache: 'no-store',
          })
            .then((mr) => (mr.ok ? mr.json() : null))
            .then((mdata) => {
              if (typeof mdata?.latest?.weight_kg === 'number') {
                setLatestWeightKg(mdata.latest.weight_kg);
              }
            })
            .catch(() => {});
        }
      })
      .finally(() => setLoading(false));
  }, [id]);

  // Keyed on the id so replacing the workout object (e.g. after a calorie edit) does not refetch.
  const comparableId = workout?.id === id && workout.routine_id ? workout.id : null;
  useEffect(() => {
    if (!comparableId || !workout) return;
    let cancelled = false;
    loadPreviousRoutineWorkout(workout)
      .then((prev) => {
        if (!cancelled) setPrevious({ forId: comparableId, workout: prev });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [comparableId]);

  async function handleDelete() {
    if (!workout) return;
    const ok = await confirm({
      title: t('Antrenman Kaydını Sil'),
      message: t('Bu antrenman kaydı kalıcı olarak silinsin mi?'),
      confirmLabel: t('Sil'),
      tone: 'danger',
    });
    if (!ok) return;
    await apiFetch(`/api/workouts/${encodeURIComponent(workout.id)}`, { method: 'DELETE' });
    toast(t('Antrenman kaydı silindi.'), 'info');
    router.push('/history');
  }

  async function handleRepeatWorkout() {
    if (!workout) return;
    if (activeDraft && activeDraft.exercises.length > 0) {
      const ok = await confirm({
        title: t('Devam Eden Antrenman Var'),
        message: t('Bu antrenmanı tekrar başlatırsan mevcut taslak silinecek. Devam edilsin mi?'),
        confirmLabel: t('Tekrar Başlat'),
        tone: 'danger',
      });
      if (!ok) return;
    }
    const draft: ActiveWorkoutDraft = {
      id: safeUuid(),
      profile_id: workout.profile_id || activeProfileId,
      routine_id: workout.routine_id,
      title: workout.title,
      description: '',
      start_time: new Date().toISOString(),
      exercises: workout.exercises.map((ex) => ({
        draft_key: uid(),
        exercise_template_id: ex.exercise_template_id,
        title: ex.title,
        type: ex.type || 'weight_reps',
        primary_muscle_group: ex.primary_muscle_group || 'other',
        equipment: ex.equipment || 'other',
        thumbnail_url: ex.thumbnail_url || null,
        notes: ex.notes || '',
        rest_seconds: 60,
        superset_id: ex.superset_id ?? null,
        previous_sets: ex.sets,
        sets: ex.sets.map((s) => ({
          draft_key: uid(),
          type: s.type || 'normal',
          weight_kg: s.weight_kg !== null ? String(s.weight_kg) : '',
          reps: s.reps !== null ? String(s.reps) : '',
          rep_range_start: null,
          rep_range_end: null,
          duration_seconds: s.duration_seconds !== null ? String(s.duration_seconds) : '',
          distance_meters: s.distance_meters !== null ? String(s.distance_meters) : '',
          rpe: '',
          completed: false,
        })),
      })),
    };
    saveDraft(draft);
    router.push('/workout');
  }

  async function handleSaveAsRoutine() {
    if (!workout) return;
    const res = await apiFetch('/api/routines', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        profile_id: workout.profile_id || activeProfileId,
        title: workout.title,
        notes: workout.description || null,
        exercises: workout.exercises.map((ex) => ({
          exercise_template_id: ex.exercise_template_id,
          notes: ex.notes,
          rest_seconds: 60,
          sets: ex.sets.map((s) => ({
            type: s.type,
            weight_kg: s.weight_kg,
            reps: s.reps,
            duration_seconds: s.duration_seconds,
            distance_meters: s.distance_meters,
          })),
        })),
      }),
    });
    if (res.ok) {
      const data = await res.json();
      router.push(`/routines/edit?id=${encodeURIComponent(data.routine.id)}`);
    }
  }

  async function handleSaveCalories(e: React.FormEvent) {
    e.preventDefault();
    if (!workout) return;
    const trimmed = caloriesInput.trim();
    let nextCalories: number | null = null;
    if (trimmed !== '') {
      const parsed = Math.round(Number(trimmed));
      if (!Number.isFinite(parsed) || parsed < 0 || parsed > 10000) {
        toast(t('Geçerli bir kalori değeri girin (0-10000 kcal).'), 'error');
        return;
      }
      nextCalories = parsed;
    }
    setSavingCalories(true);
    try {
      const res = await apiFetch(`/api/workouts/${encodeURIComponent(workout.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ calories_burned: nextCalories }),
      });
      if (!res.ok) {
        toast(t('Kalori bilgisi güncellenemedi.'), 'error');
        return;
      }
      const data = await res.json();
      setWorkout(data.workout || { ...workout, calories_burned: nextCalories });
      setEditingCalories(false);
      toast(t('Yakılan kalori güncellendi.'), 'success');
    } finally {
      setSavingCalories(false);
    }
  }

  if (loading) {
    return <div className="p-8 text-center text-sm text-muted">{t('Yükleniyor...')}</div>;
  }
  if (!workout) {
    return <div className="p-8 text-center text-sm text-muted">{t('Antrenman bulunamadı.')}</div>;
  }

  const volume = workoutVolumeKg(workout);
  const previousWorkout = previous?.forId === workout.id ? previous.workout : null;
  const comparison = previousWorkout ? compareWorkouts(workout, previousWorkout) : null;
  const totalSets = workout.exercises.reduce((sum, ex) => sum + ex.sets.length, 0);
  const actualMinutes = Math.max(
    1,
    Math.round(
      (new Date(workout.end_time).getTime() - new Date(workout.start_time).getTime()) / 60000
    )
  );

  return (
    <div className="pb-10">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-nav px-4 py-3 backdrop-blur-md">
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-xl p-2 text-fg-secondary hover:bg-subtle"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="truncate px-2 text-sm font-bold text-fg">{t('Antrenman Detayı')}</h1>
        <button
          type="button"
          onClick={handleDelete}
          className="rounded-xl bg-red-500/10 p-2 text-red-500"
          title={t('Sil')}
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </header>

      <div className="space-y-4 p-4">
        {workout.routine_id && (
          <ProgressionSuggestions
            profileId={workout.profile_id}
            routineId={workout.routine_id}
            workoutDate={workout.start_time.slice(0, 10)}
          />
        )}
        <div className="rounded-2xl border border-line bg-card p-4 space-y-3">
          <div>
            <h2 className="text-lg font-extrabold text-fg">{workout.title}</h2>
            <p className="mt-0.5 text-xs text-muted">{formatDateTime(workout.start_time)}</p>
          </div>
          {workout.description && (
            <p className="rounded-xl bg-subtle p-3 text-xs text-fg-secondary">
              {workout.description}
            </p>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 border-t border-line pt-3 text-center">
            <div>
              <div className="inline-flex items-center gap-1 text-[10px] uppercase text-muted">
                <Clock className="h-3 w-3" /> {t('Süre')}
              </div>
              <div className="text-sm font-bold text-accent-text">
                {formatWorkoutDuration(workout.start_time, workout.end_time)}
              </div>
            </div>
            <div>
              <div className="inline-flex items-center gap-1 text-[10px] uppercase text-muted">
                <Weight className="h-3 w-3" /> {t('Hacim')}
              </div>
              <div className="text-sm font-bold text-fg">{formatKg(volume)} kg</div>
            </div>
            <div>
              <div className="inline-flex items-center gap-1 text-[10px] uppercase text-muted">
                <Dumbbell className="h-3 w-3" /> {t('sayac::Set')}
              </div>
              <div className="text-sm font-bold text-emerald-500">{totalSets}</div>
            </div>
            <div>
              <div className="inline-flex items-center gap-1 text-[10px] uppercase text-muted">
                <Flame className="h-3 w-3 text-orange-500" /> {t('Kalori')}
              </div>
              <div className="flex items-center justify-center gap-1">
                <span className="text-sm font-bold text-orange-500">
                  {workout.calories_burned !== null && workout.calories_burned !== undefined
                    ? `${workout.calories_burned} kcal`
                    : t('Girilmedi')}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setCaloriesInput(
                      workout.calories_burned !== null && workout.calories_burned !== undefined
                        ? String(workout.calories_burned)
                        : ''
                    );
                    setEditingCalories((v) => !v);
                  }}
                  className="rounded-md p-1 text-muted hover:bg-subtle hover:text-fg"
                  title={t('Yakılan kaloriyi düzenle')}
                >
                  <Pencil className="h-3 w-3" />
                </button>
              </div>
            </div>
          </div>

          {comparison && previousWorkout && (
            <Link
              href={`/history/detail?id=${encodeURIComponent(previousWorkout.id)}`}
              className="flex items-center justify-between gap-2 rounded-xl bg-subtle px-3 py-2 text-xs"
            >
              <span className="min-w-0 leading-relaxed">
                <span className="text-muted">{t('Geçen sefere göre:')} </span>
                {comparison.volumePct !== null && (
                  <>
                    <span
                      className={`font-semibold ${
                        comparison.volumePct > 0 ? 'text-emerald-500' : comparison.volumePct < 0 ? 'text-amber-500' : 'text-fg'
                      }`}
                    >
                      {t('hacim %{pct}', { pct: formatSigned(comparison.volumePct) })}
                    </span>
                    {', '}
                  </>
                )}
                <span className="font-semibold text-fg">
                  {t('süre {min} dk', { min: formatSigned(comparison.durationDeltaMin) })}
                </span>
                {comparison.setsUp > 0 && (
                  <span className="font-semibold text-emerald-500">, {t('{n} set', { n: comparison.setsUp })} ↑</span>
                )}
                {comparison.setsDown > 0 && (
                  <span className="font-semibold text-red-500">, {t('{n} set', { n: comparison.setsDown })} ↓</span>
                )}
              </span>
              <span className="shrink-0 text-[11px] text-muted">
                {new Date(previousWorkout.start_time).toLocaleDateString(localeTag(), { day: 'numeric', month: 'short' })} ›
              </span>
            </Link>
          )}

          {editingCalories && (
            <form
              onSubmit={handleSaveCalories}
              className="rounded-xl border border-line bg-subtle/60 p-3 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-fg">{t('Yakılan Kalori (kcal)')}</label>
                <button
                  type="button"
                  onClick={() => {
                    const est = estimateWorkoutCalories({
                      durationMinutes: actualMinutes,
                      weightKg: latestWeightKg,
                      exercises: workout.exercises,
                    });
                    setCaloriesInput(String(est));
                  }}
                  className="text-[11px] font-medium text-accent-text hover:underline"
                >
                  {t('Otomatik Tahmin ({kcal} kcal)', { kcal: estimateWorkoutCalories({ durationMinutes: actualMinutes, weightKg: latestWeightKg, exercises: workout.exercises }) })}
                </button>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  max="10000"
                  inputMode="numeric"
                  value={caloriesInput}
                  onChange={(e) => setCaloriesInput(e.target.value)}
                  placeholder={t('Boş bırakılırsa temizlenir')}
                  className="flex-1 rounded-xl border border-strong bg-input px-3 py-1.5 text-sm font-semibold text-fg outline-none focus:border-accent"
                />
                <button
                  type="submit"
                  disabled={savingCalories}
                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50"
                >
                  <Check className="h-3.5 w-3.5" />
                  {t('Kaydet')}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingCalories(false)}
                  className="inline-flex items-center justify-center rounded-xl border border-line bg-card p-1.5 text-muted hover:text-fg"
                  aria-label={t('İptal')}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={handleRepeatWorkout}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-accent py-2.5 text-xs font-bold text-white"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              {t('Tekrar Yap')}
            </button>
            <button
              type="button"
              onClick={handleSaveAsRoutine}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-subtle py-2.5 text-xs font-bold text-fg"
            >
              <BookmarkPlus className="h-3.5 w-3.5" />
              {t('Rutin Olarak Kaydet')}
            </button>
          </div>
        </div>

        <RoutineHeatmapCard
          title={t('Kas Dağılımı & Isı Haritası')}
          exercises={workout.exercises}
          actualMinutes={actualMinutes}
        />

        {workout.exercises.map((ex, i) => {
          const img = ex.thumbnail_url;
          const ss = getSupersetStyle(ex.superset_id);
          return (
            <div
              key={i}
              style={ss ? { borderLeftColor: ss.border, borderLeftWidth: '4px' } : undefined}
              className="rounded-2xl border border-line bg-card p-4 space-y-2.5"
            >
              {ss && (
                <div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${ss.badgeBg} ${ss.badgeText}`}
                  >
                    <Link2 className="h-3 w-3" />
                    {t('Süperset {letter}', { letter: ss.letter })}
                  </span>
                </div>
              )}
              <button
                type="button"
                onClick={() => setDetailExId(ex.exercise_template_id)}
                className="flex w-full items-center gap-2.5 text-left"
              >
                <div className="h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-line bg-white flex items-center justify-center">
                  {img ? (
                    <img src={img} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <Dumbbell className="h-4 w-4 text-slate-400" />
                  )}
                </div>
                <span className="truncate text-sm font-bold text-accent-text">{ex.title}</span>
              </button>

              {ex.notes && (
                <p className="whitespace-pre-line rounded-xl bg-subtle p-2.5 text-xs text-fg-secondary">
                  {ex.notes}
                </p>
              )}

              <div className="space-y-1">
                {(() => {
                  const workingNums = getWorkingSetNumbers(ex.sets);
                  return ex.sets.map((s, sIdx) => {
                    const delta = comparison?.setDeltas[i]?.[sIdx] ?? null;
                    return (
                    <div
                      key={sIdx}
                      className="flex items-center justify-between rounded-lg bg-subtle/70 px-3 py-2 text-xs"
                    >
                      <span className="font-bold text-muted">
                        {s.type === 'warmup'
                          ? t('Isınma')
                          : s.type === 'dropset'
                            ? t('Drop')
                            : s.type === 'failure'
                              ? t('Tükeniş')
                              : t('Set {n}', { n: workingNums[sIdx] })}
                      </span>
                      <span className="font-semibold text-fg">
                        {s.weight_kg !== null ? `${s.weight_kg} kg` : ''}
                        {s.weight_kg !== null && s.reps !== null ? ' × ' : ''}
                        {s.reps !== null ? t('{n} tekrar', { n: s.reps }) : ''}
                        {s.duration_seconds !== null ? t('{n} sn', { n: s.duration_seconds }) : ''}
                        {s.distance_meters !== null ? ` • ${s.distance_meters} m` : ''}
                        {s.rpe !== null ? ` (RPE ${s.rpe})` : ''}
                        {delta && (
                          <span
                            className={`ml-1 inline-block w-2.5 text-center font-bold ${delta === 'up' ? 'text-emerald-500' : 'text-red-500'}`}
                            aria-label={delta === 'up' ? t('Geçen seferden iyi') : t('Geçen seferden düşük')}
                          >
                            {delta === 'up' ? '↑' : '↓'}
                          </span>
                        )}
                      </span>
                    </div>
                    );
                  });
                })()}
              </div>
            </div>
          );
        })}
      </div>

      <ExerciseDetailModal
        exerciseId={detailExId}
        profileId={workout.profile_id || activeProfileId}
        onClose={() => setDetailExId(null)}
      />
    </div>
  );
}

export default function WorkoutDetailPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-muted">{t('Yükleniyor...')}</div>}>
      <WorkoutDetailContent />
    </Suspense>
  );
}
