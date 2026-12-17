'use client';

import { useEffect, useMemo, useState } from 'react';
import { Calculator, Target, X } from 'lucide-react';
import { ViewportPortal } from '@/components/ViewportPortal';
import {
  ACTIVITY_LABELS,
  DAILY_MOVEMENT_LABELS,
  GOAL_MODE_LABELS,
  calculateTdeeSuggestion,
  normalizeNutritionGoals,
} from '@/lib/nutrition';
import { t } from '@/lib/i18n';
import type {
  ActivityLevel,
  BiologicalSex,
  DailyMovementLevel,
  GoalMode,
  NutritionGoals,
} from '@/lib/types';

interface NutritionGoalsModalProps {
  open: boolean;
  goals: NutritionGoals;
  latestWeightKg: number | null;
  onClose: () => void;
  onSave: (nextGoals: NutritionGoals) => Promise<void>;
}

export function NutritionGoalsModal({
  open,
  goals,
  latestWeightKg,
  onClose,
  onSave,
}: NutritionGoalsModalProps) {
  const [calorieTarget, setCalorieTarget] = useState(String(goals.calorie_target));
  const [proteinG, setProteinG] = useState(String(goals.protein_g));
  const [carbsG, setCarbsG] = useState(String(goals.carbs_g));
  const [fatG, setFatG] = useState(String(goals.fat_g));
  const [waterMl, setWaterMl] = useState(String(goals.water_ml));
  const [targetWeightKg, setTargetWeightKg] = useState(
    goals.target_weight_kg !== null ? String(goals.target_weight_kg) : ''
  );

  const [calcWeight, setCalcWeight] = useState(String(latestWeightKg ?? 78));
  const [heightCm, setHeightCm] = useState(String(goals.height_cm ?? 178));
  const [birthYear, setBirthYear] = useState(String(goals.birth_year ?? 1995));
  const [sex, setSex] = useState<BiologicalSex>(goals.sex);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(goals.activity_level);
  const [dailyMovementLevel, setDailyMovementLevel] = useState<DailyMovementLevel>(
    goals.daily_movement_level
  );
  const [goalMode, setGoalMode] = useState<GoalMode>(goals.goal_mode);
  const [tdeeInfo, setTdeeInfo] = useState<{ bmr: number; tdee: number } | null>(null);
  const [macroMode, setMacroMode] = useState<'grams' | 'percent'>('grams');
  const [proteinPct, setProteinPct] = useState('30');
  const [carbsPct, setCarbsPct] = useState('40');
  const [fatPct, setFatPct] = useState('30');
  const [saving, setSaving] = useState(false);

  function syncPercentagesFromGrams(pVal: number, cVal: number, fVal: number) {
    const total = Math.max(1, pVal * 4 + cVal * 4 + fVal * 9);
    const pShare = Math.round(((pVal * 4) / total) * 100);
    const cShare = Math.round(((cVal * 4) / total) * 100);
    const fShare = Math.max(0, 100 - pShare - cShare);
    setProteinPct(String(pShare));
    setCarbsPct(String(cShare));
    setFatPct(String(fShare));
  }

  function applyGramsFromPercentages(kcalVal: number, pPct: number, cPct: number, fPct: number) {
    const safeKcal = Math.max(0, Number.isFinite(kcalVal) ? kcalVal : 0);
    setProteinG(String(Math.max(0, Math.round((safeKcal * (pPct / 100)) / 4))));
    setCarbsG(String(Math.max(0, Math.round((safeKcal * (cPct / 100)) / 4))));
    setFatG(String(Math.max(0, Math.round((safeKcal * (fPct / 100)) / 9))));
  }

  useEffect(() => {
    if (!open) return;
    setCalorieTarget(String(goals.calorie_target));
    setProteinG(String(goals.protein_g));
    setCarbsG(String(goals.carbs_g));
    setFatG(String(goals.fat_g));
    setWaterMl(String(goals.water_ml));
    setTargetWeightKg(goals.target_weight_kg !== null ? String(goals.target_weight_kg) : '');
    setCalcWeight(String(latestWeightKg ?? 78));
    setHeightCm(String(goals.height_cm ?? 178));
    setBirthYear(String(goals.birth_year ?? 1995));
    setSex(goals.sex);
    setActivityLevel(goals.activity_level);
    setDailyMovementLevel(goals.daily_movement_level);
    setGoalMode(goals.goal_mode);
    setTdeeInfo(null);
    syncPercentagesFromGrams(goals.protein_g, goals.carbs_g, goals.fat_g);
  }, [open, goals, latestWeightKg]);

  const macroKcalSum = useMemo(() => {
    const p = Number(proteinG) || 0;
    const c = Number(carbsG) || 0;
    const f = Number(fatG) || 0;
    return Math.round(p * 4 + c * 4 + f * 9);
  }, [proteinG, carbsG, fatG]);

  const pctTotal = useMemo(() => {
    return (Number(proteinPct) || 0) + (Number(carbsPct) || 0) + (Number(fatPct) || 0);
  }, [proteinPct, carbsPct, fatPct]);

  const liveGramShares = useMemo(() => {
    const p = (Number(proteinG) || 0) * 4;
    const c = (Number(carbsG) || 0) * 4;
    const f = (Number(fatG) || 0) * 9;
    const tot = Math.max(1, p + c + f);
    return {
      protein: Math.round((p / tot) * 100),
      carbs: Math.round((c / tot) * 100),
      fat: Math.round((f / tot) * 100),
    };
  }, [proteinG, carbsG, fatG]);

  if (!open) return null;

  function applyTdeeCalculation() {
    const nowYear = new Date().getFullYear();
    const age = Math.max(14, Math.min(95, nowYear - (Number(birthYear) || 1995)));
    const result = calculateTdeeSuggestion({
      weight_kg: Number(calcWeight) || 78,
      height_cm: Number(heightCm) || 178,
      age,
      sex,
      activity_level: activityLevel,
      goal_mode: goalMode,
    });
    setCalorieTarget(String(result.calorie_target));
    setProteinG(String(result.protein_g));
    setCarbsG(String(result.carbs_g));
    setFatG(String(result.fat_g));
    syncPercentagesFromGrams(result.protein_g, result.carbs_g, result.fat_g);
    setTdeeInfo({ bmr: result.bmr, tdee: result.tdee });
  }

  function handleMacroModeSwitch(nextMode: 'grams' | 'percent') {
    if (nextMode === macroMode) return;
    if (nextMode === 'percent') {
      syncPercentagesFromGrams(Number(proteinG) || 0, Number(carbsG) || 0, Number(fatG) || 0);
    }
    setMacroMode(nextMode);
  }

  function handleCalorieChange(nextStr: string) {
    setCalorieTarget(nextStr);
    if (macroMode === 'percent') {
      applyGramsFromPercentages(
        Number(nextStr) || 0,
        Number(proteinPct) || 0,
        Number(carbsPct) || 0,
        Number(fatPct) || 0
      );
    }
  }

  function handlePercentChange(macro: 'protein' | 'carbs' | 'fat', valueStr: string) {
    const p = macro === 'protein' ? Number(valueStr) || 0 : Number(proteinPct) || 0;
    const c = macro === 'carbs' ? Number(valueStr) || 0 : Number(carbsPct) || 0;
    const f = macro === 'fat' ? Number(valueStr) || 0 : Number(fatPct) || 0;
    if (macro === 'protein') setProteinPct(valueStr);
    if (macro === 'carbs') setCarbsPct(valueStr);
    if (macro === 'fat') setFatPct(valueStr);
    applyGramsFromPercentages(Number(calorieTarget) || 0, p, c, f);
  }

  function applyPercentPreset(p: number, c: number, f: number) {
    setProteinPct(String(p));
    setCarbsPct(String(c));
    setFatPct(String(f));
    applyGramsFromPercentages(Number(calorieTarget) || 0, p, c, f);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const normalized = normalizeNutritionGoals({
        calorie_target: Number(calorieTarget),
        protein_g: Number(proteinG),
        carbs_g: Number(carbsG),
        fat_g: Number(fatG),
        water_ml: Number(waterMl),
        target_weight_kg: targetWeightKg.trim() ? Number(targetWeightKg) : null,
        height_cm: heightCm.trim() ? Number(heightCm) : null,
        birth_year: birthYear.trim() ? Number(birthYear) : null,
        sex,
        activity_level: activityLevel,
        daily_movement_level: dailyMovementLevel,
        goal_mode: goalMode,
      });
      await onSave(normalized);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <ViewportPortal
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center sm:p-4"
      onBackClose={onClose}
    >
      <div className="max-h-[92%] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-line bg-card p-4 shadow-xl sm:rounded-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-accent-text" />
            <h2 className="text-base font-semibold text-fg">{t('Beslenme & Kilo Hedefleri')}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted hover:bg-subtle hover:text-fg"
            aria-label={t('Kapat')}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          {/* TDEE Calculator */}
          <div className="rounded-xl border border-line bg-subtle/60 p-3 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-fg">
                <Calculator className="h-4 w-4 text-accent-text" />
                {t('TDEE & Hedef Hesaplayıcı')}
              </div>
              {tdeeInfo && (
                <span className="text-[11px] text-accent-text font-medium">
                  BMR: {tdeeInfo.bmr} · TDEE: {tdeeInfo.tdee} kcal
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="mb-1 block text-[11px] text-muted">{t('Kilo (kg)')}</label>
                <input
                  type="number"
                  step="0.1"
                  value={calcWeight}
                  onChange={(e) => setCalcWeight(e.target.value)}
                  className="w-full rounded-lg border border-strong bg-input px-2.5 py-1.5 text-sm text-fg"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-muted">{t('Boy (cm)')}</label>
                <input
                  type="number"
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                  className="w-full rounded-lg border border-strong bg-input px-2.5 py-1.5 text-sm text-fg"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-muted">{t('Doğum Yılı')}</label>
                <input
                  type="number"
                  value={birthYear}
                  onChange={(e) => setBirthYear(e.target.value)}
                  className="w-full rounded-lg border border-strong bg-input px-2.5 py-1.5 text-sm text-fg"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[11px] text-muted">{t('Cinsiyet')}</label>
                <select
                  value={sex}
                  onChange={(e) => setSex(e.target.value === 'female' ? 'female' : 'male')}
                  className="w-full rounded-lg border border-strong bg-input px-2.5 py-1.5 text-xs text-fg"
                >
                  <option value="male">{t('Erkek')}</option>
                  <option value="female">{t('Kadın')}</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-muted">{t('Hedef Modu')}</label>
                <select
                  value={goalMode}
                  onChange={(e) => setGoalMode(e.target.value as GoalMode)}
                  className="w-full rounded-lg border border-strong bg-input px-2.5 py-1.5 text-xs text-fg"
                >
                  {Object.entries(GOAL_MODE_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {t(label)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] text-muted">{t('Aktivite Düzeyi')}</label>
              <select
                value={activityLevel}
                onChange={(e) => setActivityLevel(e.target.value as ActivityLevel)}
                className="w-full rounded-lg border border-strong bg-input px-2.5 py-1.5 text-xs text-fg"
              >
                {Object.entries(ACTIVITY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {t(label)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] text-muted">
                {t('Egzersiz Dışı Günlük Hareket')}
              </label>
              <select
                value={dailyMovementLevel}
                onChange={(e) => setDailyMovementLevel(e.target.value as DailyMovementLevel)}
                className="w-full rounded-lg border border-strong bg-input px-2.5 py-1.5 text-xs text-fg"
              >
                {Object.entries(DAILY_MOVEMENT_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {t(label)}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[10px] leading-relaxed text-muted">
                {t('Bu düzey egzersiz dışı hareketi tahmin eder. Raporlarda kaydedilen antrenman ve aktiviteler ayrıca eklenir; yeterli kayıt olduğunda tahmin kilo eğilimine göre kalibre edilir.')}
              </p>
            </div>

            <button
              type="button"
              onClick={applyTdeeCalculation}
              className="w-full rounded-lg border border-accent/40 bg-accent-soft px-3 py-1.5 text-xs font-medium text-accent-text hover:bg-accent/20"
            >
              {t('Önerilen Kalori & Makroları Doldur')}
            </button>
          </div>

          {/* Manual Daily Targets */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-fg">{t('Günlük Hedefler')}</span>
                <div className="flex rounded-lg bg-subtle p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => handleMacroModeSwitch('grams')}
                    className={`rounded-md px-2 py-0.5 font-medium ${
                      macroMode === 'grams' ? 'bg-card text-fg shadow-xs' : 'text-muted'
                    }`}
                  >
                    {t('Gram (g)')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMacroModeSwitch('percent')}
                    className={`rounded-md px-2 py-0.5 font-medium ${
                      macroMode === 'percent' ? 'bg-card text-fg shadow-xs' : 'text-muted'
                    }`}
                  >
                    {t('Yüzde (%)')}
                  </button>
                </div>
              </div>
              <span className="text-[11px] text-muted">
                {macroMode === 'percent' ? (
                  <>
                    {t('Toplam:')}{' '}
                    <strong className={pctTotal === 100 ? 'text-emerald-500' : 'text-amber-500'}>
                      {t('%{n}', { n: pctTotal })}
                    </strong>{' '}
                    · {macroKcalSum} kcal
                  </>
                ) : (
                  <>
                    {t('Makro toplamı:')} <strong className="text-fg">{macroKcalSum} kcal</strong>
                  </>
                )}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-xs text-muted">{t('Kalori Hedefi (kcal)')}</label>
                <input
                  type="number"
                  value={calorieTarget}
                  onChange={(e) => handleCalorieChange(e.target.value)}
                  required
                  className="w-full rounded-xl border border-strong bg-input px-3 py-2 text-sm font-medium text-fg"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-muted">{t('Günlük Su (ml)')}</label>
                <input
                  type="number"
                  step="100"
                  value={waterMl}
                  onChange={(e) => setWaterMl(e.target.value)}
                  required
                  className="w-full rounded-xl border border-strong bg-input px-3 py-2 text-sm font-medium text-fg"
                />
              </div>
            </div>

            {macroMode === 'percent' ? (
              <div className="space-y-2">
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="mb-1 block text-xs text-emerald-500 font-medium">
                      {t('Protein (%)')}
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={proteinPct}
                      onChange={(e) => handlePercentChange('protein', e.target.value)}
                      required
                      className="w-full rounded-xl border border-strong bg-input px-3 py-2 text-sm text-fg"
                    />
                    <div className="mt-1 text-[11px] text-muted">
                      = <strong className="text-fg">{proteinG} g</strong>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-blue-500 font-medium">
                      {t('Karb (%)')}
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={carbsPct}
                      onChange={(e) => handlePercentChange('carbs', e.target.value)}
                      required
                      className="w-full rounded-xl border border-strong bg-input px-3 py-2 text-sm text-fg"
                    />
                    <div className="mt-1 text-[11px] text-muted">
                      = <strong className="text-fg">{carbsG} g</strong>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-amber-500 font-medium">
                      {t('Yağ (%)')}
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={fatPct}
                      onChange={(e) => handlePercentChange('fat', e.target.value)}
                      required
                      className="w-full rounded-xl border border-strong bg-input px-3 py-2 text-sm text-fg"
                    />
                    <div className="mt-1 text-[11px] text-muted">
                      = <strong className="text-fg">{fatG} g</strong>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => applyPercentPreset(30, 40, 30)}
                    className="rounded-lg border border-line bg-subtle px-2 py-1 text-[11px] font-medium text-fg-secondary hover:text-fg"
                  >
                    {t('Dengeli (30/40/30)')}
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPercentPreset(35, 40, 25)}
                    className="rounded-lg border border-line bg-subtle px-2 py-1 text-[11px] font-medium text-fg-secondary hover:text-fg"
                  >
                    {t('Yüksek Protein (35/40/25)')}
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPercentPreset(35, 25, 40)}
                    className="rounded-lg border border-line bg-subtle px-2 py-1 text-[11px] font-medium text-fg-secondary hover:text-fg"
                  >
                    {t('Düşük Karb (35/25/40)')}
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-xs text-emerald-500 font-medium">
                    {t('Protein (g)')}
                  </label>
                  <input
                    type="number"
                    value={proteinG}
                    onChange={(e) => setProteinG(e.target.value)}
                    required
                    className="w-full rounded-xl border border-strong bg-input px-3 py-2 text-sm text-fg"
                  />
                  <div className="mt-1 text-[11px] text-muted">{t('%{n}', { n: liveGramShares.protein })}</div>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-blue-500 font-medium">{t('Karb (g)')}</label>
                  <input
                    type="number"
                    value={carbsG}
                    onChange={(e) => setCarbsG(e.target.value)}
                    required
                    className="w-full rounded-xl border border-strong bg-input px-3 py-2 text-sm text-fg"
                  />
                  <div className="mt-1 text-[11px] text-muted">{t('%{n}', { n: liveGramShares.carbs })}</div>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-amber-500 font-medium">{t('Yağ (g)')}</label>
                  <input
                    type="number"
                    value={fatG}
                    onChange={(e) => setFatG(e.target.value)}
                    required
                    className="w-full rounded-xl border border-strong bg-input px-3 py-2 text-sm text-fg"
                  />
                  <div className="mt-1 text-[11px] text-muted">{t('%{n}', { n: liveGramShares.fat })}</div>
                </div>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs text-muted">{t('Hedef Kilo (kg, opsiyonel)')}</label>
              <input
                type="number"
                step="0.1"
                value={targetWeightKg}
                onChange={(e) => setTargetWeightKg(e.target.value)}
                placeholder={t('Örn: 75.0')}
                className="w-full rounded-xl border border-strong bg-input px-3 py-2 text-sm text-fg"
              />
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-line bg-subtle py-2.5 text-sm font-medium text-fg-secondary"
            >
              {t('Vazgeç')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-xl bg-accent py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {saving ? t('Kaydediliyor...') : t('Hedefleri Kaydet')}
            </button>
          </div>
        </form>
      </div>
    </ViewportPortal>
  );
}
