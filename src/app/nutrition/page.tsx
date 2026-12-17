'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { BarChart3, BookOpen, Scale, SlidersHorizontal, Utensils } from 'lucide-react';
import { useProfile } from '@/components/ProfileProvider';
import { useDialog } from '@/components/DialogProvider';
import { DEFAULT_NUTRITION_GOALS, getLocalDateKey, parseLocalDateKey } from '@/lib/nutrition';
import { waitForModalHistoryToSettle } from '@/lib/use-modal-back-close';
import { t } from '@/lib/i18n';
import { displayName } from '@/lib/labels';
import { DailyNutritionTab } from '@/components/nutrition/DailyNutritionTab';
import { WeightTrackerTab } from '@/components/nutrition/WeightTrackerTab';
import { FoodsLibraryTab } from '@/components/nutrition/FoodsLibraryTab';
import {
  NutritionReportSkeleton,
  NutritionReportTab,
} from '@/components/nutrition/NutritionReportTab';
import { NutritionGoalsModal } from '@/components/nutrition/NutritionGoalsModal';
import {
  DailyNutritionSkeleton,
  FoodsListSkeleton,
  ProfilePillSkeleton,
  WeightTrackerSkeleton,
} from '@/components/Skeleton';
import type { NutritionGoals } from '@/lib/types';

const TAB_KEYS = ['daily', 'weight', 'report', 'foods'] as const;
type NutritionTabKey = (typeof TAB_KEYS)[number];

function parseTabParam(value: string | null): NutritionTabKey {
  return TAB_KEYS.find((key) => key === value) ?? 'daily';
}

function parseDateParam(value: string | null): string | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  // Rejects impossible dates such as 2026-02-31, which Date would roll over.
  return getLocalDateKey(parseLocalDateKey(value)) === value ? value : null;
}

export default function NutritionPage() {
  return (
    <Suspense
      fallback={
        <main className="px-4 pt-4 pb-6">
          <DailyNutritionSkeleton />
        </main>
      }
    >
      <NutritionPageContent />
    </Suspense>
  );
}

