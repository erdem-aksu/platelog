'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Check,
  ChevronDown,
  Disc,
  Dumbbell,
  Edit2,
  Layers,
  Minus,
  Plus,
  RotateCcw,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useProfile } from '@/components/ProfileProvider';
import { useDialog } from '@/components/DialogProvider';
import { t } from '@/lib/i18n';
import { displayName, formatKg, safeUuid } from '@/lib/labels';
import {
  DEFAULT_BAR_INVENTORY,
  DEFAULT_PLATE_INVENTORY,
  DEFAULT_STATION_PRESETS,
  computeFreePlates,
  computeStationWeight,
  filterInventoryByBore,
  formatBarOptionLabel,
  getBarOption,
  getPlateStyle,
  normalizeBarInventory,
  normalizePlateInventory,
  normalizeStationPresets,
  resolvePlateBore,
} from '@/lib/plates';
import type {
  BarInventoryItem,
  PlateBoreFilter,
  PlateBoreType,
  PlateInventoryItem,
  StationPreset,
} from '@/lib/types';

interface PlateInventoryEditorProps {
  onOpenCalculator?: () => void;
}

interface BarDraftRow {
  id: string;
  name: string;
  bar_weight_kg: string;
  bore: PlateBoreFilter;
  single_sided: boolean;
  max_load_kg: string;
  supports_pair: boolean;
}

interface StationDraftRow {
  id: string;
  name: string;
  bar_id: string;
  quantity: number;
  plates_per_side: number[];
  usage: string;
}

function toBarDrafts(items: BarInventoryItem[]): BarDraftRow[] {
  return items.map((b) => ({
    id: b.id,
    name: b.name,
    bar_weight_kg: formatKg(b.bar_weight_kg),
    bore: b.bore,
    single_sided: Boolean(b.single_sided),
    max_load_kg:
      b.max_load_kg !== null && b.max_load_kg !== undefined && b.max_load_kg > 0
        ? formatKg(b.max_load_kg)
        : '',
    supports_pair: Boolean(b.supports_pair),
  }));
}

function fromBarDrafts(drafts: BarDraftRow[]): BarInventoryItem[] {
  return normalizeBarInventory(
    drafts.map((d) => {
      const w = Number(d.bar_weight_kg.replace(',', '.'));
      const m = d.max_load_kg.trim() !== '' ? Number(d.max_load_kg.replace(',', '.')) : null;
      return {
        id: d.id,
        name: d.name.trim() || 'Bar',
        bar_weight_kg: Number.isFinite(w) && w >= 0 ? w : 0,
        bore: d.bore,
        single_sided: d.single_sided,
        max_load_kg: m !== null && Number.isFinite(m) && m > 0 ? m : null,
        supports_pair: d.single_sided ? false : d.supports_pair,
      };
    })
  );
}

function toStationDrafts(items: StationPreset[]): StationDraftRow[] {
  return items.map((s) => ({
    id: s.id,
    name: s.name,
    bar_id: s.bar_id,
    quantity: Math.max(1, s.quantity),
    plates_per_side: [...s.plates_per_side],
    usage: s.usage || '',
  }));
}

function fromStationDrafts(drafts: StationDraftRow[]): StationPreset[] {
  return normalizeStationPresets(
    drafts.map((d) => ({
      id: d.id,
      name: d.name.trim() || t('Sabit İstasyon'),
      bar_id: d.bar_id,
      quantity: d.quantity,
      plates_per_side: d.plates_per_side,
      usage: d.usage.trim() || null,
    }))
  );
}

