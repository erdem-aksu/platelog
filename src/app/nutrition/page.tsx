'use client';

import { useState } from 'react';
import { BarChart3, BookOpen, Scale, SlidersHorizontal, Utensils } from 'lucide-react';
import { useProfile } from '@/components/ProfileProvider';
import { useDialog } from '@/components/DialogProvider';
import { DEFAULT_NUTRITION_GOALS } from '@/lib/nutrition';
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

type NutritionTabKey = 'daily' | 'weight' | 'report' | 'foods';

export default function NutritionPage() {
  const {
    activeProfileId,
    activeProfile,
    setProfileNutritionGoals,
    loadingProfiles,
  } = useProfile();
  const { toast } = useDialog();

  const [tab, setTab] = useState<NutritionTabKey>('daily');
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