function NutritionPageContent() {
  const {
    activeProfileId,
    activeProfile,
    setProfileNutritionGoals,
    loadingProfiles,
  } = useProfile();
  const { toast } = useDialog();

  const searchParams = useSearchParams();
  const [tab, setTab] = useState<NutritionTabKey>(() => parseTabParam(searchParams.get('tab')));
  const [dateKey, setDateKey] = useState(() => parseDateParam(searchParams.get('date')) ?? getLocalDateKey());

  // Tab and day live in the URL so Back from another page lands on the same view. router.replace would
  // drop the history entry an open modal pushed for Back, hence the native replaceState.
  useEffect(() => {
    const pathname = window.location.pathname;
    const params = new URLSearchParams(window.location.search);
    if (tab === 'daily') params.delete('tab');
    else params.set('tab', tab);
    if (dateKey === getLocalDateKey()) params.delete('date');
    else params.set('date', dateKey);
    const query = params.toString();
    const url = query ? `${pathname}?${query}` : pathname;
    if (url === `${pathname}${window.location.search}`) return;

    let cancelled = false;
    // A modal closing in this same commit (e.g. the calendar) pops its history entry right after;
    // writing before that pop would put the new URL on the entry that is about to be discarded.
    void waitForModalHistoryToSettle().then(() => {
      if (cancelled || window.location.pathname !== pathname) return;
      // Without __NA, Next's patched replaceState re-adds its internals and updates useSearchParams.
      const state = { ...((window.history.state ?? {}) as Record<string, unknown>) };
      delete state.__NA;
      window.history.replaceState(state, '', url);
    });
    return () => {
      cancelled = true;
    };
  }, [tab, dateKey]);
  const [goalsOpen, setGoalsOpen] = useState(false);
  const [goalsVersion, setGoalsVersion] = useState(0);
  const [latestWeightKg, setLatestWeightKg] = useState<number | null>(null);

  const goals = activeProfile?.nutrition_goals ?? DEFAULT_NUTRITION_GOALS;

  async function handleSaveGoals(nextGoals: NutritionGoals) {
    await setProfileNutritionGoals(nextGoals);
    setGoalsVersion((v) => v + 1);
    toast(t('Beslenme ve kilo hedefleri güncellendi.'), 'success');
  }

  return (
    <main className="px-4 pt-4 pb-6 space-y-4">
      {/* Header */}
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-text">
            <Utensils className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-fg">{t('Beslenme & Kilo')}</h1>
            <p className="text-xs text-muted">{t('Günlük kalori, makro, su ve tartı takibi')}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setGoalsOpen(true)}
            disabled={loadingProfiles || !activeProfile}
            className="rounded-full border border-line bg-card p-2 text-fg-secondary hover:border-strong hover:text-fg disabled:opacity-50"
            aria-label={t('Beslenme hedefleri')}
            title={t('Hedefler & TDEE Hesaplayıcı')}
          >
            <SlidersHorizontal className="h-4 w-4" />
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

      {/* Top 4-Tab Switcher */}
      <div className="grid grid-cols-4 gap-1 rounded-2xl border border-line bg-card p-1 text-xs">
        <button
          type="button"
          onClick={() => setTab('daily')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2 font-semibold transition-colors ${
            tab === 'daily' ? 'bg-accent text-white' : 'text-muted hover:text-fg'
          }`}
        >
          <Utensils className="h-3.5 w-3.5" />
          {t('Günlük')}
        </button>
        <button
          type="button"
          onClick={() => setTab('weight')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2 font-semibold transition-colors ${
            tab === 'weight' ? 'bg-accent text-white' : 'text-muted hover:text-fg'
          }`}
        >
          <Scale className="h-3.5 w-3.5" />
          {t('Kilo')}
        </button>
        <button
          type="button"
          onClick={() => setTab('report')}
          className={`flex items-center justify-center gap-1 rounded-xl py-2 font-semibold transition-colors ${
            tab === 'report' ? 'bg-accent text-white' : 'text-muted hover:text-fg'
          }`}
        >
          <BarChart3 className="h-3.5 w-3.5" />
          {t('Rapor')}
        </button>
        <button
          type="button"
          onClick={() => setTab('foods')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2 font-semibold transition-colors ${
            tab === 'foods' ? 'bg-accent text-white' : 'text-muted hover:text-fg'
          }`}
        >
          <BookOpen className="h-3.5 w-3.5" />
          {t('Besinler')}
        </button>
      </div>

      {/* Tab Content */}
      {loadingProfiles || !activeProfileId ? (
        tab === 'daily' ? (
          <DailyNutritionSkeleton />
        ) : tab === 'weight' ? (
          <WeightTrackerSkeleton />
        ) : tab === 'report' ? (
          <NutritionReportSkeleton />
        ) : (
          <FoodsListSkeleton />
        )
      ) : (
        <>
          {tab === 'daily' && (
            <DailyNutritionTab
              profileId={activeProfileId}
              goalsVersion={goalsVersion}
              onOpenGoals={() => setGoalsOpen(true)}
              dateKey={dateKey}
              onDateKeyChange={setDateKey}
            />
          )}
          {tab === 'weight' && (
            <WeightTrackerTab
              profileId={activeProfileId}
              goals={goals}
              goalsVersion={goalsVersion}
              onOpenGoals={() => setGoalsOpen(true)}
              onLatestWeightChange={setLatestWeightKg}
            />
          )}
          {tab === 'report' && (
            <NutritionReportTab profileId={activeProfileId} goalsVersion={goalsVersion} />
          )}
          {tab === 'foods' && <FoodsLibraryTab />}
        </>
      )}

      <NutritionGoalsModal
        open={goalsOpen}
        goals={goals}
        latestWeightKg={latestWeightKg}
        onClose={() => setGoalsOpen(false)}
        onSave={handleSaveGoals}
      />
    </main>
  );
}