export function PlateInventoryEditor({ onOpenCalculator }: PlateInventoryEditorProps) {
  const { confirm } = useDialog();
  const {
    profiles,
    gyms,
    activeProfile,
    activeGym,
    setProfileActiveGym,
    createGym,
    updateGym,
    deleteGym,
    setProfilePlateInventory,
    setProfileBarInventory,
    setProfileStationPresets,
  } = useProfile();

  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'plates' | 'bars' | 'stations'>('plates');
  const [newWeight, setNewWeight] = useState('');
  const [newCount, setNewCount] = useState('2');
  const [newPlateBore, setNewPlateBore] = useState<PlateBoreType>('wide');
  const [savedNotice, setSavedNotice] = useState(false);
  const timerRef = useRef<number | null>(null);

  const [addingGym, setAddingGym] = useState(false);
  const [newGymName, setNewGymName] = useState('');
  const [newGymPreset, setNewGymPreset] = useState<'commercial' | 'home' | 'copy'>('commercial');
  const [renamingGym, setRenamingGym] = useState(false);
  const [gymNameInput, setGymNameInput] = useState('');

  const sharedProfileNames = useMemo(() => {
    if (!activeGym) return [];
    return profiles
      .filter((p) => p.active_gym_id === activeGym.id)
      .map((p) => displayName(p.name));
  }, [profiles, activeGym]);

  const inventory = useMemo(
    () => activeProfile?.plate_inventory ?? DEFAULT_PLATE_INVENTORY,
    [activeProfile?.plate_inventory]
  );

  const bars = useMemo(
    () =>
      activeProfile?.bar_inventory && activeProfile.bar_inventory.length > 0
        ? activeProfile.bar_inventory
        : DEFAULT_BAR_INVENTORY,
    [activeProfile?.bar_inventory]
  );

  const stations = useMemo(
    () => activeProfile?.station_presets ?? DEFAULT_STATION_PRESETS,
    [activeProfile?.station_presets]
  );

  const [barDrafts, setBarDrafts] = useState<BarDraftRow[]>(() => toBarDrafts(bars));
  const [newBarName, setNewBarName] = useState('');
  const [newBarWeight, setNewBarWeight] = useState('2');
  const [newBarBore, setNewBarBore] = useState<PlateBoreFilter>('wide');
  const [newBarSingleSided, setNewBarSingleSided] = useState(false);

  const [stationDrafts, setStationDrafts] = useState<StationDraftRow[]>(() =>
    toStationDrafts(stations)
  );
  const [newStationName, setNewStationName] = useState('');
  const [newStationBarId, setNewStationBarId] = useState<string>(bars[0]?.id || 'barbell');
  const [newStationQty, setNewStationQty] = useState<number>(1);

  useEffect(() => {
    setBarDrafts(toBarDrafts(bars));
  }, [bars]);

  useEffect(() => {
    setStationDrafts(toStationDrafts(stations));
  }, [stations]);

  const freeSummary = useMemo(
    () => computeFreePlates(inventory, bars, fromStationDrafts(stationDrafts)),
    [inventory, bars, stationDrafts]
  );

  const totals = useMemo(() => {
    let count = 0;
    let weight = 0;
    for (const item of inventory) {
      count += item.count;
      weight += item.weight_kg * item.count;
    }
    return {
      count,
      weight: Math.round(weight * 100) / 100,
    };
  }, [inventory]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  function flashSaved() {
    setSavedNotice(true);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => setSavedNotice(false), 1800);
  }

  async function persistPlates(next: PlateInventoryItem[]) {
    await setProfilePlateInventory(normalizePlateInventory(next));
    flashSaved();
  }

  async function persistBars(nextDrafts: BarDraftRow[]) {
    const normalized = fromBarDrafts(nextDrafts);
    if (normalized.length === 0) return;
    setBarDrafts(toBarDrafts(normalized));
    await setProfileBarInventory(normalized);
    flashSaved();
  }

  async function persistStations(nextDrafts: StationDraftRow[]) {
    const normalized = fromStationDrafts(nextDrafts);
    setStationDrafts(toStationDrafts(normalized));
    await setProfileStationPresets(normalized);
    flashSaved();
  }

  function matchesPlate(item: PlateInventoryItem, weightKg: number, bore: PlateBoreType): boolean {
    return Math.abs(item.weight_kg - weightKg) < 0.001 && resolvePlateBore(item) === bore;
  }

  function adjustCount(weightKg: number, bore: PlateBoreType, delta: number) {
    const next = inventory
      .map((item) =>
        matchesPlate(item, weightKg, bore)
          ? { ...item, bore, count: Math.max(0, item.count + delta) }
          : item
      )
      .filter((item) => item.count > 0);
    persistPlates(next);
  }

  function setExactCount(weightKg: number, bore: PlateBoreType, rawValue: string) {
    const parsed = Math.floor(Number(rawValue));
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    const next = inventory.map((item) =>
      matchesPlate(item, weightKg, bore) ? { ...item, bore, count: parsed } : item
    );
    persistPlates(next);
  }

  function togglePlateBore(weightKg: number, currentBore: PlateBoreType) {
    const targetBore: PlateBoreType = currentBore === 'wide' ? 'narrow' : 'wide';
    const next = inventory.map((item) =>
      matchesPlate(item, weightKg, currentBore) ? { ...item, bore: targetBore } : item
    );
    persistPlates(next);
  }

  function removePlate(weightKg: number, bore: PlateBoreType) {
    const next = inventory.filter((item) => !matchesPlate(item, weightKg, bore));
    persistPlates(next);
  }

  function handleAddPlate(e: React.FormEvent) {
    e.preventDefault();
    const w = Math.round(Number(newWeight.replace(',', '.')) * 100) / 100;
    const c = Math.floor(Number(newCount));
    if (!Number.isFinite(w) || w <= 0 || !Number.isFinite(c) || c <= 0) return;

    const merged = [...inventory, { weight_kg: w, count: c, bore: newPlateBore }];
    setNewWeight('');
    setNewCount('2');
    persistPlates(merged);
  }

  function updateBarDraft(id: string, patch: Partial<BarDraftRow>, saveNow = false) {
    const next = barDrafts.map((b) => (b.id === id ? { ...b, ...patch } : b));
    setBarDrafts(next);
    if (saveNow) {
      persistBars(next);
    }
  }

  function adjustBarWeight(id: string, delta: number) {
    const next = barDrafts.map((b) => {
      if (b.id !== id) return b;
      const cur = Number(b.bar_weight_kg.replace(',', '.'));
      const base = Number.isFinite(cur) ? cur : 0;
      const updated = Math.min(100, Math.max(0, Math.round((base + delta) * 100) / 100));
      return { ...b, bar_weight_kg: formatKg(updated) };
    });
    persistBars(next);
  }

  function removeBar(id: string) {
    if (barDrafts.length <= 1) return;
    const next = barDrafts.filter((b) => b.id !== id);
    persistBars(next);
  }

  function handleAddBar(e: React.FormEvent) {
    e.preventDefault();
    const name = newBarName.trim();
    if (!name) return;
    const w = Math.round(Number(newBarWeight.replace(',', '.')) * 100) / 100;
    const safeWeight = Number.isFinite(w) && w >= 0 ? Math.min(100, w) : 0;

    const next: BarDraftRow[] = [
      ...barDrafts,
      {
        id: `bar-${safeUuid().slice(0, 8)}`,
        name,
        bar_weight_kg: formatKg(safeWeight),
        bore: newBarBore,
        single_sided: newBarSingleSided,
        max_load_kg: '',
        supports_pair: !newBarSingleSided && ['dambıl', 'dumbbell'].some((part) => name.toLocaleLowerCase('tr-TR').includes(part)),
      },
    ];
    setNewBarName('');
    setNewBarWeight('2');
    setNewBarBore('wide');
    setNewBarSingleSided(false);
    persistBars(next);
  }

  function updateStationDraft(id: string, patch: Partial<StationDraftRow>, saveNow = false) {
    const next = stationDrafts.map((s) => (s.id === id ? { ...s, ...patch } : s));
    setStationDrafts(next);
    if (saveNow) {
      persistStations(next);
    }
  }

  function addPlateToStation(stationId: string, weightKg: number) {
    const next = stationDrafts.map((s) =>
      s.id === stationId
        ? { ...s, plates_per_side: [...s.plates_per_side, weightKg].sort((a, b) => b - a) }
        : s
    );
    persistStations(next);
  }

  function removePlateFromStation(stationId: string, plateIdx: number) {
    const next = stationDrafts.map((s) =>
      s.id === stationId
        ? { ...s, plates_per_side: s.plates_per_side.filter((_, i) => i !== plateIdx) }
        : s
    );
    persistStations(next);
  }

  function removeStation(stationId: string) {
    const next = stationDrafts.filter((s) => s.id !== stationId);
    persistStations(next);
  }

  function handleAddStation(e: React.FormEvent) {
    e.preventDefault();
    const name = newStationName.trim();
    if (!name) return;
    const validBarId = bars.some((b) => b.id === newStationBarId)
      ? newStationBarId
      : (bars[0]?.id ?? 'barbell');
    const next: StationDraftRow[] = [
      ...stationDrafts,
      {
        id: `station-${safeUuid().slice(0, 8)}`,
        name,
        bar_id: validBarId,
        quantity: newStationQty,
        plates_per_side: [],
        usage: '',
      },
    ];
    setNewStationName('');
    setNewStationQty(1);
    persistStations(next);
  }

  async function handleCreateGym(e: React.FormEvent) {
    e.preventDefault();
    const name = newGymName.trim();
    if (!name) return;
    const created = await createGym({
      name,
      preset: newGymPreset === 'copy' ? undefined : newGymPreset,
      copy_from_gym_id: newGymPreset === 'copy' ? activeGym?.id : undefined,
      activate: true,
    });
    if (created) {
      setNewGymName('');
      setAddingGym(false);
      flashSaved();
    }
  }

  async function handleDetachProfileFromSharedGym() {
    if (!activeGym || !activeProfile || sharedProfileNames.length <= 1) return;
    const profileName = displayName(activeProfile.name);
    const newName = t('{name} Salonu', { name: profileName });
    const ok = await confirm({
      title: t('Ortak Salondan Ayrıl'),
      message: t(
        '"{profile}" profili "{gym}" paylaşımından ayrılıp mevcut ekipmanın bağımsız bir kopyasını ("{copy}") alsın mı? Diğer profiller "{gym}" salonunu kullanmaya devam eder.',
        { profile: profileName, gym: displayName(activeGym.name), copy: newName }
      ),
      confirmLabel: t('Ayır'),
    });
    if (!ok) return;
    const created = await createGym({
      name: newName,
      copy_from_gym_id: activeGym.id,
      activate: true,
    });
    if (created) {
      flashSaved();
    }
  }

  async function handleRenameGym(e: React.FormEvent) {
    e.preventDefault();
    if (!activeGym || !gymNameInput.trim()) return;
    await updateGym(activeGym.id, { name: gymNameInput.trim() });
    setRenamingGym(false);
    flashSaved();
  }

  async function handleDeleteGym() {
    if (!activeGym || gyms.length <= 1) return;
    const ok = await confirm({
      title: t('Salonu Sil'),
      message: t(
        '"{gym}" salonunu silmek istediğinize emin misiniz? Bu salonu kullanan profiller diğer salona aktarılır.',
        { gym: displayName(activeGym.name) }
      ),
      confirmLabel: t('Sil'),
      tone: 'danger',
    });
    if (!ok) return;
    const deleted = await deleteGym(activeGym.id);
    if (deleted) flashSaved();
  }

  const header = (
    <div className="flex items-center justify-between gap-2">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex min-w-0 flex-1 items-center gap-2 text-left"
      >
        {tab === 'plates' ? (
          <Disc className="h-4 w-4 shrink-0 text-accent-text" />
        ) : tab === 'bars' ? (
          <Dumbbell className="h-4 w-4 shrink-0 text-accent-text" />
        ) : (
          <Layers className="h-4 w-4 shrink-0 text-accent-text" />
        )}
        <h2 className="truncate text-xs font-bold uppercase tracking-wider text-muted">
          {t('Ekipman & Plaka ({name})', {
            name: displayName(activeGym?.name || activeProfile?.name || 'Salon'),
          })}
        </h2>
        <ChevronDown className={`h-4 w-4 shrink-0 text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      <div className="flex items-center gap-2 shrink-0">
        {savedNotice && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-500">
            <Check className="h-3 w-3" />
            {t('Kaydedildi')}
          </span>
        )}
        {open && onOpenCalculator && (
          <button
            type="button"
            onClick={onOpenCalculator}
            className="rounded-lg bg-accent-soft px-2.5 py-1 text-[11px] font-bold text-accent-text hover:opacity-90"
          >
            {t('Hesaplayıcı')}
          </button>
        )}
      </div>
    </div>
  );

  if (!open) {
    return <section className="rounded-2xl border border-line bg-card p-4">{header}</section>;
  }

  return (
    <section className="rounded-2xl border border-line bg-card p-4 space-y-3">
      {header}

      {/* Shared Gym Switcher & Settings */}
      <div className="rounded-xl border border-line bg-subtle/40 p-2.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <Building2 className="h-3.5 w-3.5 shrink-0 text-accent-text" />
            {renamingGym && activeGym ? (
              <form onSubmit={handleRenameGym} className="flex flex-1 items-center gap-1">
                <input
                  type="text"
                  value={gymNameInput}
                  onChange={(e) => setGymNameInput(e.target.value)}
                  className="min-w-0 flex-1 rounded-lg border border-line bg-input px-2 py-1 text-xs font-semibold text-fg outline-none focus:border-accent"
                  autoFocus
                />
                <button
                  type="submit"
                  className="rounded-lg bg-accent px-2 py-1 text-[11px] font-bold text-white"
                >
                  {t('Kaydet')}
                </button>
                <button
                  type="button"
                  onClick={() => setRenamingGym(false)}
                  className="rounded-lg bg-card px-2 py-1 text-[11px] text-muted"
                >
                  {t('İptal')}
                </button>
              </form>
            ) : (
              <select
                value={activeGym?.id || activeProfile?.active_gym_id || 'home'}
                onChange={(e) => {
                  setProfileActiveGym(e.target.value);
                  flashSaved();
                }}
                aria-label={t('Aktif salon veya alan seç')}
                className="min-w-0 flex-1 rounded-lg border border-line bg-card px-2.5 py-1 text-xs font-bold text-fg outline-none focus:border-accent"
              >
                {gyms.map((g) => (
                  <option key={g.id} value={g.id}>
                    {displayName(g.name)}
                  </option>
                ))}
              </select>
            )}
          </div>

          {!renamingGym && activeGym && (
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setGymNameInput(activeGym.name);
                  setRenamingGym(true);
                }}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-line bg-card text-muted hover:text-fg"
                title={t('Salon adını düzenle')}
              >
                <Edit2 className="h-3 w-3" />
              </button>
              {gyms.length > 1 && (
                <button
                  type="button"
                  onClick={handleDeleteGym}
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-line bg-card text-muted hover:text-red-500"
                  title={t('Salonu sil')}
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setAddingGym((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg bg-card border border-line px-2 py-1 text-[11px] font-bold text-accent-text hover:border-accent/50"
              >
                <Plus className="h-3 w-3" />
                {t('Salon')}
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-1.5 text-muted">
            <Users className="h-3 w-3 shrink-0" />
            {sharedProfileNames.length > 1 ? (
              <>
                <span>
                  {t('Ortak kullananlar:')}{' '}
                  <strong className="text-fg-secondary">{sharedProfileNames.join(', ')}</strong>
                </span>
                <button
                  type="button"
                  onClick={handleDetachProfileFromSharedGym}
                  className="rounded-md border border-line bg-card px-1.5 py-0.5 text-[10px] font-bold text-accent-text hover:border-accent/50"
                  title={t('Bu profil için mevcut ekipmanın bağımsız bir kopyasını oluştur ve ortaklıktan ayır')}
                >
                  {t('Bu profili ayır')}
                </button>
              </>
            ) : (
              <span>
                {t('Kullanan:')}{' '}
                <strong className="text-fg-secondary">
                  {sharedProfileNames[0] || (activeProfile ? displayName(activeProfile.name) : '')}
                </strong>
              </span>
            )}
          </div>

          {activeGym && (
            <label className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-fg-secondary">
              <input
                type="checkbox"
                checked={Boolean(activeGym.fixed_dumbbells)}
                onChange={(e) => {
                  updateGym(activeGym.id, { fixed_dumbbells: e.target.checked });
                  flashSaved();
                }}
                className="h-3.5 w-3.5 rounded border-line accent-accent"
              />
              <span>{t('Hazır Döküm Dambıl')}</span>
            </label>
          )}
        </div>

        {addingGym && (
          <form onSubmit={handleCreateGym} className="space-y-2 border-t border-line pt-2">
            <input
              type="text"
              value={newGymName}
              onChange={(e) => setNewGymName(e.target.value)}
              placeholder={t('Salon adı (örn. Ticari Salon)')}
              className="w-full rounded-lg border border-line bg-input px-2.5 py-1.5 text-xs font-semibold text-fg outline-none focus:border-accent"
              autoFocus
            />
            <div className="grid grid-cols-12 gap-1.5">
              <select
                value={newGymPreset}
                onChange={(e) => setNewGymPreset(e.target.value as 'commercial' | 'home' | 'copy')}
                className="col-span-8 rounded-lg border border-line bg-card px-2 py-1.5 text-[11px] font-medium text-fg-secondary outline-none focus:border-accent"
              >
                <option value="commercial">{t('Ticari Salon (20 kg Bar + Hazır Dambıl)')}</option>
                <option value="copy">{t('Mevcut Salondan Kopyala')}</option>
                <option value="home">{t('Ev Salonu (Varsayılan Plaka & İstasyon)')}</option>
              </select>
              <button
                type="submit"
                className="col-span-4 rounded-lg bg-accent px-2 py-1.5 text-[11px] font-bold text-white hover:opacity-90"
              >
                {t('Oluştur')}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Plates | Bars | Stations Tabs */}
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-subtle p-1">
        <button
          type="button"
          onClick={() => setTab('plates')}
          className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-bold transition-colors ${
            tab === 'plates' ? 'bg-accent text-white' : 'text-muted hover:text-fg'
          }`}
        >
          <Disc className="h-3.5 w-3.5" />
          {t('Plakalar ({n})', { n: totals.count })}
        </button>
        <button
          type="button"
          onClick={() => setTab('bars')}
          className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-bold transition-colors ${
            tab === 'bars' ? 'bg-accent text-white' : 'text-muted hover:text-fg'
          }`}
        >
          <Dumbbell className="h-3.5 w-3.5" />
          {t('Barlar ({n})', { n: bars.length })}
        </button>
        <button
          type="button"
          onClick={() => setTab('stations')}
          className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-bold transition-colors ${
            tab === 'stations' ? 'bg-accent text-white' : 'text-muted hover:text-fg'
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          {t('İstasyon ({n})', { n: stations.length })}
        </button>
      </div>

      {tab === 'plates' && (
        <>
          <p className="text-[11px] text-muted">
            {t('Elindeki toplam plaka sayılarını gir (örn: 4× 7.5 kg). Plaka hesaplayıcı ve şeritler yalnızca kayıtlı plakalarınla hesaplama yapar.')}
          </p>

          {inventory.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line bg-subtle/40 p-3 text-center text-xs text-muted">
              {t('Henüz kayıtlı plaka yok. Aşağıdan yeni ağırlık ekleyebilir veya varsayılana dönebilirsin.')}
            </div>
          ) : (
            <div className="space-y-1.5">
              {inventory.map((item) => {
                const bore = resolvePlateBore(item);
                const style = getPlateStyle(item.weight_kg);
                const perSideMax = Math.floor(item.count / 2);
                return (
                  <div
                    key={`${item.weight_kg}-${bore}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-line bg-subtle/50 px-2.5 py-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`inline-flex min-w-14 shrink-0 items-center justify-center rounded-lg px-2 py-1 text-xs font-extrabold shadow-xs ${style.bg}`}
                      >
                        {formatKg(item.weight_kg)} kg
                      </span>
                      <div className="min-w-0 space-y-0.5">
                        <button
                          type="button"
                          onClick={() => togglePlateBore(item.weight_kg, bore)}
                          className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold transition-colors ${
                            bore === 'wide'
                              ? 'bg-accent-soft text-accent-text hover:opacity-85'
                              : 'bg-amber-500/15 text-amber-500 hover:opacity-85'
                          }`}
                          title={t('Delik tipini değiştirmek için tıkla')}
                        >
                          {t(bore === 'wide' ? 'Geniş delik' : 'Dar delik')}
                        </button>
                        <div className="text-[10px] text-muted truncate">
                          {perSideMax > 0
                            ? t('Her yana maks {n}', { n: perSideMax })
                            : t('Yalnızca tek taraf / pim')}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => adjustCount(item.weight_kg, bore, -1)}
                        disabled={item.count <= 1}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-line bg-card text-fg-secondary hover:text-fg disabled:opacity-40"
                        title={t('Azalt')}
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <input
                        type="number"
                        min={1}
                        max={999}
                        inputMode="numeric"
                        value={item.count}
                        onChange={(e) => setExactCount(item.weight_kg, bore, e.target.value)}
                        className="h-7 w-11 rounded-lg border border-line bg-input text-center text-xs font-bold text-fg outline-none focus:border-accent"
                        aria-label={t('{kg} kg plaka adedi', { kg: item.weight_kg })}
                      />
                      <button
                        type="button"
                        onClick={() => adjustCount(item.weight_kg, bore, 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-line bg-card text-fg-secondary hover:text-fg"
                        title={t('Artır')}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removePlate(item.weight_kg, bore)}
                        className="ml-0.5 flex h-7 w-7 items-center justify-center rounded-lg text-muted hover:bg-red-500/15 hover:text-red-500"
                        title={t('Plakayı sil')}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <form onSubmit={handleAddPlate} className="grid grid-cols-12 gap-1.5 pt-1">
            <input
              type="number"
              step="0.25"
              min="0.25"
              inputMode="decimal"
              value={newWeight}
              onChange={(e) => setNewWeight(e.target.value)}
              placeholder={t('Kilo (kg)')}
              className="col-span-3 rounded-xl border border-line bg-input px-2.5 py-2 text-xs font-semibold text-fg outline-none focus:border-accent"
            />
            <input
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              value={newCount}
              onChange={(e) => setNewCount(e.target.value)}
              placeholder={t('Adet')}
              className="col-span-2 rounded-xl border border-line bg-input px-2 py-2 text-center text-xs font-semibold text-fg outline-none focus:border-accent"
            />
            <select
              value={newPlateBore}
              onChange={(e) => setNewPlateBore(e.target.value as PlateBoreType)}
              className="col-span-4 rounded-xl border border-line bg-input px-2 py-2 text-xs font-medium text-fg-secondary outline-none focus:border-accent"
              aria-label={t('Yeni plaka delik tipi')}
            >
              <option value="wide">{t('Geniş delik')}</option>
              <option value="narrow">{t('Dar delik')}</option>
            </select>
            <button
              type="submit"
              className="col-span-3 inline-flex items-center justify-center gap-1 rounded-xl bg-accent px-2 py-2 text-xs font-bold text-white hover:opacity-90"
            >
              <Plus className="h-3.5 w-3.5" />
              {t('Ekle')}
            </button>
          </form>

          <div className="flex items-center justify-between border-t border-line pt-2.5 text-[11px] text-muted">
            <span>
              {t('Toplam:')} <strong className="text-fg">{totals.count}</strong>{' '}
              {t('count::adet', { n: totals.count })} ·{' '}
              <strong className="text-fg">{formatKg(totals.weight)} kg</strong>
            </span>
            <button
              type="button"
              onClick={() => persistPlates(DEFAULT_PLATE_INVENTORY)}
              className="inline-flex items-center gap-1 rounded-lg bg-subtle px-2.5 py-1 font-semibold text-fg-secondary hover:text-fg"
            >
              <RotateCcw className="h-3 w-3" />
              {t('Varsayılan')}
            </button>
          </div>
        </>
      )}

      {tab === 'bars' && (
        <>
          <p className="text-[11px] text-muted">
            {t('Barbell, Z-Bar, dambıl ve pimlerin boş ağırlıklarını ve plaka delik uyumlarını profiline göre özelleştir.')}
          </p>

          <div className="space-y-2">
            {barDrafts.map((bar) => (
              <div
                key={bar.id}
                className="rounded-xl border border-line bg-subtle/50 p-2.5 space-y-2"
              >
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={bar.name}
                    onChange={(e) => updateBarDraft(bar.id, { name: e.target.value })}
                    onBlur={() => persistBars(barDrafts)}
                    placeholder={t('Bar adı')}
                    className="min-w-0 flex-1 rounded-lg border border-line bg-input px-2.5 py-1.5 text-xs font-bold text-fg outline-none focus:border-accent"
                  />

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => adjustBarWeight(bar.id, -0.5)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-line bg-card text-fg-secondary hover:text-fg"
                      title="-0.5 kg"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <div className="relative flex items-center">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step="0.25"
                        inputMode="decimal"
                        value={bar.bar_weight_kg}
                        onChange={(e) => updateBarDraft(bar.id, { bar_weight_kg: e.target.value })}
                        onBlur={() => persistBars(barDrafts)}
                        className="h-7 w-14 rounded-lg border border-line bg-input pr-5 pl-1.5 text-center text-xs font-bold text-fg outline-none focus:border-accent"
                        aria-label={t('{name} boş ağırlığı', { name: displayName(bar.name) })}
                      />
                      <span className="pointer-events-none absolute right-1.5 text-[10px] text-muted">
                        kg
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => adjustBarWeight(bar.id, 0.5)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-line bg-card text-fg-secondary hover:text-fg"
                      title="+0.5 kg"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={barDrafts.length <= 1}
                      onClick={() => removeBar(bar.id)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-muted hover:bg-red-500/15 hover:text-red-500 disabled:opacity-30"
                      title={t('Barı sil')}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  <select
                    value={bar.bore}
                    onChange={(e) =>
                      updateBarDraft(bar.id, { bore: e.target.value as PlateBoreFilter }, true)
                    }
                    className="rounded-lg border border-line bg-card px-2 py-1 text-[11px] font-medium text-fg-secondary outline-none focus:border-accent"
                    aria-label={t('Plaka delik uyumu')}
                  >
                    <option value="wide">{t('Geniş delik')}</option>
                    <option value="narrow">{t('Dar delik')}</option>
                    <option value="all">{t('Tüm plakalar')}</option>
                  </select>

                  <select
                    value={bar.single_sided ? 'single' : 'double'}
                    onChange={(e) =>
                      updateBarDraft(bar.id, { single_sided: e.target.value === 'single' }, true)
                    }
                    className="rounded-lg border border-line bg-card px-2 py-1 text-[11px] font-medium text-fg-secondary outline-none focus:border-accent"
                    aria-label={t('Yükleme tipi')}
                  >
                    <option value="double">{t('Çift taraf')}</option>
                    <option value="single">{t('Tek taraf / Pim')}</option>
                  </select>

                  <input
                    type="number"
                    min={0}
                    max={500}
                    step="0.5"
                    inputMode="decimal"
                    value={bar.max_load_kg}
                    onChange={(e) => updateBarDraft(bar.id, { max_load_kg: e.target.value })}
                    onBlur={() => persistBars(barDrafts)}
                    placeholder={t('Maks yük: Yok')}
                    className="rounded-lg border border-line bg-card px-2 py-1 text-[11px] font-medium text-fg-secondary outline-none focus:border-accent"
                    aria-label={t('Maksimum plaka kapasitesi')}
                  />
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddBar}
            className="space-y-2 rounded-xl border border-dashed border-line bg-subtle/30 p-2.5"
          >
            <div className="grid grid-cols-12 gap-1.5">
              <input
                type="text"
                value={newBarName}
                onChange={(e) => setNewBarName(e.target.value)}
                placeholder={t('Yeni bar (örn. Olimpik Bar)')}
                className="col-span-7 rounded-xl border border-line bg-input px-3 py-2 text-xs font-semibold text-fg outline-none focus:border-accent"
              />
              <input
                type="number"
                step="0.25"
                min="0"
                max="100"
                inputMode="decimal"
                value={newBarWeight}
                onChange={(e) => setNewBarWeight(e.target.value)}
                placeholder={t('Boş kg')}
                className="col-span-5 rounded-xl border border-line bg-input px-3 py-2 text-xs font-semibold text-fg outline-none focus:border-accent"
              />
            </div>
            <div className="grid grid-cols-12 gap-1.5">
              <select
                value={newBarBore}
                onChange={(e) => setNewBarBore(e.target.value as PlateBoreFilter)}
                className="col-span-5 rounded-xl border border-line bg-input px-2.5 py-2 text-xs font-medium text-fg-secondary outline-none focus:border-accent"
              >
                <option value="wide">{t('Geniş delik')}</option>
                <option value="narrow">{t('Dar delik')}</option>
                <option value="all">{t('Tüm plakalar')}</option>
              </select>
              <select
                value={newBarSingleSided ? 'single' : 'double'}
                onChange={(e) => setNewBarSingleSided(e.target.value === 'single')}
                className="col-span-4 rounded-xl border border-line bg-input px-2.5 py-2 text-xs font-medium text-fg-secondary outline-none focus:border-accent"
              >
                <option value="double">{t('Çift taraf')}</option>
                <option value="single">{t('Tek taraf')}</option>
              </select>
              <button
                type="submit"
                className="col-span-3 inline-flex items-center justify-center gap-1 rounded-xl bg-accent px-2 py-2 text-xs font-bold text-white hover:opacity-90"
              >
                <Plus className="h-3.5 w-3.5" />
                {t('Ekle')}
              </button>
            </div>
          </form>

          <div className="flex items-center justify-between border-t border-line pt-2.5 text-[11px] text-muted">
            <span>
              {t('Kayıtlı:')} <strong className="text-fg">{bars.length}</strong>{' '}
              {t('bar / ekipman')}
            </span>
            <button
              type="button"
              onClick={() => persistBars(toBarDrafts(DEFAULT_BAR_INVENTORY))}
              className="inline-flex items-center gap-1 rounded-lg bg-subtle px-2.5 py-1 font-semibold text-fg-secondary hover:text-fg"
            >
              <RotateCcw className="h-3 w-3" />
              {t('Varsayılan')}
            </button>
          </div>
        </>
      )}

      {tab === 'stations' && (
        <>
          <p className="text-[11px] text-muted">
            {t('Evde hazır kurulu bekleyen istasyonlarını tanımla. Plaka hesaplayıcı ve hareket şeritleri önce bu istasyonları ve boştaki plakaları kullanarak en az sök-tak hamlesini önerir.')}
          </p>

          {/* Live Free Plates Banner */}
          <div className="rounded-xl border border-line bg-subtle/40 p-2.5 space-y-1.5 text-[11px]">
            <div className="flex flex-wrap items-center gap-1">
              <span className="font-bold text-fg-secondary">{t('Boştaki Plakalar:')}</span>
              {freeSummary.free.length === 0 ? (
                <span className="text-muted">{t('Tüm plakalar istasyonlarda takılı')}</span>
              ) : (
                freeSummary.free.map((item) => {
                  const bore = resolvePlateBore(item);
                  return (
                    <span
                      key={`${item.weight_kg}-${bore}`}
                      className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400"
                    >
                      {item.count}× {formatKg(item.weight_kg)} kg{' '}
                      <span className="opacity-75">({t(bore === 'wide' ? 'Geniş' : 'Dar')})</span>
                    </span>
                  );
                })
              )}
            </div>
            {freeSummary.shortages.length > 0 && (
              <div className="flex items-start gap-1.5 text-[11px] font-medium text-amber-500">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <span>
                  {t('Envanter aşımı:')}{' '}
                  {freeSummary.shortages
                    .map((s) => t('{n}× {kg} kg eksik', { n: s.missing, kg: formatKg(s.weight_kg) }))
                    .join(', ')}
                </span>
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            {stationDrafts.map((st) => {
              const bar = getBarOption(st.bar_id, bars);
              const { totalWeight } = computeStationWeight(
                {
                  id: st.id,
                  name: st.name,
                  bar_id: st.bar_id,
                  quantity: st.quantity,
                  plates_per_side: st.plates_per_side,
                },
                bars
              );
              const compatibleWeights = Array.from(
                new Set(filterInventoryByBore(inventory, bar.bore).map((o) => o.weight_kg))
              ).sort((a, b) => b - a);

              return (
                <div
                  key={st.id}
                  className="rounded-xl border border-line bg-subtle/50 p-3 space-y-2"
                >
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={st.name}
                      onChange={(e) => updateStationDraft(st.id, { name: e.target.value })}
                      onBlur={() => persistStations(stationDrafts)}
                      placeholder={t('İstasyon adı')}
                      className="min-w-0 flex-1 rounded-lg border border-line bg-input px-2.5 py-1.5 text-xs font-bold text-fg outline-none focus:border-accent"
                    />
                    <span className="shrink-0 rounded-lg bg-emerald-500/15 px-2 py-1 text-[11px] font-extrabold text-emerald-500">
                      {st.quantity > 1 ? `${st.quantity}× ` : ''}
                      {formatKg(totalWeight)} kg
                    </span>
                    <button
                      type="button"
                      onClick={() => removeStation(st.id)}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-red-500/15 hover:text-red-500"
                      title={t('İstasyonu sil')}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-12 gap-1.5">
                    <select
                      value={st.bar_id}
                      onChange={(e) => updateStationDraft(st.id, { bar_id: e.target.value }, true)}
                      className="col-span-8 rounded-lg border border-line bg-card px-2 py-1 text-[11px] font-medium text-fg-secondary outline-none focus:border-accent"
                      aria-label={t('Bağlı bar')}
                    >
                      {bars.map((b) => (
                        <option key={b.id} value={b.id}>
                          {formatBarOptionLabel(b)}
                        </option>
                      ))}
                    </select>
                    <select
                      value={st.quantity}
                      onChange={(e) =>
                        updateStationDraft(st.id, { quantity: Number(e.target.value) }, true)
                      }
                      className="col-span-4 rounded-lg border border-line bg-card px-2 py-1 text-[11px] font-medium text-fg-secondary outline-none focus:border-accent"
                      aria-label={t('İstasyon adedi')}
                    >
                      <option value={1}>{t('1× Tek')}</option>
                      <option value={2}>{t('2× Çift')}</option>
                    </select>
                  </div>

                  {/* Mounted plates per side (tap to remove) */}
                  <div className="space-y-1">
                    <div className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                      {bar.single_sided
                        ? t('Pimde takılı plakalar (kaldırmak için tıkla)')
                        : t('Her yana takılı plakalar (kaldırmak için tıkla)')}
                    </div>
                    <div className="flex flex-wrap items-center gap-1 min-h-7 rounded-lg border border-line/70 bg-card p-1.5">
                      {st.plates_per_side.length === 0 ? (
                        <span className="px-1 text-[11px] text-muted">{t('Yalnızca boş bar')}</span>
                      ) : (
                        st.plates_per_side.map((p, pIdx) => {
                          const style = getPlateStyle(p);
                          return (
                            <button
                              key={`${p}-${pIdx}`}
                              type="button"
                              onClick={() => removePlateFromStation(st.id, pIdx)}
                              className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-extrabold shadow-xs hover:opacity-85 ${style.bg}`}
                              title={t('Bu plakayı çıkar')}
                            >
                              {formatKg(p)}
                              <X className="h-2.5 w-2.5 opacity-80" />
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Quick add compatible plates */}
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="text-[10px] font-semibold text-muted mr-0.5">{t('+ Ekle:')}</span>
                    {compatibleWeights.map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => addPlateToStation(st.id, w)}
                        className="rounded-md border border-line bg-card px-1.5 py-0.5 text-[10px] font-bold text-fg-secondary hover:border-accent hover:text-accent-text"
                      >
                        +{formatKg(w)}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <form
            onSubmit={handleAddStation}
            className="space-y-2 rounded-xl border border-dashed border-line bg-subtle/30 p-2.5"
          >
            <input
              type="text"
              value={newStationName}
              onChange={(e) => setNewStationName(e.target.value)}
              placeholder={t('Yeni sabit istasyon adı (örn. Sabit 2. Barbell)')}
              className="w-full rounded-xl border border-line bg-input px-3 py-2 text-xs font-semibold text-fg outline-none focus:border-accent"
            />
            <div className="grid grid-cols-12 gap-1.5">
              <select
                value={newStationBarId}
                onChange={(e) => setNewStationBarId(e.target.value)}
                className="col-span-6 rounded-xl border border-line bg-input px-2.5 py-2 text-xs font-medium text-fg-secondary outline-none focus:border-accent"
              >
                {bars.map((b) => (
                  <option key={b.id} value={b.id}>
                    {formatBarOptionLabel(b)}
                  </option>
                ))}
              </select>
              <select
                value={newStationQty}
                onChange={(e) => setNewStationQty(Number(e.target.value))}
                className="col-span-3 rounded-xl border border-line bg-input px-2 py-2 text-xs font-medium text-fg-secondary outline-none focus:border-accent"
              >
                <option value={1}>{t('1× Tek')}</option>
                <option value={2}>{t('2× Çift')}</option>
              </select>
              <button
                type="submit"
                className="col-span-3 inline-flex items-center justify-center gap-1 rounded-xl bg-accent px-2 py-2 text-xs font-bold text-white hover:opacity-90"
              >
                <Plus className="h-3.5 w-3.5" />
                {t('Ekle')}
              </button>
            </div>
          </form>

          <div className="flex items-center justify-between border-t border-line pt-2.5 text-[11px] text-muted">
            <span>
              {t('Kayıtlı:')} <strong className="text-fg">{stations.length}</strong>{' '}
              {t('sabit istasyon')}
            </span>
            <button
              type="button"
              onClick={() => persistStations(toStationDrafts(DEFAULT_STATION_PRESETS))}
              className="inline-flex items-center gap-1 rounded-lg bg-subtle px-2.5 py-1 font-semibold text-fg-secondary hover:text-fg"
            >
              <RotateCcw className="h-3 w-3" />
              {t('Varsayılan')}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
