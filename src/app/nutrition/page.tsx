'use client';

import { useState } from 'react';
import { BarChart3, BookOpen, Scale, SlidersHorizontal, Utensils } from 'lucide-react';
import { useProfile } from '@/components/ProfileProvider';
import { useDialog } from '@/components/DialogProvider';
import { DEFAULT_NUTRITION_GOALS } from '@/lib/nutrition';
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
    profiles,
    activeProfileId,
    activeProfile,
    setActiveProfileId,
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
    toast('Beslenme ve kilo hedefleri güncellendi.', 'success');
  }

  return (
    <main className="px-4 pt-4 pb-6 space-y-4">
      {/* Header */}
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-accent-text">
            <Utensils className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-fg">Beslenme & Kilo</h1>
            <p className="text-[11px] text-muted">Günlük kalori, makro, su ve tartı takibi</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {loadingProfiles ? (
            <ProfilePillSkeleton />
          ) : (
            profiles.length > 1 && (
              <select
                value={activeProfileId}
                onChange={(e) => setActiveProfileId(e.target.value)}
                className="rounded-xl border border-line bg-card px-2.5 py-1.5 text-xs font-medium text-fg"
                aria-label="Aktif profil"
              >
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            )
          )}
          <button
            type="button"
            onClick={() => setGoalsOpen(true)}
            disabled={loadingProfiles || !activeProfile}
            className="rounded-xl border border-line bg-card p-2 text-fg-secondary hover:border-strong hover:text-fg disabled:opacity-50"
            aria-label="Beslenme hedefleri"
            title="Hedefler & TDEE Hesaplayıcı"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>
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
          Günlük
        </button>
        <button
          type="button"
          onClick={() => setTab('weight')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2 font-semibold transition-colors ${
            tab === 'weight' ? 'bg-accent text-white' : 'text-muted hover:text-fg'
          }`}
        >
          <Scale className="h-3.5 w-3.5" />
          Kilo
        </button>
        <button
          type="button"
          onClick={() => setTab('report')}
          className={`flex items-center justify-center gap-1 rounded-xl py-2 font-semibold transition-colors ${
            tab === 'report' ? 'bg-accent text-white' : 'text-muted hover:text-fg'
          }`}
        >
          <BarChart3 className="h-3.5 w-3.5" />
          Rapor
        </button>
        <button
          type="button"
          onClick={() => setTab('foods')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2 font-semibold transition-colors ${
            tab === 'foods' ? 'bg-accent text-white' : 'text-muted hover:text-fg'
          }`}
        >
          <BookOpen className="h-3.5 w-3.5" />
          Besinler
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
