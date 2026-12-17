'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Dumbbell,
  Edit3,
  Moon,
  Play,
  Plus,
  Sun,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { useProfile } from '@/components/ProfileProvider';
import { ViewportPortal } from '@/components/ViewportPortal';
import { useDialog } from '@/components/DialogProvider';
import { RoutineHeatmapCard } from '@/components/RoutineHeatmapCard';
import { ExercisePlateStrip } from '@/components/ExercisePlateStrip';
import { PlateCalculatorModal } from '@/components/PlateCalculatorModal';
import { ProfilePillSkeleton, RoutineListSkeleton, Skeleton } from '@/components/Skeleton';
import { alignPreviousSets, displayName, formatKg, getSetMetricsMode, safeUuid } from '@/lib/labels';
import type { ActiveWorkoutDraft, Routine, WorkoutSet } from '@/lib/types';
import { apiFetch } from '@/lib/api-client';
import { t } from '@/lib/i18n';
import { WEEKDAY_NAMES, todayFirst } from '@/lib/routine-day';

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

export default function HomePage() {
  const router = useRouter();
  const { confirm, toast } = useDialog();
  const {
    activeProfileId,
    activeProfile,
    activeDraft,
    saveDraft,
    loadingProfiles,
    theme,
    setProfileTheme,
  } = useProfile();

  const [routines, setRoutines] = useState<Routine[]>([]);
  const [loadedProfileId, setLoadedProfileId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [startingId, setStartingId] = useState<string | null>(null);
  const [summaryRoutine, setSummaryRoutine] = useState<Routine | null>(null);
  const [reordering, setReordering] = useState(false);
  const [plateCalcOpen, setPlateCalcOpen] = useState(false);
  const [plateCalcWeight, setPlateCalcWeight] = useState<number>(40);
  const [plateCalcBarId, setPlateCalcBarId] = useState<string>('barbell');

  const [weekday, setWeekday] = useState(() => new Date().getDay());

  useEffect(() => {
    // The app can stay open past midnight; re-read the day whenever it comes back to the foreground.
    const onVisible = () => {
      if (document.visibilityState === 'visible') setWeekday(new Date().getDay());
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  const loadRoutines = useCallback(async (pid: string) => {
    setLoading(true);
    try {
      const res = await apiFetch(`/api/routines?profileId=${encodeURIComponent(pid)}`, {
        cache: 'no-store',
      });
      const data = await res.json();
      setRoutines(data.routines || []);
      setLoadedProfileId(pid);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeProfileId && activeProfileId !== loadedProfileId) {
      setRoutines([]);
      setLoading(true);
    }
  }, [activeProfileId, loadedProfileId]);

  useEffect(() => {
    if (!loadingProfiles && activeProfileId) {
      loadRoutines(activeProfileId);
    }
  }, [activeProfileId, loadingProfiles, loadRoutines]);

  useEffect(() => {
    const refreshOnVisible = () => {
      if (document.visibilityState === 'visible' && activeProfileId) {
        loadRoutines(activeProfileId);
      }
    };
    window.addEventListener('focus', refreshOnVisible);
    document.addEventListener('visibilitychange', refreshOnVisible);
    return () => {
      window.removeEventListener('focus', refreshOnVisible);
      document.removeEventListener('visibilitychange', refreshOnVisible);
    };
  }, [activeProfileId, loadRoutines]);

  async function startEmptyWorkout() {
    if (activeDraft && activeDraft.exercises.length > 0) {
      const ok = await confirm({
        title: t('Devam Eden Antrenman Var'),
        message: t('Yeni boş antrenman başlatırsan mevcut taslak silinecek. Devam edilsin mi?'),
        confirmLabel: t('Yeni Başlat'),
        tone: 'danger',
      });
      if (!ok) return;
    }
    const draft: ActiveWorkoutDraft = {
      id: safeUuid(),
      profile_id: activeProfileId,
      routine_id: null,
      title: t('Serbest Antrenman'),
      description: '',
      start_time: new Date().toISOString(),
      exercises: [],
    };
    saveDraft(draft);
    router.push('/workout');
  }

  async function startRoutine(routine: Routine) {
    if (activeDraft && activeDraft.exercises.length > 0) {
      const ok = await confirm({
        title: t('Devam Eden Antrenman Var'),
        message: t('Yeni rutini başlatırsan mevcut taslak silinecek. Devam edilsin mi?'),
        confirmLabel: t('Rutini Başlat'),
        tone: 'danger',
      });
      if (!ok) return;
    }

    setStartingId(routine.id);
    try {
      const exIds = routine.exercises.map((e) => e.exercise_template_id).join(',');
      let previousMap: Record<string, WorkoutSet[]> = {};
      if (exIds) {
        const res = await apiFetch(
          `/api/previous-sets?profileId=${encodeURIComponent(activeProfileId)}&exerciseIds=${encodeURIComponent(exIds)}&routineId=${encodeURIComponent(routine.id)}`,
          { cache: 'no-store' }
        );
        if (res.ok) {
          const data = await res.json();
          previousMap = data.previousSets || {};
        }
      }

      const draft: ActiveWorkoutDraft = {
        id: safeUuid(),
        profile_id: activeProfileId,
        routine_id: routine.id,
        title: routine.title,
        description: routine.notes || '',
        start_time: new Date().toISOString(),
        exercises: routine.exercises.map((ex) => {
          const prevSetsRaw = previousMap[ex.exercise_template_id] || [];
          const alignedPrevSets = alignPreviousSets(ex.sets, prevSetsRaw);
          return {
            draft_key: uid(),
            exercise_template_id: ex.exercise_template_id,
            title: ex.title || t('Egzersiz'),
            type: ex.type || 'weight_reps',
            primary_muscle_group: ex.primary_muscle_group || 'other',
            equipment: ex.equipment || 'other',
            thumbnail_url: ex.thumbnail_url || null,
            notes: ex.notes || '',
            rest_seconds: ex.rest_seconds ?? 60,
            superset_id: ex.superset_id ?? null,
            previous_sets: prevSetsRaw,
            sets: ex.sets.map((s, idx) => {
              const prev = alignedPrevSets[idx];
              const weightVal =
                s.weight_kg !== null
                  ? String(s.weight_kg)
                  : prev?.weight_kg !== null && prev?.weight_kg !== undefined
                    ? String(prev.weight_kg)
                    : '';
              const hasRepRange =
                s.rep_range_start !== null || s.rep_range_end !== null;
              const repsVal = hasRepRange
                ? ''
                : s.reps !== null
                  ? String(s.reps)
                  : prev?.reps !== null && prev?.reps !== undefined
                    ? String(prev.reps)
                    : '';
              const durVal =
                s.duration_seconds !== null
                  ? String(s.duration_seconds)
                  : prev?.duration_seconds !== null && prev?.duration_seconds !== undefined
                    ? String(prev.duration_seconds)
                    : '';
              const distVal =
                s.distance_meters !== null
                  ? String(s.distance_meters)
                  : prev?.distance_meters !== null && prev?.distance_meters !== undefined
                    ? String(prev.distance_meters)
                    : '';

              return {
                draft_key: uid(),
                type: s.type || 'normal',
                weight_kg: weightVal,
                reps: repsVal,
                rep_range_start: s.rep_range_start,
                rep_range_end: s.rep_range_end,
                duration_seconds: durVal,
                distance_meters: distVal,
                rpe: '',
                completed: false,
              };
            }),
          };
        }),
      };

      saveDraft(draft);
      router.push('/workout');
    } catch (err) {
      console.error('Antrenman başlatılamadı:', err);
      toast(t('Antrenman başlatılırken bir hata oluştu. Lütfen tekrar dene.'), 'error');
    } finally {
      setStartingId(null);
    }
  }

  async function handleDeleteRoutine(routine: Routine) {
    const ok = await confirm({
      title: t('Rutini Sil'),
      message: t('"{title}" rutini kalıcı olarak silinsin mi?', { title: routine.title }),
      confirmLabel: t('Sil'),
      tone: 'danger',
    });
    if (!ok) return;
    await apiFetch(`/api/routines/${encodeURIComponent(routine.id)}`, { method: 'DELETE' });
    toast(t('Rutin silindi.'), 'info');
    loadRoutines(activeProfileId);
  }

  async function moveRoutine(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= routines.length) return;
    const next = [...routines];
    [next[idx], next[target]] = [next[target], next[idx]];
    setRoutines(next);

    try {
      await apiFetch('/api/routines/reorder', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profileId: activeProfileId,
          routineIds: next.map((r) => r.id),
        }),
      });
    } catch (err) {
      console.error('Sıralama kaydedilemedi:', err);
      loadRoutines(activeProfileId);
    }
  }

  return (
    <div className="px-4 pt-4 space-y-5">
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-text">
            <Dumbbell className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-fg">{t('Antrenman')}</h1>
            <p className="text-xs text-muted">{t('Rutin seç veya boş antrenman başlat')}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setProfileTheme(theme === 'dark' ? 'light' : 'dark')}
            className="rounded-full border border-line bg-card p-2 text-fg-secondary hover:text-fg"
            title={theme === 'dark' ? t('Açık Temaya Geç') : t('Koyu Temaya Geç')}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-slate-700" />}
          </button>

          {loadingProfiles ? (
            <ProfilePillSkeleton />
          ) : activeProfile ? (
            <div
              className="max-w-24 truncate rounded-full border border-line bg-card px-3 py-1.5 text-xs font-semibold text-fg"
              title={displayName(activeProfile.name)}
              aria-label={t('Aktif profil: {name}', { name: displayName(activeProfile.name) })}
            >
              {displayName(activeProfile.name)}
            </div>
          ) : null}
        </div>
      </header>

      {activeDraft && (
        <div className="fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 mx-auto max-w-lg rounded-2xl border border-accent/40 bg-card p-4 shadow-xl">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-wider text-accent-text">
                {t('Devam Eden Antrenman')}
              </div>
              <div className="truncate text-sm font-bold text-fg">{activeDraft.title}</div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  const ok = await confirm({
                    title: t('Taslağı İptal Et'),
                    message: t('Devam eden antrenman taslağı silinsin mi?'),
                    confirmLabel: t('İptal Et'),
                    tone: 'danger',
                  });
                  if (ok) {
                    saveDraft(null);
                    toast(t('Antrenman taslağı iptal edildi.'), 'info');
                  }
                }}
                className="rounded-xl border border-line bg-card px-2.5 py-2 text-xs font-semibold text-fg-secondary"
              >
                {t('İptal')}
              </button>
              <Link
                href="/workout"
                className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-bold text-white"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                {t('Devam Et')}
              </Link>
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={startEmptyWorkout}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-line bg-card py-3.5 text-sm font-bold text-accent-text shadow-xs transition-colors hover:border-accent/50 active:scale-[0.99]"
      >
        <Zap className="h-4 w-4" />
        {t('Boş Antrenman Başlat')}
      </button>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          {loadingProfiles || loadedProfileId !== activeProfileId ? (
            <Skeleton className="h-4 w-28" />
          ) : (
            <h2 className="text-sm font-bold uppercase tracking-wider text-fg-secondary">
              {t('Rutinlerim ({n})', { n: routines.length })}
            </h2>
          )}
          <div className="flex items-center gap-1.5">
            {routines.length > 1 && (
              <button
                type="button"
                onClick={() => setReordering((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                  reordering
                    ? 'bg-accent text-white'
                    : 'bg-subtle text-fg-secondary hover:text-fg'
                }`}
              >
                <ArrowUpDown className="h-3.5 w-3.5" />
                {reordering ? t('Bitti') : t('Sırala')}
              </button>
            )}
            <Link
              href="/routines/new"
              className="inline-flex items-center gap-1 rounded-xl bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent-text"
            >
              <Plus className="h-4 w-4" />
              {t('Yeni Rutin')}
            </Link>
          </div>
        </div>

        {loadingProfiles || loadedProfileId !== activeProfileId || (loading && routines.length === 0) ? (
          <RoutineListSkeleton />
        ) : routines.length === 0 ? (
          <div className="rounded-2xl border border-line bg-card p-8 text-center space-y-2">
            <Dumbbell className="mx-auto h-8 w-8 text-muted" />
            <div className="text-sm font-semibold text-fg-secondary">{t('Henüz rutin yok')}</div>
            <p className="text-xs text-muted">
              {t('Yeni Rutin butonuna basarak ilk programını oluşturabilirsin.')}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {!routines.some((r) => r.weekdays.includes(weekday)) && routines.some((r) => r.weekdays.length > 0) && (
              <div className="flex items-center gap-2.5 rounded-2xl border border-line bg-card px-4 py-3 text-xs text-fg-secondary shadow-xs">
                <Moon className="h-4 w-4 shrink-0 text-emerald-500" />
                <span>
                  {t('Bugün {day}: planlı antrenman yok, dinlenme günü.', { day: t(WEEKDAY_NAMES[weekday]) })}
                </span>
              </div>
            )}
            {(reordering ? routines : todayFirst(routines, weekday)).map((r) => {
              const rIdx = routines.indexOf(r);
              const totalSets = r.exercises.reduce((acc, e) => acc + e.sets.length, 0);
              const isToday = r.weekdays.includes(weekday);
              return (
                <div
                  key={r.id}
                  className={`rounded-2xl border bg-card p-4 space-y-3 shadow-xs ${
                    isToday ? 'border-accent ring-2 ring-accent/25' : 'border-line'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSummaryRoutine(r)}
                      className="min-w-0 flex-1 text-left"
                    >
                      {isToday && (
                        <span className="mb-1 inline-block rounded-md bg-accent px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                          {t('Bugün')}
                        </span>
                      )}
                      <h3 className="text-base font-bold text-fg leading-snug hover:text-accent-text transition-colors">
                        {r.title}
                      </h3>
                      <div className="mt-0.5 text-xs text-muted">
                        {t('{n} hareket • {sets} set', { n: r.exercises.length, sets: totalSets })}
                      </div>
                    </button>
                    <div className="flex shrink-0 items-center gap-1">
                      {reordering ? (
                        <>
                          <button
                            type="button"
                            disabled={rIdx === 0}
                            onClick={() => moveRoutine(rIdx, -1)}
                            className="rounded-xl bg-subtle p-2 text-fg disabled:opacity-30"
                            title={t('Yukarı Taşı')}
                          >
                            <ArrowUp className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={rIdx === routines.length - 1}
                            onClick={() => moveRoutine(rIdx, 1)}
                            className="rounded-xl bg-subtle p-2 text-fg disabled:opacity-30"
                            title={t('Aşağı Taşı')}
                          >
                            <ArrowDown className="h-4 w-4" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setSummaryRoutine(r)}
                            className="rounded-xl bg-subtle p-2 text-accent-text hover:opacity-90"
                            title={t('Rutin Özeti & Isı Haritası')}
                          >
                            <Activity className="h-4 w-4" />
                          </button>
                          <Link
                            href={`/routines/edit?id=${encodeURIComponent(r.id)}`}
                            className="rounded-xl bg-subtle p-2 text-fg-secondary hover:text-fg"
                            title={t('Düzenle')}
                          >
                            <Edit3 className="h-4 w-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDeleteRoutine(r)}
                            className="rounded-xl bg-subtle p-2 text-muted hover:text-red-500"
                            title={t('Sil')}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {r.exercises.length > 0 && (
                    <div className="space-y-1 text-xs text-muted">
                      {r.exercises.slice(0, 4).map((ex, i) => (
                        <div key={i} className="flex items-center justify-between gap-2 truncate">
                          <span className="truncate">
                            {ex.sets.length}× {ex.title}
                          </span>
                          {ex.sets[0]?.weight_kg ? (
                            <span className="shrink-0 opacity-80">
                              {ex.sets[0].weight_kg} kg
                            </span>
                          ) : null}
                        </div>
                      ))}
                      {r.exercises.length > 4 && (
                        <div className="text-[11px] opacity-75">
                          {t('+{n} hareket daha...', { n: r.exercises.length - 4 })}
                        </div>
                      )}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={startingId === r.id}
                    onClick={() => startRoutine(r)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent py-3 text-sm font-bold text-white transition-transform active:scale-[0.99] disabled:opacity-60"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    {startingId === r.id ? t('Hazırlanıyor...') : t('Antrenmanı Başlat')}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {summaryRoutine && (
        <ViewportPortal
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center"
          onClick={() => setSummaryRoutine(null)}
          onBackClose={() => setSummaryRoutine(null)}
        >
          <div
            className="max-h-[90%] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-line bg-app p-4 space-y-4 sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="truncate text-base font-extrabold text-fg">
                {summaryRoutine.title}
              </h2>
              <button
                type="button"
                onClick={() => setSummaryRoutine(null)}
                className="rounded-full bg-subtle p-2 text-fg-secondary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <RoutineHeatmapCard exercises={summaryRoutine.exercises} />

            {summaryRoutine.exercises.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-muted px-1">
                  {t('Hareketler & Plaka Dizilimi')}
                </div>
                <div className="space-y-2">
                  {summaryRoutine.exercises.map((ex, i) => {
                    const mode = getSetMetricsMode(ex.type);
                    const weights = ex.sets
                      .map((s) => s.weight_kg)
                      .filter((w): w is number => w !== null && w > 0);
                    return (
                      <div
                        key={ex.id ?? i}
                        className="rounded-2xl border border-line bg-card p-3 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="truncate font-bold text-fg">
                            {ex.sets.length}× {ex.title}
                          </span>
                          {weights.length > 0 && (
                            <span className="shrink-0 font-semibold text-accent-text">
                              {formatKg(Math.max(...weights))} kg
                            </span>
                          )}
                        </div>
                        {mode === 'weight_reps' && weights.length > 0 && (
                          <ExercisePlateStrip
                            compact
                            title={ex.title || ''}
                            notes={ex.notes}
                            equipment={ex.equipment}
                            weights={weights}
                            onOpenCalculator={(w, b) => {
                              setPlateCalcWeight(w);
                              setPlateCalcBarId(b);
                              setPlateCalcOpen(true);
                            }}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <Link
                href={`/routines/edit?id=${encodeURIComponent(summaryRoutine.id)}`}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-line bg-card py-3 text-xs font-bold text-fg"
              >
                <Edit3 className="h-4 w-4" />
                {t('Düzenle')}
              </Link>
              <button
                type="button"
                onClick={() => {
                  const target = summaryRoutine;
                  setSummaryRoutine(null);
                  startRoutine(target);
                }}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-accent py-3 text-xs font-bold text-white"
              >
                <Play className="h-4 w-4 fill-current" />
                {t('Antrenmanı Başlat')}
              </button>
            </div>
          </div>
        </ViewportPortal>
      )}

      <PlateCalculatorModal
        open={plateCalcOpen}
        initialWeight={plateCalcWeight}
        initialBarId={plateCalcBarId}
        onClose={() => setPlateCalcOpen(false)}
      />
    </div>
  );
}
