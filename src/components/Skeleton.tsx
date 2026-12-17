'use client';

import { t } from '@/lib/i18n';

export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-xl bg-subtle ${className}`}
    />
  );
}

export function ProfilePillSkeleton() {
  return <Skeleton className="h-8 w-28 rounded-full" />;
}

export function RoutineListSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label={t('Rutinler yükleniyor')}>
      {[0, 1, 2].map((i) => (
        <div key={i} className="rounded-2xl border border-line bg-card p-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-2 flex-1">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-3 w-56" />
            </div>
            <Skeleton className="h-9 w-20 rounded-xl" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-6 w-24 rounded-lg" />
            <Skeleton className="h-6 w-28 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function HistoryListSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label={t('Geçmiş yükleniyor')}>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="rounded-2xl border border-line bg-card p-4 space-y-3">
          <div className="space-y-1.5">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-3 w-32" />
          </div>
          <div className="flex gap-3">
            <Skeleton className="h-3.5 w-16" />
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-3.5 w-16" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ExerciseListSkeleton() {
  return (
    <div className="space-y-2" aria-busy="true" aria-label={t('Hareketler yükleniyor')}>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div
          key={i}
          className="flex items-center gap-3 rounded-2xl border border-line bg-card p-2.5"
        >
          <Skeleton className="h-12 w-12 shrink-0 rounded-xl" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-44" />
            <Skeleton className="h-3 w-32" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function DailyNutritionSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label={t('Beslenme günlüğü yükleniyor')}>
      <div className="flex items-center justify-between rounded-2xl border border-line bg-card px-3 py-2.5">
        <Skeleton className="h-7 w-7 rounded-xl" />
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-7 w-7 rounded-xl" />
      </div>

      <div className="rounded-2xl border border-line bg-card p-4 space-y-4">
        <div className="flex items-center gap-4">
          <Skeleton className="h-24 w-24 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2.5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-6 w-36" />
            <Skeleton className="h-5 w-28 rounded-md" />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded-xl border border-line bg-subtle/40 p-2 space-y-2">
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-1.5 w-full rounded-full" />
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-card p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-24" />
        </div>
        <Skeleton className="h-2 w-full rounded-full" />
        <div className="grid grid-cols-4 gap-1.5">
          <Skeleton className="h-8" />
          <Skeleton className="h-8" />
          <Skeleton className="h-8" />
          <Skeleton className="h-8" />
        </div>
      </div>

      <div className="space-y-3">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="flex items-center justify-between rounded-2xl border border-line bg-card px-3.5 py-3"
          >
            <div className="flex items-center gap-2.5">
              <Skeleton className="h-7 w-7 rounded-lg" />
              <Skeleton className="h-4 w-24" />
            </div>
            <Skeleton className="h-7 w-16 rounded-xl" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function WeightTrackerSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label={t('Kilo takibi yükleniyor')}>
      <div className="rounded-2xl border border-line bg-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-6 w-28 rounded-lg" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-11 flex-1" />
          <Skeleton className="h-11 w-24" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-2xl border border-line bg-card p-3 space-y-2">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-6 w-24" />
            <Skeleton className="h-3 w-28" />
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-line bg-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-6 w-28 rounded-lg" />
        </div>
        <Skeleton className="h-40 w-full" />
      </div>

      <div className="rounded-2xl border border-line bg-card p-4 space-y-2.5">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    </div>
  );
}

export function FoodsListSkeleton() {
  return (
    <div className="space-y-1.5" aria-busy="true" aria-label={t('Besinler yükleniyor')}>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div
          key={i}
          className="flex items-center justify-between gap-2 rounded-2xl border border-line bg-card px-3.5 py-3"
        >
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-4 w-44" />
            <Skeleton className="h-3 w-52" />
          </div>
          <Skeleton className="h-6 w-14 rounded-lg" />
        </div>
      ))}
    </div>
  );
}

export function ProfileStatsSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label={t('İstatistikler yükleniyor')}>
      <div className="rounded-2xl border border-line bg-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-6 w-32 rounded-lg" />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
        </div>
        <Skeleton className="h-36 w-full" />
      </div>
      <div className="rounded-2xl border border-line bg-card p-4 space-y-3">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-44 w-full" />
      </div>
    </div>
  );
}

export function ProfilePageSkeleton() {
  return (
    <div className="px-4 pt-4 space-y-5" aria-busy="true" aria-label={t('Profil yükleniyor')}>
      <div>
        <Skeleton className="h-6 w-36" />
        <Skeleton className="mt-1.5 h-3 w-64" />
      </div>
      <div className="rounded-2xl border border-line bg-card p-4 space-y-3">
        <Skeleton className="h-3 w-20" />
        <div className="grid grid-cols-2 gap-2">
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
        </div>
      </div>
      <ProfileStatsSkeleton />
      <div className="rounded-2xl border border-line bg-card p-4 space-y-3">
        <Skeleton className="h-4 w-44" />
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-14 w-full" />
      </div>
    </div>
  );
}
