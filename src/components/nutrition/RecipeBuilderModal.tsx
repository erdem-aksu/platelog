'use client';

import { useEffect, useMemo, useState } from 'react';
import { ChefHat, Plus, Search, Trash2, X } from 'lucide-react';
import { aggregateRecipeMacros, calculateFoodMacros } from '@/lib/nutrition';
import { useDialog } from '@/components/DialogProvider';
import { ViewportPortal } from '@/components/ViewportPortal';
import type { FoodItem, RecipeFoodItem, RecipeIngredientItem } from '@/lib/types';
import { apiFetch } from '@/lib/api-client';
import { t } from '@/lib/i18n';

interface RecipeBuilderModalProps {
  open: boolean;
  editingRecipe?: RecipeFoodItem | null;
  onClose: () => void;
  onSaved: (recipe: RecipeFoodItem) => void;
}

export function RecipeBuilderModal({
  open,
  editingRecipe,
  onClose,
  onSaved,
}: RecipeBuilderModalProps) {
  const { toast } = useDialog();
  const [name, setName] = useState('');
  const [portions, setPortions] = useState('1');
  const [items, setItems] = useState<RecipeIngredientItem[]>([]);
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<FoodItem[]>([]);
  const [selectedIng, setSelectedIng] = useState<FoodItem | null>(null);
  const [ingGrams, setIngGrams] = useState('100');
  const [ingServingLabel, setIngServingLabel] = useState('100 g');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingRecipe) {
      setName(editingRecipe.name);
      const multi = editingRecipe.servings.find((s) => s.label.includes('/'));
      if (multi) {
        const match = /1\/(\d+)/.exec(multi.label);
        setPortions(match ? match[1] : '1');
      } else {
        setPortions('1');
      }
      setItems(editingRecipe.items || []);
    } else {
      setName('');
      setPortions('1');
      setItems([]);
    }
    setQuery('');
    setSelectedIng(null);
  }, [open, editingRecipe]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const res = await apiFetch(
          `/api/foods?q=${encodeURIComponent(query)}&limit=30`,
          { cache: 'no-store' }
        );
        const data = await res.json();
        if (active) {
          setSearchResults((data.foods || []).filter((f: FoodItem) => f.source !== 'recipe'));
        }
      } catch {
        // ignore
      }
    }, 150);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [open, query]);

  const agg = useMemo(() => aggregateRecipeMacros(items), [items]);
  const portionCount = Math.max(1, Math.round(Number(portions) || 1));

  if (!open) return null;

  function pickIngredient(food: FoodItem) {
    setSelectedIng(food);
    const defaultServing = food.servings[0];
    if (defaultServing) {
      setIngGrams(String(defaultServing.grams));
      setIngServingLabel(defaultServing.label);
    } else {
      setIngGrams('100');
      setIngServingLabel(`100 ${food.base_unit}`);
    }
  }

  function addIngredientToList() {
    if (!selectedIng) return;
    const grams = Math.max(1, Number(ingGrams) || 100);
    const macros = calculateFoodMacros(selectedIng, grams);
    setItems((prev) => [
      ...prev,
      {
        ingredient_food_id: selectedIng.id,
        ingredient_name: selectedIng.name,
        serving_label: ingServingLabel || `${grams} ${selectedIng.base_unit}`,
        serving_qty: 1,
        grams,
        calories: macros.calories,
        protein_g: macros.protein_g,
        carbs_g: macros.carbs_g,
        fat_g: macros.fat_g,
        fiber_g: macros.fiber_g,
      },
    ]);
    setSelectedIng(null);
    setQuery('');
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      toast(t('Tarif adı girin.'), 'error');
      return;
    }
    if (items.length === 0) {
      toast(t('En az bir malzeme ekleyin.'), 'error');
      return;
    }
    setSaving(true);
    try {
      const url = editingRecipe ? `/api/foods/${encodeURIComponent(editingRecipe.id)}` : '/api/foods';
      const method = editingRecipe ? 'PATCH' : 'POST';
      const res = await apiFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'recipe',
          name: name.trim(),
          portions: portionCount,
          category: 'meal',
          items,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || t('Tarif kaydedilemedi.'), 'error');
        return;
      }
      toast(t('Tarif kaydedildi.'), 'success');
      onSaved(data.food);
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
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ChefHat className="h-5 w-5 text-accent-text" />
            <h2 className="text-base font-semibold text-fg">
              {editingRecipe ? t('Tarifi Düzenle') : t('Yeni Tarif / Hazır Öğün')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted hover:bg-subtle hover:text-fg"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <label className="mb-1 block text-xs text-muted">{t('Tarif Adı')}</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('Örn: Yulaflı Protein Kase')}
                className="w-full rounded-xl border border-strong bg-input px-3 py-2 text-sm text-fg"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-muted">{t('Porsiyon Sayısı')}</label>
              <input
                type="number"
                min={1}
                max={30}
                value={portions}
                onChange={(e) => setPortions(e.target.value)}
                className="w-full rounded-xl border border-strong bg-input px-3 py-2 text-sm text-fg"
              />
            </div>
          </div>

          {/* Macro Preview */}
          <div className="rounded-xl border border-line bg-subtle/60 p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted">
                {t('Toplam ({g} g)', { g: Math.round(agg.total_grams) })}
              </span>
              <span className="font-semibold text-fg">
                {t('1 porsiyon: {kcal} kcal', { kcal: Math.round(agg.total_calories / portionCount) })}
              </span>
            </div>
            <div className="mt-1.5 grid grid-cols-4 gap-2 text-center text-[11px]">
              <div className="rounded-lg bg-card p-1.5 border border-line">
                <div className="font-semibold text-fg">{Math.round(agg.total_calories / portionCount)}</div>
                <div className="text-muted">{t('kcal/pors')}</div>
              </div>
              <div className="rounded-lg bg-card p-1.5 border border-line">
                <div className="font-semibold text-emerald-500">
                  {(agg.total_protein_g / portionCount).toFixed(1)}g
                </div>
                <div className="text-muted">{t('Protein')}</div>
              </div>
              <div className="rounded-lg bg-card p-1.5 border border-line">
                <div className="font-semibold text-blue-500">
                  {(agg.total_carbs_g / portionCount).toFixed(1)}g
                </div>
                <div className="text-muted">{t('Karb')}</div>
              </div>
              <div className="rounded-lg bg-card p-1.5 border border-line">
                <div className="font-semibold text-amber-500">
                  {(agg.total_fat_g / portionCount).toFixed(1)}g
                </div>
                <div className="text-muted">{t('Yağ')}</div>
              </div>
            </div>
          </div>

          {/* Added Ingredients */}
          {items.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-fg-secondary">
                {t('Malzemeler ({n})', { n: items.length })}
              </div>
              {items.map((it, idx) => (
                <div
                  key={`${it.ingredient_name}-${idx}`}
                  className="flex items-center justify-between rounded-xl border border-line bg-subtle/40 px-3 py-2 text-xs"
                >
                  <div className="min-w-0 flex-1 pr-2">
                    <div className="truncate font-medium text-fg">{it.ingredient_name}</div>
                    <div className="text-[11px] text-muted">
                      {it.grams} g · {Math.round(it.calories)} kcal · {t('P {p}g · K {c}g · Y {f}g', { p: it.protein_g, c: it.carbs_g, f: it.fat_g })}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                    className="rounded-lg p-1.5 text-muted hover:bg-subtle hover:text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Ingredient Search & Picker */}
          <div className="rounded-xl border border-line bg-subtle/40 p-2.5 space-y-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('Malzeme ara ve ekle (yulaf, süt, yumurta...)')}
                className="w-full rounded-lg border border-strong bg-input pl-8 pr-3 py-1.5 text-xs text-fg"
              />
            </div>

            {selectedIng ? (
              <div className="rounded-lg border border-accent/40 bg-card p-2.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-fg">{selectedIng.name}</span>
                  <button
                    type="button"
                    onClick={() => setSelectedIng(null)}
                    className="text-xs text-muted hover:text-fg"
                  >
                    {t('food::Değiştir')}
                  </button>
                </div>
                <div className="flex flex-wrap gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIngGrams('100');
                      setIngServingLabel(`100 ${selectedIng.base_unit}`);
                    }}
                    className="rounded-md border border-line bg-subtle px-2 py-0.5 text-[11px] text-fg-secondary"
                  >
                    100 {selectedIng.base_unit}
                  </button>
                  {selectedIng.servings.map((s) => (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => {
                        setIngGrams(String(s.grams));
                        setIngServingLabel(s.label);
                      }}
                      className="rounded-md border border-line bg-subtle px-2 py-0.5 text-[11px] text-fg-secondary"
                    >
                      {s.label} ({s.grams}{selectedIng.base_unit})
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    step="1"
                    value={ingGrams}
                    onChange={(e) => {
                      setIngGrams(e.target.value);
                      setIngServingLabel(`${e.target.value} ${selectedIng.base_unit}`);
                    }}
                    className="w-24 rounded-lg border border-strong bg-input px-2.5 py-1.5 text-xs text-fg"
                  />
                  <span className="text-xs text-muted">{selectedIng.base_unit}</span>
                  <button
                    type="button"
                    onClick={addIngredientToList}
                    className="ml-auto inline-flex items-center gap-1 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {t('Malzeme Ekle')}
                  </button>
                </div>
              </div>
            ) : (
              <div className="max-h-36 space-y-1 overflow-y-auto">
                {searchResults.slice(0, 12).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => pickIngredient(f)}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs hover:bg-subtle"
                  >
                    <span className="truncate font-medium text-fg">{f.name}</span>
                    <span className="ml-2 shrink-0 text-[11px] text-muted">
                      {Math.round(f.calories_per_100)} kcal/100{f.base_unit}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-line bg-subtle py-2.5 text-sm font-medium text-fg-secondary"
            >
              {t('İptal')}
            </button>
            <button
              type="submit"
              disabled={saving || items.length === 0}
              className="flex-1 rounded-xl bg-accent py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {saving ? t('Kaydediliyor...') : t('Tarifi Kaydet')}
            </button>
          </div>
        </form>
      </div>
    </ViewportPortal>
  );
}
