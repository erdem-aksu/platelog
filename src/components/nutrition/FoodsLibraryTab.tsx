'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Archive,
  ChefHat,
  Edit3,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { FOOD_CATEGORY_LABELS, FOOD_SOURCE_LABELS } from '@/lib/nutrition';
import { useDialog } from '@/components/DialogProvider';
import { ViewportPortal } from '@/components/ViewportPortal';
import { FoodsListSkeleton } from '@/components/Skeleton';
import { RecipeBuilderModal } from './RecipeBuilderModal';
import type { FoodCategory, FoodItem, RecipeFoodItem } from '@/lib/types';
import { apiFetch } from '@/lib/api-client';
import { msg, t } from '@/lib/i18n';

type SourceFilter = 'all' | 'custom' | 'recipe' | 'openfoodfacts' | 'seed';

export function FoodsLibraryTab() {
  const { confirm, toast } = useDialog();
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [showArchived, setShowArchived] = useState(false);

  const [recipeModalOpen, setRecipeModalOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<RecipeFoodItem | null>(null);

  const [foodModalOpen, setFoodModalOpen] = useState(false);
  const [editingFood, setEditingFood] = useState<FoodItem | null>(null);
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [barcode, setBarcode] = useState('');
  const [category, setCategory] = useState<FoodCategory>('other');
  const [baseUnit, setBaseUnit] = useState<'g' | 'ml'>('g');
  const [kcal, setKcal] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');
  const [fiber, setFiber] = useState('');
  const [servingsDraft, setServingsDraft] = useState<Array<{ label: string; grams: string }>>([
    { label: '', grams: '' },
  ]);
  const [saving, setSaving] = useState(false);

  const loadFoods = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set('q', query.trim());
      if (sourceFilter !== 'all') params.set('source', sourceFilter);
      if (showArchived) params.set('includeArchived', '1');
      params.set('limit', '200');
      const res = await apiFetch(`/api/foods?${params.toString()}`, { cache: 'no-store' });
      const data = await res.json();
      const list: FoodItem[] = data.foods || [];
      setFoods(showArchived ? list.filter((f) => f.is_archived) : list);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [query, sourceFilter, showArchived]);

  useEffect(() => {
    const timer = setTimeout(loadFoods, 120);
    return () => clearTimeout(timer);
  }, [loadFoods]);

  function openNewFoodModal() {
    setEditingFood(null);
    setName('');
    setBrand('');
    setBarcode('');
    setCategory('other');
    setBaseUnit('g');
    setKcal('');
    setProtein('');
    setCarbs('');
    setFat('');
    setFiber('');
    setServingsDraft([{ label: '', grams: '' }]);
    setFoodModalOpen(true);
  }

  async function openEditItem(food: FoodItem) {
    if (food.source === 'recipe') {
      const res = await apiFetch(`/api/foods/${encodeURIComponent(food.id)}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setEditingRecipe(data.food as RecipeFoodItem);
        setRecipeModalOpen(true);
      }
      return;
    }
    setEditingFood(food);
    setName(food.name);
    setBrand(food.brand || '');
    setBarcode(food.barcode || '');
    setCategory(food.category);
    setBaseUnit(food.base_unit);
    setKcal(String(food.calories_per_100));
    setProtein(String(food.protein_per_100));
    setCarbs(String(food.carbs_per_100));
    setFat(String(food.fat_per_100));
    setFiber(String(food.fiber_per_100));
    setServingsDraft(
      food.servings.length > 0
        ? food.servings.map((s) => ({ label: s.label, grams: String(s.grams) }))
        : [{ label: '', grams: '' }]
    );
    setFoodModalOpen(true);
  }

  async function handleSaveFood(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      toast(t('Besin adı zorunludur.'), 'error');
      return;
    }
    setSaving(true);
    try {
      const servings = servingsDraft
        .filter((s) => s.label.trim() && Number(s.grams) > 0)
        .map((s) => ({ label: s.label.trim(), grams: Number(s.grams) }));

      const url = editingFood ? `/api/foods/${encodeURIComponent(editingFood.id)}` : '/api/foods';
      const method = editingFood ? 'PATCH' : 'POST';
      const res = await apiFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          brand: brand.trim() || null,
          barcode: barcode.trim() || null,
          category,
          base_unit: baseUnit,
          calories_per_100: Number(kcal) || 0,
          protein_per_100: Number(protein) || 0,
          carbs_per_100: Number(carbs) || 0,
          fat_per_100: Number(fat) || 0,
          fiber_per_100: Number(fiber) || 0,
          servings,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        toast(d.error || t('Kaydedilemedi.'), 'error');
        return;
      }
      toast(t('Besin kaydedildi.'), 'success');
      setFoodModalOpen(false);
      await loadFoods();
    } finally {
      setSaving(false);
    }
  }

  async function handleArchiveOrDelete(food: FoodItem) {
    if (food.is_archived) {
      await apiFetch(`/api/foods/${encodeURIComponent(food.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_archived: false }),
      });
      toast(t('Besin geri yüklendi.'), 'success');
      await loadFoods();
      return;
    }

    const ok = await confirm({
      title: food.source === 'seed' ? t('Besini Gizle') : t('Besini Sil / Arşivle'),
      message:
        food.source === 'seed'
          ? t('"{name}" arama listelerinden gizlenecek. İstediğiniz zaman arşivden geri alabilirsiniz.', { name: food.name })
          : t('"{name}" silinecek (geçmiş öğünlerde kullanıldıysa arşivlenir).', { name: food.name }),
      confirmLabel: food.source === 'seed' ? t('Gizle') : t('Sil'),
      tone: 'danger',
    });
    if (!ok) return;

    const res = await apiFetch(`/api/foods/${encodeURIComponent(food.id)}`, { method: 'DELETE' });
    if (res.ok) {
      toast(t('İşlem tamamlandı.'), 'info');
      await loadFoods();
    }
  }

  return (
    <div className="space-y-3">
      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={openNewFoodModal}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-card py-2.5 text-xs font-semibold text-fg hover:border-strong"
        >
          <Plus className="h-4 w-4 text-accent-text" />
          {t('Yeni Besin Oluştur')}
        </button>
        <button
          type="button"
          onClick={() => {
            setEditingRecipe(null);
            setRecipeModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-accent py-2.5 text-xs font-semibold text-white"
        >
          <ChefHat className="h-4 w-4" />
          {t('Yeni Tarif / Öğün')}
        </button>
      </div>

      {/* Search & Filters */}
      <div className="space-y-2">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('Kütüphanede ara...')}
              className="w-full rounded-xl border border-strong bg-input pl-9 pr-3 py-2 text-sm text-fg outline-none focus:border-accent"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowArchived((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-medium ${
              showArchived
                ? 'border-accent bg-accent-soft text-accent-text'
                : 'border-line bg-card text-muted'
            }`}
            title={t('Arşivlenenleri göster')}
          >
            <Archive className="h-4 w-4" />
          </button>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1 text-xs">
          {(
            [
              ['all', msg('Tümü')],
              ['recipe', msg('Tarifler')],
              ['custom', msg('Özel')],
              ['openfoodfacts', msg('Market')],
              ['seed', msg('Temel TR')],
            ] as Array<[SourceFilter, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSourceFilter(key)}
              className={`shrink-0 rounded-full px-3 py-1 font-medium ${
                sourceFilter === key ? 'bg-accent text-white' : 'bg-card border border-line text-muted'
              }`}
            >
              {t(label)}
            </button>
          ))}
        </div>
      </div>

      {/* Foods List */}
      {loading && foods.length === 0 ? (
        <FoodsListSkeleton />
      ) : (
        <div className="space-y-1.5">
          {foods.map((f) => (
            <div
              key={f.id}
              className="flex items-center justify-between gap-2 rounded-2xl border border-line bg-card px-3.5 py-2.5"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-sm font-medium text-fg">{f.name}</span>
                  <span className="shrink-0 rounded bg-subtle px-1.5 py-0.5 text-[10px] font-medium text-muted">
                    {t(FOOD_SOURCE_LABELS[f.source])}
                  </span>
                </div>
                <div className="text-[11px] text-muted">
                  {f.brand ? `${f.brand} · ` : ''}
                  100{f.base_unit}: <strong className="text-fg">{Math.round(f.calories_per_100)} kcal</strong> ·{' '}
                  {t('P {p}g · K {c}g · Y {f}g', { p: f.protein_per_100, c: f.carbs_per_100, f: f.fat_per_100 })}
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => openEditItem(f)}
                  className="rounded-lg p-1.5 text-muted hover:bg-subtle hover:text-fg"
                  aria-label={t('Düzenle')}
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleArchiveOrDelete(f)}
                  className="rounded-lg p-1.5 text-muted hover:bg-subtle hover:text-rose-500"
                  aria-label={f.is_archived ? t('Geri yükle') : t('Sil veya gizle')}
                >
                  {f.is_archived ? (
                    <RotateCcw className="h-3.5 w-3.5 text-emerald-500" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>
          ))}

          {!loading && foods.length === 0 && (
            <div className="rounded-2xl border border-dashed border-line p-6 text-center text-xs text-muted">
              {t('Gösterilecek besin bulunamadı.')}
            </div>
          )}
        </div>
      )}

      {/* Custom/Edit Food Modal */}
      {foodModalOpen && (
        <ViewportPortal
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center sm:p-4"
          onBackClose={() => setEditingFood(null)}
        >
          <div className="max-h-[92%] w-full max-w-md overflow-y-auto rounded-t-2xl border border-line bg-card p-4 shadow-xl sm:rounded-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-semibold text-fg">
                {editingFood ? t('Besini Düzenle') : t('Yeni Özel Besin')}
              </h3>
              <button
                type="button"
                onClick={() => setFoodModalOpen(false)}
                className="rounded-lg p-1.5 text-muted hover:bg-subtle"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveFood} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs text-muted">{t('Besin Adı *')}</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-strong bg-input px-3 py-2 text-sm text-fg"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs text-muted">{t('Marka')}</label>
                  <input
                    type="text"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    className="w-full rounded-xl border border-strong bg-input px-3 py-2 text-xs text-fg"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-muted">{t('Barkod')}</label>
                  <input
                    type="text"
                    value={barcode}
                    onChange={(e) => setBarcode(e.target.value)}
                    className="w-full rounded-xl border border-strong bg-input px-3 py-2 text-xs text-fg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs text-muted">{t('Kategori')}</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as FoodCategory)}
                    className="w-full rounded-xl border border-strong bg-input px-2.5 py-2 text-xs text-fg"
                  >
                    {Object.entries(FOOD_CATEGORY_LABELS).map(([k, l]) => (
                      <option key={k} value={k}>
                        {t(l)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-muted">{t('Baz Birim')}</label>
                  <select
                    value={baseUnit}
                    onChange={(e) => setBaseUnit(e.target.value === 'ml' ? 'ml' : 'g')}
                    className="w-full rounded-xl border border-strong bg-input px-2.5 py-2 text-xs text-fg"
                  >
                    <option value="g">100 g</option>
                    <option value="ml">100 ml</option>
                  </select>
                </div>
              </div>

              <div className="text-[11px] font-medium text-muted">{t('100 {unit} Değerleri', { unit: baseUnit })}</div>
              <div className="grid grid-cols-5 gap-1.5">
                <div>
                  <label className="mb-1 block text-[10px] text-muted">kcal</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={kcal}
                    onChange={(e) => setKcal(e.target.value)}
                    className="w-full rounded-lg border border-strong bg-input px-2 py-1.5 text-xs text-fg"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] text-emerald-500">P</label>
                  <input
                    type="number"
                    step="0.1"
                    value={protein}
                    onChange={(e) => setProtein(e.target.value)}
                    className="w-full rounded-lg border border-strong bg-input px-2 py-1.5 text-xs text-fg"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] text-blue-500">{t('macro::K')}</label>
                  <input
                    type="number"
                    step="0.1"
                    value={carbs}
                    onChange={(e) => setCarbs(e.target.value)}
                    className="w-full rounded-lg border border-strong bg-input px-2 py-1.5 text-xs text-fg"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] text-amber-500">{t('macro::Y')}</label>
                  <input
                    type="number"
                    step="0.1"
                    value={fat}
                    onChange={(e) => setFat(e.target.value)}
                    className="w-full rounded-lg border border-strong bg-input px-2 py-1.5 text-xs text-fg"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] text-muted">{t('Lif')}</label>
                  <input
                    type="number"
                    step="0.1"
                    value={fiber}
                    onChange={(e) => setFiber(e.target.value)}
                    className="w-full rounded-lg border border-strong bg-input px-2 py-1.5 text-xs text-fg"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted">{t('Porsiyonlar')}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setServingsDraft((prev) => [...prev, { label: '', grams: '' }])
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-accent-soft px-2.5 py-1 text-[11px] font-semibold text-accent-text hover:bg-accent/20"
                  >
                    <Plus className="h-3 w-3" />
                    {t('Porsiyon Ekle')}
                  </button>
                </div>

                <div className="space-y-1.5">
                  {servingsDraft.map((srv, idx) => (
                    <div key={idx} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={srv.label}
                        onChange={(e) =>
                          setServingsDraft((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, label: e.target.value } : item
                            )
                          )
                        }
                        placeholder={t('Örn: Orta boy')}
                        className="flex-1 rounded-xl border border-strong bg-input px-3 py-2 text-xs text-fg"
                      />
                      <input
                        type="number"
                        step="0.1"
                        value={srv.grams}
                        onChange={(e) =>
                          setServingsDraft((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, grams: e.target.value } : item
                            )
                          )
                        }
                        placeholder={baseUnit}
                        className="w-24 rounded-xl border border-strong bg-input px-3 py-2 text-xs text-fg"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setServingsDraft((prev) =>
                            prev.length === 1
                              ? [{ label: '', grams: '' }]
                              : prev.filter((_, i) => i !== idx)
                          )
                        }
                        className="rounded-lg p-2 text-muted hover:bg-subtle hover:text-rose-500"
                        aria-label={t('Porsiyonu sil')}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setFoodModalOpen(false)}
                  className="flex-1 rounded-xl border border-line bg-subtle py-2.5 text-xs font-medium text-fg-secondary"
                >
                  {t('İptal')}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 rounded-xl bg-accent py-2.5 text-xs font-semibold text-white"
                >
                  {saving ? t('Kaydediliyor...') : t('Kaydet')}
                </button>
              </div>
            </form>
          </div>
        </ViewportPortal>
      )}

      <RecipeBuilderModal
        open={recipeModalOpen}
        editingRecipe={editingRecipe}
        onClose={() => setRecipeModalOpen(false)}
        onSaved={() => {
          loadFoods();
        }}
      />
    </div>
  );
}
