'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChefHat,
  Clock,
  Globe,
  Minus,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import {
  FOOD_CATEGORY_LABELS,
  FOOD_SOURCE_LABELS,
  MEAL_LABELS,
  MEAL_ORDER,
  calculateFoodMacros,
} from '@/lib/nutrition';
import { useDialog } from '@/components/DialogProvider';
import { ViewportPortal } from '@/components/ViewportPortal';
import { BarcodeScannerModal } from './BarcodeScannerModal';
import type {
  ExternalFoodCandidate,
  FoodCategory,
  FoodItem,
  MealType,
} from '@/lib/types';
import { apiFetch } from '@/lib/api-client';
import { t } from '@/lib/i18n';

interface FoodPickerModalProps {
  open: boolean;
  profileId: string;
  dateKey: string;
  initialMealType: MealType;
  onClose: () => void;
  onAdded: () => void;
}

type PickerTab = 'frequent' | 'search' | 'recipes' | 'quick';

export function FoodPickerModal({
  open,
  profileId,
  dateKey,
  initialMealType,
  onClose,
  onAdded,
}: FoodPickerModalProps) {
  const { toast } = useDialog();
  const [tab, setTab] = useState<PickerTab>('frequent');
  const [mealType, setMealType] = useState<MealType>(initialMealType);
  const [showAllFrequent, setShowAllFrequent] = useState(false);

  const [frequentFoods, setFrequentFoods] = useState<FoodItem[]>([]);
  const [searchFoods, setSearchFoods] = useState<FoodItem[]>([]);
  const [recipes, setRecipes] = useState<FoodItem[]>([]);
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const [externalCandidates, setExternalCandidates] = useState<ExternalFoodCandidate[]>([]);
  const [searchingExternal, setSearchingExternal] = useState(false);
  const [externalError, setExternalError] = useState<string | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const externalAbortRef = useRef<AbortController | null>(null);

  // Selected food portion adjustment panel
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);
  const [servingLabel, setServingLabel] = useState('100 g');
  const [servingBaseGrams, setServingBaseGrams] = useState(100);
  const [servingQty, setServingQty] = useState(1);
  const [directGrams, setDirectGrams] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  // Quick Add / Custom Food states
  const [quickMode, setQuickMode] = useState<'quick' | 'custom'>('quick');
  const [quickName, setQuickName] = useState('');
  const [quickCalories, setQuickCalories] = useState('');
  const [quickProtein, setQuickProtein] = useState('');
  const [quickCarbs, setQuickCarbs] = useState('');
  const [quickFat, setQuickFat] = useState('');

  const [customName, setCustomName] = useState('');
  const [customBrand, setCustomBrand] = useState('');
  const [customCategory, setCustomCategory] = useState<FoodCategory>('other');
  const [customUnit, setCustomUnit] = useState<'g' | 'ml'>('g');
  const [customKcal, setCustomKcal] = useState('');
  const [customPro, setCustomPro] = useState('');
  const [customCarb, setCustomCarb] = useState('');
  const [customFat, setCustomFat] = useState('');
  const [customServings, setCustomServings] = useState<Array<{ label: string; grams: string }>>([
    { label: '', grams: '' },
  ]);

  useEffect(() => {
    if (!open) {
      externalAbortRef.current?.abort();
      externalAbortRef.current = null;
      return;
    }
    setMealType(initialMealType);
    setShowAllFrequent(false);
    setSelectedFood(null);
    setExternalCandidates([]);
    setExternalError(null);
    setQuery('');
    setCategoryFilter('all');
    setDirectGrams('');
    setQuickName('');
    setQuickCalories('');
    setQuickProtein('');
    setQuickCarbs('');
    setQuickFat('');
    setCustomName('');
    setCustomBrand('');
    setCustomKcal('');
    setCustomPro('');
    setCustomCarb('');
    setCustomFat('');
    setCustomServings([{ label: '', grams: '' }]);
  }, [open, initialMealType]);

  const loadFrequent = useCallback(async () => {
    if (!profileId) return;
    try {
      const params = new URLSearchParams({
        frequent: '1',
        profileId,
        limit: '30',
      });
      if (!showAllFrequent) params.set('mealType', mealType);
      const res = await apiFetch(`/api/foods?${params.toString()}`, { cache: 'no-store' });
      const data = await res.json();
      const list: FoodItem[] = data.foods || [];
      setFrequentFoods(list);
    } catch {
      // ignore
    }
  }, [mealType, profileId, showAllFrequent]);

  const loadRecipes = useCallback(async () => {
    try {
      const res = await apiFetch('/api/foods?source=recipe&limit=60', { cache: 'no-store' });
      const data = await res.json();
      setRecipes(data.foods || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    loadFrequent();
    loadRecipes();
  }, [open, loadFrequent, loadRecipes]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set('q', query.trim());
        if (categoryFilter !== 'all') params.set('category', categoryFilter);
        params.set('limit', '120');
        const res = await apiFetch(`/api/foods?${params.toString()}`, { cache: 'no-store' });
        const data = await res.json();
        if (active) setSearchFoods(data.foods || []);
      } catch {
        // ignore
      }
    }, 120);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [open, query, categoryFilter]);

  function openServingEditor(food: FoodItem) {
    setSelectedFood(food);
    setDirectGrams('');
    const matchedLast =
      food.last_serving_label &&
      food.servings.find((s) => s.label === food.last_serving_label);
    if (matchedLast) {
      setServingLabel(matchedLast.label);
      setServingBaseGrams(matchedLast.grams);
      setServingQty(food.last_serving_qty && food.last_serving_qty > 0 ? food.last_serving_qty : 1);
      return;
    }
    if (food.last_grams && food.last_grams > 0) {
      setServingLabel(`100 ${food.base_unit}`);
      setServingBaseGrams(100);
      setServingQty(1);
      setDirectGrams(String(food.last_grams));
      return;
    }
    if (food.servings.length > 0) {
      setServingLabel(food.servings[0].label);
      setServingBaseGrams(food.servings[0].grams);
      setServingQty(1);
    } else {
      setServingLabel(`100 ${food.base_unit}`);
      setServingBaseGrams(100);
      setServingQty(1);
    }
  }

  const effectiveGrams = useMemo(() => {
    const manual = Number(directGrams);
    if (directGrams.trim() !== '' && Number.isFinite(manual) && manual > 0) {
      return Math.round(manual * 10) / 10;
    }
    return Math.max(1, Math.round(servingBaseGrams * servingQty * 10) / 10);
  }, [directGrams, servingBaseGrams, servingQty]);

  const previewMacros = useMemo(() => {
    if (!selectedFood) return null;
    return calculateFoodMacros(selectedFood, effectiveGrams);
  }, [selectedFood, effectiveGrams]);

  async function handleConfirmFoodAdd() {
    if (!selectedFood) return;
    setSubmitting(true);
    try {
      const label =
        directGrams.trim() !== '' ? `${effectiveGrams} ${selectedFood.base_unit}` : servingLabel;
      const qty = directGrams.trim() !== '' ? 1 : servingQty;
      const res = await apiFetch('/api/nutrition/logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile_id: profileId,
          date_key: dateKey,
          meal_type: mealType,
          food_id: selectedFood.id,
          serving_label: label,
          serving_qty: qty,
          grams: effectiveGrams,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || t('Besin eklenemedi.'), 'error');
        return;
      }
      toast(t('{name} eklendi.', { name: selectedFood.name }), 'success');
      onAdded();
      setSelectedFood(null);
    } finally {
      setSubmitting(false);
    }
  }

  useEffect(() => {
    externalAbortRef.current?.abort();
    externalAbortRef.current = null;
    setSearchingExternal(false);
  }, [query]);

  useEffect(() => {
    return () => {
      externalAbortRef.current?.abort();
      externalAbortRef.current = null;
    };
  }, []);

  async function handleSearchExternal() {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      toast(t('Online arama için en az 2 harf yazın.'), 'info');
      return;
    }
    externalAbortRef.current?.abort();
    const controller = new AbortController();
    externalAbortRef.current = controller;

    setSearchingExternal(true);
    setExternalError(null);
    try {
      const res = await apiFetch(
        `/api/foods/external?q=${encodeURIComponent(trimmed)}`,
        { cache: 'no-store', signal: controller.signal }
      );
      let data: { error?: string; candidates?: ExternalFoodCandidate[] } = {};
      try {
        data = (await res.json()) as typeof data;
      } catch {
        data = {};
      }
      if (controller.signal.aborted) return;

      if (!res.ok) {
        setExternalError(data.error || t('Online arama başarısız.'));
        setExternalCandidates([]);
      } else {
        const list = data.candidates || [];
        setExternalCandidates(list);
        if (list.length === 0) {
          setExternalError(t('Open Food Facts üzerinde eşleşen ürün bulunamadı.'));
        }
      }
    } catch (err) {
      if ((err as Error)?.name === 'AbortError' || controller.signal.aborted) {
        return;
      }
      setExternalError(t('İnternet bağlantısı veya sunucu hatası.'));
    } finally {
      if (externalAbortRef.current === controller) {
        externalAbortRef.current = null;
        setSearchingExternal(false);
      }
    }
  }

  async function handleSelectExternalCandidate(candidate: ExternalFoodCandidate) {
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/foods/external', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ candidate }),
      });
      const data = await res.json();
      if (!res.ok || !data.food) {
        toast(data.error || t('Ürün önbelleğe alınamadı.'), 'error');
        return;
      }
      openServingEditor(data.food as FoodItem);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleBarcodeDetected(barcode: string) {
    setScannerOpen(false);
    setTab('search');
    externalAbortRef.current?.abort();
    const controller = new AbortController();
    externalAbortRef.current = controller;

    setSearchingExternal(true);
    setExternalError(null);
    try {
      const res = await apiFetch(
        `/api/foods/external?barcode=${encodeURIComponent(barcode)}`,
        { cache: 'no-store', signal: controller.signal }
      );
      let data: {
        error?: string;
        local_food?: FoodItem | null;
        candidates?: ExternalFoodCandidate[];
      } = {};
      try {
        data = (await res.json()) as typeof data;
      } catch {
        data = {};
      }
      if (controller.signal.aborted) return;

      if (!res.ok) {
        toast(data.error || t('Barkod sorgulama sırasında sunucu hatası oluştu.'), 'error');
        return;
      }
      if (data.local_food) {
        openServingEditor(data.local_food as FoodItem);
        return;
      }
      if (Array.isArray(data.candidates) && data.candidates.length > 0) {
        await handleSelectExternalCandidate(data.candidates[0] as ExternalFoodCandidate);
        return;
      }
      toast(t('Barkod bulunamadı ({barcode}). Özel besin olarak ekleyebilirsiniz.', { barcode }), 'info');
      setTab('quick');
      setQuickMode('custom');
    } catch (err) {
      if ((err as Error)?.name === 'AbortError' || controller.signal.aborted) {
        return;
      }
      toast(t('Barkod sorgulama sırasında bağlantı hatası oluştu.'), 'error');
    } finally {
      if (externalAbortRef.current === controller) {
        externalAbortRef.current = null;
        setSearchingExternal(false);
      }
    }
  }

  async function handleQuickOrCustomSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (quickMode === 'quick') {
        const cal = Number(quickCalories);
        if (!Number.isFinite(cal) || cal < 0) {
          toast(t('Geçerli bir kalori değeri girin.'), 'error');
          return;
        }
        const res = await apiFetch('/api/nutrition/logs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            profile_id: profileId,
            date_key: dateKey,
            meal_type: mealType,
            food_name: quickName.trim() || t('Hızlı Kalori Girişi'),
            serving_label: t('1 porsiyon'),
            serving_qty: 1,
            grams: 100,
            calories: cal,
            protein_g: Number(quickProtein) || 0,
            carbs_g: Number(quickCarbs) || 0,
            fat_g: Number(quickFat) || 0,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          toast(data.error || t('Kayıt eklenemedi.'), 'error');
          return;
        }
        toast(t('Hızlı kalori eklendi.'), 'success');
        onAdded();
        onClose();
        return;
      }

      if (!customName.trim()) {
        toast(t('Besin adı zorunludur.'), 'error');
        return;
      }
      const servings = customServings
        .filter((s) => s.label.trim() && Number(s.grams) > 0)
        .map((s) => ({ label: s.label.trim(), grams: Number(s.grams) }));
      const createRes = await apiFetch('/api/foods', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: customName.trim(),
          brand: customBrand.trim() || null,
          category: customCategory,
          base_unit: customUnit,
          calories_per_100: Number(customKcal) || 0,
          protein_per_100: Number(customPro) || 0,
          carbs_per_100: Number(customCarb) || 0,
          fat_per_100: Number(customFat) || 0,
          servings,
        }),
      });
      const created = await createRes.json();
      if (!createRes.ok || !created.food) {
        toast(created.error || t('Özel besin kaydedilemedi.'), 'error');
        return;
      }
      toast(t('{name} kütüphaneye eklendi.', { name: created.food.name }), 'success');
      openServingEditor(created.food as FoodItem);
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) return null;

  return (
    <>
      <ViewportPortal
        className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center sm:p-4"
        onBackClose={onClose}
      >
        <div className="flex max-h-[92%] w-full max-w-lg flex-col rounded-t-2xl border border-line bg-card shadow-xl sm:rounded-2xl">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-fg">{t('Besin Ekle')}</span>
              <select
                value={mealType}
                onChange={(e) => setMealType(e.target.value as MealType)}
                className="rounded-lg border border-strong bg-subtle px-2 py-1 text-xs font-medium text-fg"
              >
                {MEAL_ORDER.map((m) => (
                  <option key={m} value={m}>
                    {t(MEAL_LABELS[m])}
                  </option>
                ))}
              </select>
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

          {selectedFood ? (
            /* Portion & Macro Confirm View */
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-fg">{selectedFood.name}</h3>
                  <p className="text-xs text-muted">
                    {selectedFood.brand ? `${selectedFood.brand} · ` : ''}
                    100 {selectedFood.base_unit}: {Math.round(selectedFood.calories_per_100)} kcal ·{' '}
                    {t('P {p}g · K {c}g · Y {f}g', { p: selectedFood.protein_per_100, c: selectedFood.carbs_per_100, f: selectedFood.fat_per_100 })}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedFood(null)}
                  className="shrink-0 rounded-lg border border-line bg-subtle px-2.5 py-1 text-xs text-fg-secondary"
                >
                  {t('Geri')}
                </button>
              </div>

              {/* Quick Serving Chips */}
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-fg-secondary">{t('Porsiyon Seç')}</span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedFood.servings.map((s) => {
                    const active = directGrams.trim() === '' && servingLabel === s.label;
                    return (
                      <button
                        key={s.label}
                        type="button"
                        onClick={() => {
                          setDirectGrams('');
                          setServingLabel(s.label);
                          setServingBaseGrams(s.grams);
                        }}
                        className={`rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? 'border-accent bg-accent-soft text-accent-text'
                            : 'border-line bg-subtle text-fg-secondary hover:text-fg'
                        }`}
                      >
                        {s.label} ({s.grams}
                        {selectedFood.base_unit})
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => {
                      setDirectGrams('');
                      setServingLabel(`100 ${selectedFood.base_unit}`);
                      setServingBaseGrams(100);
                    }}
                    className={`rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      directGrams.trim() === '' &&
                      servingLabel === `100 ${selectedFood.base_unit}`
                        ? 'border-accent bg-accent-soft text-accent-text'
                        : 'border-line bg-subtle text-fg-secondary hover:text-fg'
                    }`}
                  >
                    100 {selectedFood.base_unit}
                  </button>
                </div>
              </div>

              {/* Quantity & Direct Gram Override */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-muted">{t('Adet / Çarpan')}</label>
                  <div className="flex h-10 items-center rounded-xl border border-strong bg-input">
                    <button
                      type="button"
                      onClick={() => {
                        setDirectGrams('');
                        setServingQty((q) => Math.max(0.25, Math.round((q - 0.5) * 4) / 4));
                      }}
                      className="h-full px-3 text-muted hover:text-fg"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <input
                      type="number"
                      step="0.25"
                      min="0.1"
                      value={servingQty}
                      onChange={(e) => {
                        setDirectGrams('');
                        const v = Number(e.target.value);
                        if (Number.isFinite(v) && v > 0) setServingQty(v);
                      }}
                      className="h-full w-full bg-transparent text-center text-sm font-semibold text-fg outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setDirectGrams('');
                        setServingQty((q) => Math.round((q + 0.5) * 4) / 4);
                      }}
                      className="h-full px-3 text-muted hover:text-fg"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-muted">
                    {t('Doğrudan ({unit})', { unit: selectedFood.base_unit })}
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="1"
                    value={directGrams}
                    onChange={(e) => setDirectGrams(e.target.value)}
                    placeholder={String(effectiveGrams)}
                    className="h-10 w-full rounded-xl border border-strong bg-input px-3 text-sm font-semibold text-fg outline-none focus:border-accent"
                  />
                </div>
              </div>

              {/* Live Calculated Macro Preview */}
              {previewMacros && (
                <div className="rounded-xl border border-line bg-subtle/70 p-3">
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="text-muted">
                      {t('Toplam Miktar:')} <strong className="text-fg">{effectiveGrams} {selectedFood.base_unit}</strong>
                    </span>
                    <span className="text-sm font-bold text-fg">{previewMacros.calories} kcal</span>
                  </div>
                  <div className="grid grid-cols-4 gap-2 text-center text-xs">
                    <div className="rounded-lg bg-card p-2 border border-line">
                      <div className="font-bold text-emerald-500">{previewMacros.protein_g}g</div>
                      <div className="text-[10px] text-muted">{t('Protein')}</div>
                    </div>
                    <div className="rounded-lg bg-card p-2 border border-line">
                      <div className="font-bold text-blue-500">{previewMacros.carbs_g}g</div>
                      <div className="text-[10px] text-muted">{t('Karb')}</div>
                    </div>
                    <div className="rounded-lg bg-card p-2 border border-line">
                      <div className="font-bold text-amber-500">{previewMacros.fat_g}g</div>
                      <div className="text-[10px] text-muted">{t('Yağ')}</div>
                    </div>
                    <div className="rounded-lg bg-card p-2 border border-line">
                      <div className="font-bold text-fg-secondary">{previewMacros.fiber_g}g</div>
                      <div className="text-[10px] text-muted">{t('Lif')}</div>
                    </div>
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmFoodAdd}
                className="w-full rounded-xl bg-accent py-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                {submitting
                  ? t('Ekleniyor...')
                  : t('{meal} Öğününe Ekle ({kcal} kcal)', { meal: t(MEAL_LABELS[mealType]), kcal: previewMacros?.calories ?? 0 })}
              </button>
            </div>
          ) : (
            <>
              {/* Sub-tabs */}
              <div className="grid grid-cols-4 gap-1 border-b border-line bg-subtle/40 p-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => setTab('frequent')}
                  className={`flex items-center justify-center gap-1 rounded-lg py-1.5 font-medium ${
                    tab === 'frequent' ? 'bg-card text-fg shadow-xs' : 'text-muted'
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" />
                  {t('Sık/Son')}
                </button>
                <button
                  type="button"
                  onClick={() => setTab('search')}
                  className={`flex items-center justify-center gap-1 rounded-lg py-1.5 font-medium ${
                    tab === 'search' ? 'bg-card text-fg shadow-xs' : 'text-muted'
                  }`}
                >
                  <Search className="h-3.5 w-3.5" />
                  {t('Ara')}
                </button>
                <button
                  type="button"
                  onClick={() => setTab('recipes')}
                  className={`flex items-center justify-center gap-1 rounded-lg py-1.5 font-medium ${
                    tab === 'recipes' ? 'bg-card text-fg shadow-xs' : 'text-muted'
                  }`}
                >
                  <ChefHat className="h-3.5 w-3.5" />
                  {t('Tarif')}
                </button>
                <button
                  type="button"
                  onClick={() => setTab('quick')}
                  className={`flex items-center justify-center gap-1 rounded-lg py-1.5 font-medium ${
                    tab === 'quick' ? 'bg-card text-fg shadow-xs' : 'text-muted'
                  }`}
                >
                  <Zap className="h-3.5 w-3.5" />
                  {t('Hızlı')}
                </button>
              </div>

              {/* Body */}
              <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
                {tab === 'frequent' && (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-muted">
                        {showAllFrequent ? t('Tüm öğünlerdeki kayıtlar') : t('{meal} kayıtları', { meal: t(MEAL_LABELS[mealType]) })}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowAllFrequent((value) => !value)}
                        className="shrink-0 rounded-lg px-2 py-1 text-[11px] font-semibold text-accent-text hover:bg-accent-soft"
                      >
                        {showAllFrequent ? t('{meal} öğününe dön', { meal: t(MEAL_LABELS[mealType]) }) : t('Tüm geçmişi göster')}
                      </button>
                    </div>
                    {frequentFoods.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-line p-6 text-center text-xs text-muted">
                        {showAllFrequent
                          ? t('Henüz kayıtlı besin yok. “Ara” sekmesinden besin ekledikçe burada görünecek.')
                          : t('Bu öğün için kayıtlı besin yok. Tüm geçmişi gösterebilir veya “Ara” sekmesinden besin ekleyebilirsin.')}
                      </div>
                    ) : (
                      frequentFoods.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => openServingEditor(f)}
                          className="flex w-full items-center justify-between rounded-xl border border-line bg-subtle/40 px-3 py-2.5 text-left hover:border-strong"
                        >
                          <div className="min-w-0 flex-1 pr-2">
                            <div className="truncate text-sm font-medium text-fg">{f.name}</div>
                            <div className="text-[11px] text-muted">
                              {f.brand ? `${f.brand} · ` : ''}
                              {f.last_serving_label
                                ? t('Son: {qty} × {label}', { qty: f.last_serving_qty || 1, label: f.last_serving_label })
                                : `100 ${f.base_unit}`}
                              {' · '}{t('P {p}g · K {c}g · Y {f}g', { p: f.protein_per_100, c: f.carbs_per_100, f: f.fat_per_100 })}
                            </div>
                          </div>
                          <span className="shrink-0 rounded-lg bg-card px-2 py-1 text-xs font-semibold text-fg border border-line">
                            {Math.round(f.calories_per_100)} kcal
                          </span>
                        </button>
                      ))
                    )}
                  </>
                )}

                {tab === 'search' && (
                  <>
                    <div className="flex gap-1.5">
                      <div className="relative flex-1">
                        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted" />
                        <input
                          type="text"
                          value={query}
                          onChange={(e) => setQuery(e.target.value)}
                          placeholder={t('Besin ara (yumurta, tavuk, pilav...)')}
                          className="w-full rounded-xl border border-strong bg-input pl-9 pr-3 py-2 text-sm text-fg outline-none focus:border-accent"
                          autoFocus
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setScannerOpen(true)}
                        className="inline-flex items-center gap-1 rounded-xl border border-strong bg-subtle px-3 py-2 text-xs font-medium text-fg hover:bg-card"
                        title={t('Barkod Tara / Gir')}
                      >
                        <Camera className="h-4 w-4 text-accent-text" />
                      </button>
                    </div>

                    {/* Category chips */}
                    <div className="flex gap-1.5 overflow-x-auto pb-1">
                      <button
                        type="button"
                        onClick={() => setCategoryFilter('all')}
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                          categoryFilter === 'all'
                            ? 'bg-accent text-white'
                            : 'bg-subtle text-muted'
                        }`}
                      >
                        {t('Tümü')}
                      </button>
                      {Object.entries(FOOD_CATEGORY_LABELS).map(([k, label]) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setCategoryFilter(k)}
                          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                            categoryFilter === k
                              ? 'bg-accent text-white'
                              : 'bg-subtle text-muted'
                          }`}
                        >
                          {t(label)}
                        </button>
                      ))}
                    </div>

                    {/* Local results */}
                    <div className="space-y-1.5">
                      {searchFoods.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => openServingEditor(f)}
                          className="flex w-full items-center justify-between rounded-xl border border-line bg-subtle/30 px-3 py-2 text-left hover:border-strong"
                        >
                          <div className="min-w-0 flex-1 pr-2">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-sm font-medium text-fg">{f.name}</span>
                              {f.source !== 'seed' && (
                                <span className="shrink-0 rounded bg-accent-soft px-1.5 py-0.5 text-[10px] font-medium text-accent-text">
                                  {t(FOOD_SOURCE_LABELS[f.source])}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-muted">
                              {f.brand ? `${f.brand} · ` : ''}
                              100{f.base_unit}: {t('P {p}g · K {c}g · Y {f}g', { p: f.protein_per_100, c: f.carbs_per_100, f: f.fat_per_100 })}
                            </div>
                          </div>
                          <span className="shrink-0 text-xs font-semibold text-fg">
                            {Math.round(f.calories_per_100)} kcal
                          </span>
                        </button>
                      ))}

                      {searchFoods.length === 0 && (
                        <div className="rounded-xl border border-dashed border-line p-4 text-center text-xs text-muted">
                          {t('Yerel kütüphanede eşleşen besin bulunamadı.')}
                        </div>
                      )}
                    </div>

                    {/* Online Open Food Facts Search CTA */}
                    {query.trim().length >= 2 && (
                      <div className="pt-1 space-y-2">
                        <button
                          type="button"
                          disabled={searchingExternal}
                          onClick={handleSearchExternal}
                          className="flex w-full items-center justify-center gap-2 rounded-xl border border-accent/40 bg-accent-soft py-2 text-xs font-medium text-accent-text hover:bg-accent/20 disabled:opacity-50"
                        >
                          <Globe className="h-3.5 w-3.5" />
                          {searchingExternal
                            ? t('TR Market aranıyor...')
                            : t('"{query}" için Open Food Facts (TR Market) Ara', { query: query.trim() })}
                        </button>

                        {externalError && (
                          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-500">
                            {externalError}
                          </div>
                        )}

                        {externalCandidates.length > 0 && (
                          <div className="space-y-1.5">
                            <div className="text-[11px] font-medium text-muted">
                              {t('Open Food Facts Sonuçları (seçilen yerel kaydedilir)')}
                            </div>
                            {externalCandidates.map((c) => (
                              <button
                                key={c.external_id}
                                type="button"
                                onClick={() => handleSelectExternalCandidate(c)}
                                className="flex w-full items-center justify-between rounded-xl border border-line bg-card px-3 py-2 text-left hover:border-accent"
                              >
                                <div className="min-w-0 flex-1 pr-2">
                                  <div className="truncate text-sm font-medium text-fg">
                                    {c.name}
                                  </div>
                                  <div className="text-[11px] text-muted">
                                    {c.brand ? `${c.brand} · ` : ''}
                                    100{c.base_unit}: {t('P {p}g · K {c}g · Y {f}g', { p: c.protein_per_100, c: c.carbs_per_100, f: c.fat_per_100 })}
                                  </div>
                                </div>
                                <span className="shrink-0 text-xs font-semibold text-accent-text">
                                  {Math.round(c.calories_per_100)} kcal
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}

                {tab === 'recipes' && (
                  <>
                    {recipes.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-line p-6 text-center text-xs text-muted">
                        {t('Henüz kayıtlı tarifin yok. “Besinler” sekmesinden çoklu malzemeli hazır öğün/tarif oluşturabilirsin.')}
                      </div>
                    ) : (
                      recipes.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => openServingEditor(r)}
                          className="flex w-full items-center justify-between rounded-xl border border-line bg-subtle/40 px-3 py-2.5 text-left hover:border-strong"
                        >
                          <div className="min-w-0 flex-1 pr-2">
                            <div className="truncate text-sm font-medium text-fg">{r.name}</div>
                            <div className="text-[11px] text-muted">
                              100g: {Math.round(r.calories_per_100)} kcal ·{' '}
                              {t('P {p}g · K {c}g · Y {f}g', { p: r.protein_per_100, c: r.carbs_per_100, f: r.fat_per_100 })}
                            </div>
                          </div>
                          <span className="shrink-0 rounded-lg bg-accent-soft px-2 py-1 text-[11px] font-medium text-accent-text">
                            {t('Seç')}
                          </span>
                        </button>
                      ))
                    )}
                  </>
                )}

                {tab === 'quick' && (
                  <form onSubmit={handleQuickOrCustomSubmit} className="space-y-3">
                    <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-subtle p-1 text-xs">
                      <button
                        type="button"
                        onClick={() => setQuickMode('quick')}
                        className={`rounded-lg py-1.5 font-medium ${
                          quickMode === 'quick' ? 'bg-card text-fg shadow-xs' : 'text-muted'
                        }`}
                      >
                        {t('Tek Seferlik Kalori')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuickMode('custom')}
                        className={`rounded-lg py-1.5 font-medium ${
                          quickMode === 'custom' ? 'bg-card text-fg shadow-xs' : 'text-muted'
                        }`}
                      >
                        {t('Kütüphaneye Besin Ekle')}
                      </button>
                    </div>

                    {quickMode === 'quick' ? (
                      <>
                        <div>
                          <label className="mb-1 block text-xs text-muted">{t('Açıklama')}</label>
                          <input
                            type="text"
                            value={quickName}
                            onChange={(e) => setQuickName(e.target.value)}
                            placeholder={t('Örn: Dışarıda akşam yemeği')}
                            className="w-full rounded-xl border border-strong bg-input px-3 py-2 text-sm text-fg"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="mb-1 block text-xs text-muted">{t('Kalori (kcal) *')}</label>
                            <input
                              type="number"
                              required
                              value={quickCalories}
                              onChange={(e) => setQuickCalories(e.target.value)}
                              placeholder="650"
                              className="w-full rounded-xl border border-strong bg-input px-3 py-2 text-sm font-semibold text-fg"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs text-emerald-500">{t('Protein (g)')}</label>
                            <input
                              type="number"
                              step="0.1"
                              value={quickProtein}
                              onChange={(e) => setQuickProtein(e.target.value)}
                              placeholder="35"
                              className="w-full rounded-xl border border-strong bg-input px-3 py-2 text-sm text-fg"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs text-blue-500">{t('Karb (g)')}</label>
                            <input
                              type="number"
                              step="0.1"
                              value={quickCarbs}
                              onChange={(e) => setQuickCarbs(e.target.value)}
                              placeholder="50"
                              className="w-full rounded-xl border border-strong bg-input px-3 py-2 text-sm text-fg"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs text-amber-500">{t('Yağ (g)')}</label>
                            <input
                              type="number"
                              step="0.1"
                              value={quickFat}
                              onChange={(e) => setQuickFat(e.target.value)}
                              placeholder="20"
                              className="w-full rounded-xl border border-strong bg-input px-3 py-2 text-sm text-fg"
                            />
                          </div>
                        </div>
                        <button
                          type="submit"
                          disabled={submitting}
                          className="w-full rounded-xl bg-accent py-2.5 text-sm font-semibold text-white"
                        >
                          {submitting ? t('Ekleniyor...') : t('{meal} Öğününe Ekle', { meal: t(MEAL_LABELS[mealType]) })}
                        </button>
                      </>
                    ) : (
                      <>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="col-span-2">
                            <label className="mb-1 block text-xs text-muted">{t('Besin Adı *')}</label>
                            <input
                              type="text"
                              required
                              value={customName}
                              onChange={(e) => setCustomName(e.target.value)}
                              placeholder={t('Örn: Pınar Protein Süt')}
                              className="w-full rounded-xl border border-strong bg-input px-3 py-2 text-sm text-fg"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs text-muted">{t('Marka')}</label>
                            <input
                              type="text"
                              value={customBrand}
                              onChange={(e) => setCustomBrand(e.target.value)}
                              placeholder={t('Opsiyonel')}
                              className="w-full rounded-xl border border-strong bg-input px-3 py-2 text-xs text-fg"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            <div>
                              <label className="mb-1 block text-xs text-muted">{t('Birim')}</label>
                              <select
                                value={customUnit}
                                onChange={(e) => setCustomUnit(e.target.value === 'ml' ? 'ml' : 'g')}
                                className="w-full rounded-xl border border-strong bg-input px-2 py-2 text-xs text-fg"
                              >
                                <option value="g">100 g</option>
                                <option value="ml">100 ml</option>
                              </select>
                            </div>
                            <div>
                              <label className="mb-1 block text-xs text-muted">{t('Kategori')}</label>
                              <select
                                value={customCategory}
                                onChange={(e) => setCustomCategory(e.target.value as FoodCategory)}
                                className="w-full rounded-xl border border-strong bg-input px-2 py-2 text-xs text-fg"
                              >
                                {Object.entries(FOOD_CATEGORY_LABELS).map(([k, l]) => (
                                  <option key={k} value={k}>
                                    {t(l)}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        </div>

                        <div className="text-[11px] font-medium text-muted">
                          {t('100 {unit} Besin Değerleri', { unit: customUnit })}
                        </div>
                        <div className="grid grid-cols-4 gap-2">
                          <div>
                            <label className="mb-1 block text-[11px] text-muted">kcal *</label>
                            <input
                              type="number"
                              step="0.1"
                              required
                              value={customKcal}
                              onChange={(e) => setCustomKcal(e.target.value)}
                              className="w-full rounded-lg border border-strong bg-input px-2 py-1.5 text-xs text-fg"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] text-emerald-500">P (g)</label>
                            <input
                              type="number"
                              step="0.1"
                              value={customPro}
                              onChange={(e) => setCustomPro(e.target.value)}
                              className="w-full rounded-lg border border-strong bg-input px-2 py-1.5 text-xs text-fg"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] text-blue-500">{t('K (g)')}</label>
                            <input
                              type="number"
                              step="0.1"
                              value={customCarb}
                              onChange={(e) => setCustomCarb(e.target.value)}
                              className="w-full rounded-lg border border-strong bg-input px-2 py-1.5 text-xs text-fg"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] text-amber-500">{t('Y (g)')}</label>
                            <input
                              type="number"
                              step="0.1"
                              value={customFat}
                              onChange={(e) => setCustomFat(e.target.value)}
                              className="w-full rounded-lg border border-strong bg-input px-2 py-1.5 text-xs text-fg"
                            />
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-medium text-muted">
                              {t('Porsiyonlar (opsiyonel)')}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setCustomServings((prev) => [...prev, { label: '', grams: '' }])
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent-text hover:bg-accent/20"
                            >
                              <Plus className="h-3 w-3" />
                              {t('Porsiyon Ekle')}
                            </button>
                          </div>
                          {customServings.map((srv, idx) => (
                            <div key={idx} className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={srv.label}
                                onChange={(e) =>
                                  setCustomServings((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, label: e.target.value } : item
                                    )
                                  )
                                }
                                placeholder={t('Örn: Orta boy')}
                                className="flex-1 rounded-lg border border-strong bg-input px-2.5 py-1.5 text-xs text-fg"
                              />
                              <input
                                type="number"
                                step="0.1"
                                value={srv.grams}
                                onChange={(e) =>
                                  setCustomServings((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, grams: e.target.value } : item
                                    )
                                  )
                                }
                                placeholder={customUnit}
                                className="w-20 rounded-lg border border-strong bg-input px-2.5 py-1.5 text-xs text-fg"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setCustomServings((prev) =>
                                    prev.length === 1
                                      ? [{ label: '', grams: '' }]
                                      : prev.filter((_, i) => i !== idx)
                                  )
                                }
                                className="rounded-lg p-1.5 text-muted hover:bg-subtle hover:text-rose-500"
                                aria-label={t('Porsiyonu kaldır')}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>

                        <button
                          type="submit"
                          disabled={submitting}
                          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-accent py-2.5 text-sm font-semibold text-white"
                        >
                          <Sparkles className="h-4 w-4" />
                          {submitting ? t('Kaydediliyor...') : t('Kaydet ve Porsiyon Seç')}
                        </button>
                      </>
                    )}
                  </form>
                )}
              </div>
            </>
          )}
        </div>
      </ViewportPortal>

      <BarcodeScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onBarcodeDetected={handleBarcodeDetected}
      />
    </>
  );
}
