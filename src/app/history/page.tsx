'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Calendar, Clock, Dumbbell, Flame, History, Weight } from 'lucide-react';
import { useProfile } from '@/components/ProfileProvider';
import { HistoryListSkeleton, Skeleton } from '@/components/Skeleton';
import { displayName, formatKg, formatDateTime, formatWorkoutDuration } from '@/lib/labels';
import type { Workout } from '@/lib/types';
import { apiFetch } from '@/lib/api-client';
import { localeTag, t } from '@/lib/i18n';
import { groupWorkoutsByWeek } from '@/lib/history-weeks';
import { workoutVolumeKg } from '@/lib/workout-compare';

export default function HistoryPage() {
  const { activeProfileId, activeProfile, loadingProfiles } = useProfile();
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loadedProfileId, setLoadedProfileId] = useState<string>('');
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const loadInitial = useCallback(async (pid: string) => {
    setLoading(true);
    try {
      const res = await apiFetch(`/api/workouts?profileId=${encodeURIComponent(pid)}&limit=20&offset=0`, {
        cache: 'no-store',
      });
      const data = await res.json();
      setWorkouts(data.workouts || []);
      setTotal(data.total || 0);
      setLoadedProfileId(pid);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeProfileId && activeProfileId !== loadedProfileId) {
      setWorkouts([]);
      setLoading(true);
    }
  }, [activeProfileId, loadedProfileId]);

  useEffect(() => {
    if (!loadingProfiles && activeProfileId) {
      loadInitial(activeProfileId);
    }
  }, [activeProfileId, loadingProfiles, loadInitial]);

  useEffect(() => {
    const refreshOnVisible = () => {
      if (document.visibilityState === 'visible' && activeProfileId) {
        loadInitial(activeProfileId);
      }
    };
    window.addEventListener('focus', refreshOnVisible);
    document.addEventListener('visibilitychange', refreshOnVisible);
    return () => {
      window.removeEventListener('focus', refreshOnVisible);
      document.removeEventListener('visibilitychange', refreshOnVisible);
    };
  }, [activeProfileId, loadInitial]);

  async function loadMore() {
    setLoadingMore(true);
    try {
      const res = await apiFetch(
        `/api/workouts?profileId=${encodeURIComponent(activeProfileId)}&limit=20&offset=${workouts.length}`,
        { cache: 'no-store' }
      );
      const data = await res.json();
      setWorkouts((prev) => [...prev, ...(data.workouts || [])]);
      setTotal(data.total || 0);
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <div className="px-4 pt-4 space-y-4">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-text">
            <History className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-fg">{t('Geçmiş')}</h1>
            {loadingProfiles || loadedProfileId !== activeProfileId ? (
              <Skeleton className="mt-1 h-3.5 w-36" />
            ) : (
              <p className="text-xs text-muted">
                {t('{name} • Toplam {total} antrenman', {
                  name: activeProfile?.name ? displayName(activeProfile.name) : t('Profil'),
                  total,
                })}
              </p>
            )}
          </div>
        </div>
      </header>

      {loadingProfiles || loadedProfileId !== activeProfileId || (loading && workouts.length === 0) ? (
        <HistoryListSkeleton />
      ) : workouts.length === 0 ? (
        <div className="rounded-2xl border border-line bg-card p-8 text-center space-y-2">
          <Calendar className="mx-auto h-8 w-8 text-muted" />
          <div className="text-sm font-semibold text-fg-secondary">{t('Henüz antrenman kaydı yok')}</div>
        </div>
      ) : (
        <div className="space-y-3">
          {groupWorkoutsByWeek(workouts).map((week) => (
            <section key={week.weekStart} className="space-y-3">
              <div className="sticky top-0 z-10 -mx-4 flex items-baseline justify-between gap-2 bg-app/95 px-4 py-2">
                <h2 className="shrink-0 text-xs font-extrabold text-fg">{week.label}</h2>
                <span className="truncate text-[11px] text-muted">
                  {t('{n} antrenman', { n: week.workouts.length })}
                  {week.volumeKg > 0 && ` • ${Math.round(week.volumeKg).toLocaleString(localeTag())} kg`}
                </span>
              </div>
              {week.workouts.map((w) => {
            const volume = workoutVolumeKg(w);
            const setCount = w.exercises.reduce((acc, e) => acc + e.sets.length, 0);
            return (
              <Link
                key={w.id}
                href={`/history/detail?id=${encodeURIComponent(w.id)}`}
                className="block rounded-2xl border border-line bg-card p-4 space-y-2.5 shadow-xs transition-colors hover:border-strong"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="truncate text-base font-bold text-fg">{w.title}</h2>
                    <div className="mt-0.5 text-xs text-muted">
                      {formatDateTime(w.start_time)}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-fg-secondary">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-accent-text" />
                    {formatWorkoutDuration(w.start_time, w.end_time)}
                  </span>
                  {volume > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <Weight className="h-3.5 w-3.5 text-emerald-500" />
                      {formatKg(volume)} kg
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <Dumbbell className="h-3.5 w-3.5 text-muted" />
                    {t('{n} set', { n: setCount })}
                  </span>
                  {w.calories_burned !== null && w.calories_burned !== undefined && w.calories_burned > 0 && (
                    <span className="inline-flex items-center gap-1 font-medium text-orange-500">
                      <Flame className="h-3.5 w-3.5" />
                      {w.calories_burned} kcal
                    </span>
                  )}
                </div>

                <div className="space-y-1 border-t border-line pt-2 text-xs text-muted">
                  {w.exercises.slice(0, 4).map((ex, i) => (
                    <div key={i} className="truncate">
                      {ex.sets.length}× {ex.title}
                    </div>
                  ))}
                  {w.exercises.length > 4 && (
                    <div className="text-[11px] opacity-75">
                      {t('+{n} hareket daha', { n: w.exercises.length - 4 })}
                    </div>
                  )}
                </div>
              </Link>
            );
          })}
            </section>
          ))}

          {workouts.length < total && (
            <button
              type="button"
              disabled={loadingMore}
              onClick={loadMore}
              className="w-full rounded-2xl border border-line bg-card py-3 text-xs font-bold text-accent-text"
            >
              {loadingMore
                ? t('Yükleniyor...')
                : t('Daha Fazla Göster ({shown}/{total})', { shown: workouts.length, total })}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
