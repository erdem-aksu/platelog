import type {
  BarInventoryItem,
  PlateBoreFilter,
  PlateBoreType,
  PlateInventoryItem,
  StationPreset,
} from './types';
import { t } from './i18n';
import { displayName } from './labels';

export function resolvePlateBore(item: { weight_kg: number; bore?: unknown }): PlateBoreType {
  if (item.bore === 'wide' || item.bore === 'narrow') {
    return item.bore;
  }
  return item.weight_kg <= 1.001 ? 'narrow' : 'wide';
}

export const DEFAULT_PLATE_INVENTORY: PlateInventoryItem[] = [
  { weight_kg: 20, count: 4, bore: 'wide' },
  { weight_kg: 10, count: 4, bore: 'wide' },
  { weight_kg: 5, count: 8, bore: 'wide' },
  { weight_kg: 2.5, count: 8, bore: 'wide' },
  { weight_kg: 1.25, count: 6, bore: 'wide' },
  { weight_kg: 1, count: 4, bore: 'narrow' },
  { weight_kg: 0.5, count: 4, bore: 'narrow' },
];

export const DEFAULT_BAR_INVENTORY: BarInventoryItem[] = [
  {
    id: 'barbell',
    name: 'Olimpik Barbell',
    bar_weight_kg: 20,
    bore: 'wide',
  },
  {
    id: 'zbar',
    name: 'Z-Bar (EZ Bar)',
    bar_weight_kg: 10,
    bore: 'wide',
  },
  {
    id: 'dumbbell',
    name: 'Standart Dambıl',
    bar_weight_kg: 2,
    bore: 'all',
    supports_pair: true,
  },
  {
    id: 'leg_pin',
    name: 'Sehpa Bacak Pimi',
    bar_weight_kg: 0,
    bore: 'wide',
    single_sided: true,
    max_load_kg: 40,
  },
];

export const DEFAULT_STATION_PRESETS: StationPreset[] = [
  {
    id: 'station-barbell',
    name: 'Sabit Barbell (Rack)',
    bar_id: 'barbell',
    quantity: 1,
    plates_per_side: [20],
    usage: 'Bench Press, Bent Over Row, Squat, RDL',
  },
  {
    id: 'station-zbar',
    name: 'Sabit Z-Bar',
    bar_id: 'zbar',
    quantity: 1,
    plates_per_side: [5, 2.5],
    usage: 'Skullcrusher, Biceps Curl',
  },
  {
    id: 'station-db-heavy',
    name: 'Sabit Dambıl Çifti',
    bar_id: 'dumbbell',
    quantity: 2,
    plates_per_side: [5],
    usage: 'Hammer Curl, Shoulder Press, Calf Raise',
  },
];

export const COMMERCIAL_PLATE_INVENTORY: PlateInventoryItem[] = [
  { weight_kg: 20, count: 8, bore: 'wide' },
  { weight_kg: 15, count: 4, bore: 'wide' },
  { weight_kg: 10, count: 4, bore: 'wide' },
  { weight_kg: 5, count: 4, bore: 'wide' },
  { weight_kg: 2.5, count: 4, bore: 'wide' },
  { weight_kg: 1.25, count: 4, bore: 'wide' },
];

export const COMMERCIAL_BAR_INVENTORY: BarInventoryItem[] = [
  {
    id: 'barbell',
    name: 'Olimpik Barbell',
    bar_weight_kg: 20,
    bore: 'wide',
  },
  {
    id: 'zbar',
    name: 'Olimpik EZ-Bar',
    bar_weight_kg: 10,
    bore: 'wide',
  },
  {
    id: 'dumbbell',
    name: 'Hazır Dambıl',
    bar_weight_kg: 0,
    bore: 'all',
    supports_pair: true,
  },
];

export const COMMERCIAL_STATION_PRESETS: StationPreset[] = [];

export function isDumbbellBar(bar: Pick<BarInventoryItem, 'id' | 'name' | 'supports_pair'>): boolean {
  const lower = bar.name.toLocaleLowerCase('tr-TR');
  return (
    bar.id === 'dumbbell' ||
    bar.id === 'thin_db' ||
    bar.id === 'thick_db' ||
    Boolean(bar.supports_pair) ||
    lower.includes('dambıl') ||
    lower.includes('dumbbell')
  );
}

function fmtKgNum(val: number): string {
  const r = Math.round(val * 100) / 100;
  return Number.isInteger(r) ? String(r) : Number(r.toFixed(2)).toString();
}

function groupPlates(plates: number[]): Array<[number, number]> {
  const sorted = [...plates].sort((a, b) => b - a);
  const map = new Map<number, number>();
  for (const p of sorted) {
    map.set(p, (map.get(p) ?? 0) + 1);
  }
  return Array.from(map.entries());
}

function formatGroupedPlates(grouped: Array<[number, number]>): string {
  return grouped
    .map(([kg, cnt]) => (cnt > 1 ? `${cnt}×${fmtKgNum(kg)}` : `1×${fmtKgNum(kg)}`))
    .join(' + ');
}

export function normalizePlateInventory(input: unknown): PlateInventoryItem[] {
  if (!Array.isArray(input)) return [];
  const merged = new Map<string, { weight_kg: number; count: number; bore: PlateBoreType }>();

  for (const raw of input) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as { weight_kg?: unknown; count?: unknown; bore?: unknown };
    const weight = Math.round(Number(item.weight_kg) * 100) / 100;
    const count = Math.floor(Number(item.count));
    if (!Number.isFinite(weight) || weight <= 0 || weight > 100) continue;
    if (!Number.isFinite(count) || count <= 0) continue;
    const bore = resolvePlateBore({ weight_kg: weight, bore: item.bore });
    const key = `${weight}:${bore}`;
    const prev = merged.get(key);
    merged.set(key, {
      weight_kg: weight,
      bore,
      count: Math.min(1000, (prev?.count ?? 0) + count),
    });
  }

  return Array.from(merged.values()).sort((a, b) => {
    if (b.weight_kg !== a.weight_kg) return b.weight_kg - a.weight_kg;
    return a.bore === b.bore ? 0 : a.bore === 'wide' ? -1 : 1;
  });
}

export function parsePlateInventory(raw: unknown): PlateInventoryItem[] {
  if (raw === null || raw === undefined || raw === '') {
    return DEFAULT_PLATE_INVENTORY.map((item) => ({ ...item }));
  }
  if (Array.isArray(raw)) {
    return normalizePlateInventory(raw);
  }
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return normalizePlateInventory(parsed);
      }
    } catch {
      // fall back to default inventory on malformed JSON
    }
  }
  return DEFAULT_PLATE_INVENTORY.map((item) => ({ ...item }));
}

export function normalizeBarInventory(input: unknown): BarInventoryItem[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const out: BarInventoryItem[] = [];

  for (const raw of input) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as Record<string, unknown>;
    const name = typeof item.name === 'string' ? item.name.trim() : '';
    if (!name) continue;

    const rawId = typeof item.id === 'string' ? item.id.trim() : '';
    const slug =
      rawId ||
      name
        .toLocaleLowerCase('tr-TR')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') ||
      `bar-${out.length + 1}`;
    let id = slug;
    let suffix = 2;
    while (seen.has(id)) {
      id = `${slug}-${suffix++}`;
    }
    seen.add(id);

    const weightRaw = Number(item.bar_weight_kg);
    const barWeight = Number.isFinite(weightRaw)
      ? Math.min(100, Math.max(0, Math.round(weightRaw * 100) / 100))
      : 0;

    const bore: PlateBoreFilter =
      item.bore === 'wide' || item.bore === 'narrow' || item.bore === 'all' ? item.bore : 'wide';

    const singleSided = Boolean(item.single_sided);
    const maxRaw =
      item.max_load_kg !== null && item.max_load_kg !== undefined && item.max_load_kg !== ''
        ? Number(item.max_load_kg)
        : null;
    const maxLoad =
      maxRaw !== null && Number.isFinite(maxRaw) && maxRaw > 0
        ? Math.min(500, Math.round(maxRaw * 100) / 100)
        : null;

    const supportsPair =
      item.supports_pair !== undefined
        ? Boolean(item.supports_pair)
        : !singleSided && id === 'dumbbell';

    out.push({
      id,
      name,
      bar_weight_kg: barWeight,
      bore,
      single_sided: singleSided || undefined,
      max_load_kg: maxLoad,
      supports_pair: supportsPair || undefined,
    });
  }

  return out;
}

export function parseBarInventory(raw: unknown): BarInventoryItem[] {
  if (raw === null || raw === undefined || raw === '') {
    return DEFAULT_BAR_INVENTORY.map((item) => ({ ...item }));
  }
  if (Array.isArray(raw)) {
    const normalized = normalizeBarInventory(raw);
    return normalized.length > 0 ? normalized : DEFAULT_BAR_INVENTORY.map((item) => ({ ...item }));
  }
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const normalized = normalizeBarInventory(parsed);
        return normalized.length > 0
          ? normalized
          : DEFAULT_BAR_INVENTORY.map((item) => ({ ...item }));
      }
    } catch {
      // fall back to default bar inventory on malformed JSON
    }
  }
  return DEFAULT_BAR_INVENTORY.map((item) => ({ ...item }));
}

export function normalizeStationPresets(input: unknown): StationPreset[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const out: StationPreset[] = [];

  for (const raw of input) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as Record<string, unknown>;
    const name = typeof item.name === 'string' ? item.name.trim() : '';
    const barId = typeof item.bar_id === 'string' ? item.bar_id.trim() : '';
    if (!name || !barId) continue;

    const rawId = typeof item.id === 'string' ? item.id.trim() : '';
    const slug =
      rawId ||
      name
        .toLocaleLowerCase('tr-TR')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') ||
      `station-${out.length + 1}`;
    let id = slug;
    let suffix = 2;
    while (seen.has(id)) {
      id = `${slug}-${suffix++}`;
    }
    seen.add(id);

    const qtyRaw = Math.floor(Number(item.quantity));
    const quantity = Number.isFinite(qtyRaw) && qtyRaw >= 1 ? Math.min(10, qtyRaw) : 1;

    const plates: number[] = [];
    if (Array.isArray(item.plates_per_side)) {
      for (const p of item.plates_per_side) {
        const w = Math.round(Number(p) * 100) / 100;
        if (Number.isFinite(w) && w > 0 && w <= 100) {
          plates.push(w);
        }
      }
    }
    plates.sort((a, b) => b - a);

    const usage = typeof item.usage === 'string' && item.usage.trim() ? item.usage.trim() : null;

    out.push({
      id,
      name,
      bar_id: barId,
      quantity,
      plates_per_side: plates,
      usage,
    });
  }

  return out;
}

export function parseStationPresets(raw: unknown): StationPreset[] {
  if (raw === null || raw === undefined || raw === '') {
    return DEFAULT_STATION_PRESETS.map((item) => ({
      ...item,
      plates_per_side: [...item.plates_per_side],
    }));
  }
  if (Array.isArray(raw)) {
    return normalizeStationPresets(raw);
  }
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return normalizeStationPresets(parsed);
      }
    } catch {
      // fall back to default station presets on malformed JSON
    }
  }
  return DEFAULT_STATION_PRESETS.map((item) => ({
    ...item,
    plates_per_side: [...item.plates_per_side],
  }));
}

export function formatBarOptionLabel(bar: BarInventoryItem, verbose = false): string {
  const wStr = fmtKgNum(bar.bar_weight_kg);
  if (!verbose) {
    return `${displayName(bar.name)} (${wStr} kg)`;
  }
  if (bar.single_sided) {
    return bar.max_load_kg
      ? t('{name} (Tek Taraf, maks {kg} kg)', {
          name: displayName(bar.name),
          kg: fmtKgNum(bar.max_load_kg),
        })
      : t('{name} (Tek Taraf)', { name: displayName(bar.name) });
  }
  return `${displayName(bar.name)} (${wStr} kg)`;
}

export function getBarOption(
  barId?: string | null,
  bars: BarInventoryItem[] = DEFAULT_BAR_INVENTORY
): BarInventoryItem {
  const list = bars.length > 0 ? bars : DEFAULT_BAR_INVENTORY;
  return list.find((b) => b.id === barId) || list[0];
}

export function computeStationWeight(
  station: StationPreset,
  bars: BarInventoryItem[] = DEFAULT_BAR_INVENTORY
): { bar: BarInventoryItem; perSideWeight: number; totalWeight: number } {
  const bar = getBarOption(station.bar_id, bars);
  const perSide =
    Math.round(station.plates_per_side.reduce((acc, w) => acc + w, 0) * 100) / 100;
  const total = bar.single_sided
    ? Math.round((bar.bar_weight_kg + perSide) * 100) / 100
    : Math.round((bar.bar_weight_kg + perSide * 2) * 100) / 100;
  return { bar, perSideWeight: perSide, totalWeight: total };
}

export interface FreePlatesSummary {
  free: PlateInventoryItem[];
  locked: PlateInventoryItem[];
  shortages: Array<{ weight_kg: number; bore: PlateBoreType; missing: number }>;
}

export function computeFreePlates(
  inventory: PlateInventoryItem[],
  bars: BarInventoryItem[] = DEFAULT_BAR_INVENTORY,
  stations: StationPreset[] = DEFAULT_STATION_PRESETS
): FreePlatesSummary {
  const normalized = normalizePlateInventory(inventory);
  const ownedMap = new Map<string, { weight_kg: number; bore: PlateBoreType; count: number }>();
  for (const item of normalized) {
    const bore = resolvePlateBore(item);
    ownedMap.set(`${item.weight_kg}:${bore}`, {
      weight_kg: item.weight_kg,
      bore,
      count: item.count,
    });
  }

  const lockedMap = new Map<string, { weight_kg: number; bore: PlateBoreType; count: number }>();
  const addLocked = (w: number, bore: PlateBoreType, count: number) => {
    const key = `${w}:${bore}`;
    const prev = lockedMap.get(key);
    lockedMap.set(key, { weight_kg: w, bore, count: (prev?.count ?? 0) + count });
  };

  for (const st of stations) {
    const bar = getBarOption(st.bar_id, bars);
    const sidesPerUnit = bar.single_sided ? 1 : 2;
    const multiplier = sidesPerUnit * Math.max(1, st.quantity);
    for (const p of st.plates_per_side) {
      const w = Math.round(p * 100) / 100;
      let targetBore: PlateBoreType;
      if (bar.bore === 'wide' || bar.bore === 'narrow') {
        targetBore = bar.bore;
      } else {
        const wideKey = `${w}:wide`;
        const narrowKey = `${w}:narrow`;
        const wideRem =
          (ownedMap.get(wideKey)?.count ?? 0) - (lockedMap.get(wideKey)?.count ?? 0);
        const narrowRem =
          (ownedMap.get(narrowKey)?.count ?? 0) - (lockedMap.get(narrowKey)?.count ?? 0);
        if (wideRem >= multiplier) targetBore = 'wide';
        else if (narrowRem >= multiplier) targetBore = 'narrow';
        else if (ownedMap.has(wideKey)) targetBore = 'wide';
        else if (ownedMap.has(narrowKey)) targetBore = 'narrow';
        else targetBore = resolvePlateBore({ weight_kg: w });
      }
      addLocked(w, targetBore, multiplier);
    }
  }

  const allKeys = Array.from(new Set([...ownedMap.keys(), ...lockedMap.keys()]));
  const entries = allKeys
    .map((key) => {
      const own = ownedMap.get(key);
      const lck = lockedMap.get(key);
      const weight_kg = own?.weight_kg ?? lck?.weight_kg ?? 0;
      const bore: PlateBoreType = own?.bore ?? lck?.bore ?? 'wide';
      return {
        weight_kg,
        bore,
        owned: own?.count ?? 0,
        used: lck?.count ?? 0,
      };
    })
    .sort((a, b) => {
      if (b.weight_kg !== a.weight_kg) return b.weight_kg - a.weight_kg;
      return a.bore === b.bore ? 0 : a.bore === 'wide' ? -1 : 1;
    });

  const free: PlateInventoryItem[] = [];
  const locked: PlateInventoryItem[] = [];
  const shortages: Array<{ weight_kg: number; bore: PlateBoreType; missing: number }> = [];

  for (const e of entries) {
    if (e.used > 0) locked.push({ weight_kg: e.weight_kg, count: e.used, bore: e.bore });
    if (e.owned > e.used) {
      free.push({ weight_kg: e.weight_kg, count: e.owned - e.used, bore: e.bore });
    } else if (e.used > e.owned) {
      shortages.push({ weight_kg: e.weight_kg, bore: e.bore, missing: e.used - e.owned });
    }
  }

  return { free, locked, shortages };
}

export function inferBarId(
  input: {
    title?: string | null;
    notes?: string | null;
    equipment?: string | null;
    weightKg?: number | null;
  },
  bars: BarInventoryItem[] = DEFAULT_BAR_INVENTORY
): string {
  const list = bars.length > 0 ? bars : DEFAULT_BAR_INVENTORY;
  // Matchers are tried in order (Turkish name first, then English).
  const pick = (
    candidateId: string,
    ...matchers: Array<(b: BarInventoryItem) => boolean>
  ): string => {
    const exact = list.find((b) => b.id === candidateId);
    if (exact) return exact.id;
    for (const matcher of matchers) {
      const found = list.find(matcher);
      if (found) return found.id;
    }
    return list[0].id;
  };
  const nameHas = (part: string) => (b: BarInventoryItem) =>
    b.name.toLocaleLowerCase('tr-TR').includes(part);

  const hay = `${input.title || ''} ${input.notes || ''}`.toLocaleLowerCase('tr-TR');
  const eq = (input.equipment || '').toLowerCase();
  const w = input.weightKg ?? 0;

  if (hay.includes('leg extension') || hay.includes('bacak pimi') || hay.includes('leg curl')) {
    return pick('leg_pin', (b) => Boolean(b.single_sided));
  }
  if (hay.includes('z-bar') || hay.includes('ez bar') || hay.includes('ez-bar')) {
    return pick('zbar', nameHas('z-bar'));
  }
  if (hay.includes('ince bar') || hay.includes('ince dambıl') || /\bthin (bar|dumbbell)/.test(hay)) {
    return pick('thin_db', (b) => b.bore === 'narrow');
  }
  if (hay.includes('kalın dambıl') || hay.includes('kalın bar') || /\bthick (bar|dumbbell)/.test(hay)) {
    return pick('thick_db', nameHas('kalın'), nameHas('thick'));
  }
  if (eq === 'dumbbell' || hay.includes('dambıl') || hay.includes('dumbbell')) {
    if (w > 0 && w <= 6.5) {
      return pick('thin_db', (b) => b.bore === 'narrow');
    }
    return pick('dumbbell', nameHas('dambıl'), nameHas('dumbbell'));
  }
  if (eq === 'barbell' || hay.includes('barbell') || hay.includes('halter')) {
    return pick('barbell', nameHas('barbell'));
  }
  if (w > 0 && w <= 15 && eq !== 'barbell') {
    return w <= 6.5
      ? pick('thin_db', (b) => b.bore === 'narrow')
      : pick('dumbbell', nameHas('dambıl'), nameHas('dumbbell'));
  }
  return pick('barbell');
}

export interface PlateCalculationResult {
  plates: number[];
  grouped: Array<[number, number]>;
  achievedPerSide: number;
  remainderPerSide: number;
  maxPerSide: number;
}

export function filterInventoryByBore(
  inventory: PlateInventoryItem[],
  bore: PlateBoreFilter
): PlateInventoryItem[] {
  const normalized = normalizePlateInventory(inventory);
  if (bore === 'wide') {
    return normalized.filter((item) => resolvePlateBore(item) === 'wide');
  }
  if (bore === 'narrow') {
    return normalized.filter((item) => resolvePlateBore(item) === 'narrow');
  }
  return normalized;
}

export function computeOptimalPlates(
  perSideTarget: number,
  inventory: PlateInventoryItem[],
  singleSidedOrSides: boolean | number = false
): PlateCalculationResult {
  const normalized = normalizePlateInventory(inventory);
  // Aggregate counts by weight_kg in case an 'all'-bore bar can use both wide & narrow plates of the same weight
  const byWeight = new Map<number, number>();
  for (const item of normalized) {
    byWeight.set(item.weight_kg, (byWeight.get(item.weight_kg) ?? 0) + item.count);
  }
  const aggregated = Array.from(byWeight.entries())
    .sort((a, b) => b[0] - a[0])
    .map(([weight_kg, count]) => ({ weight_kg, count }));

  const targetCenti = Math.max(0, Math.round(perSideTarget * 100));
  const sidesCount =
    typeof singleSidedOrSides === 'number'
      ? Math.max(1, Math.floor(singleSidedOrSides))
      : singleSidedOrSides
        ? 1
        : 2;

  let maxReachableCenti = 0;
  const usableItems = aggregated
    .map((item) => {
      const weightCenti = Math.round(item.weight_kg * 100);
      const maxUse = Math.floor(item.count / sidesCount);
      if (weightCenti > 0 && maxUse > 0) {
        maxReachableCenti += weightCenti * maxUse;
      }
      return { weight_kg: item.weight_kg, weightCenti, maxUse };
    })
    .filter((item) => item.weightCenti > 0 && item.maxUse > 0);

  const maxPerSide = Math.round(maxReachableCenti) / 100;
  const limit = Math.min(targetCenti, maxReachableCenti);

  interface DpState {
    plates: number[];
    heavyScore: number;
  }

  let dp = new Map<number, DpState>();
  dp.set(0, { plates: [], heavyScore: 0 });

  for (const item of usableItems) {
    const copies = Math.min(item.maxUse, Math.floor(limit / item.weightCenti));
    for (let c = 0; c < copies; c++) {
      const next = new Map(dp);
      for (const [sum, state] of dp.entries()) {
        const ns = sum + item.weightCenti;
        if (ns <= limit) {
          const candLen = state.plates.length + 1;
          const candScore = state.heavyScore + item.weight_kg * item.weight_kg;
          const prevBest = next.get(ns);
          if (
            !prevBest ||
            candLen < prevBest.plates.length ||
            (candLen === prevBest.plates.length && candScore > prevBest.heavyScore + 0.0001)
          ) {
            next.set(ns, {
              plates: [...state.plates, item.weight_kg],
              heavyScore: candScore,
            });
          }
        }
      }
      dp = next;
    }
  }

  let bestSum = 0;
  for (const sum of dp.keys()) {
    if (sum > bestSum) {
      bestSum = sum;
    }
  }

  const plates = [...(dp.get(bestSum)?.plates ?? [])].sort((a, b) => b - a);
  const achievedPerSide = Math.round(bestSum) / 100;
  const remainderPerSide = Math.max(0, Math.round((perSideTarget - achievedPerSide) * 100) / 100);

  return {
    plates,
    grouped: groupPlates(plates),
    achievedPerSide,
    remainderPerSide,
    maxPerSide,
  };
}

interface StationDeltaResult extends PlateCalculationResult {
  edits: number;
  platesToRemove: Array<[number, number]>;
  platesToAdd: Array<[number, number]>;
}

function computeStationDeltaPlates(input: {
  perSideTarget: number;
  station: StationPreset;
  bar: BarInventoryItem;
  freePlates: PlateInventoryItem[];
  sidesCount: number;
}): StationDeltaResult {
  const { perSideTarget, station, bar, freePlates, sidesCount } = input;
  const targetCenti = Math.max(0, Math.round(perSideTarget * 100));
  const stationSidesTotal = (bar.single_sided ? 1 : 2) * Math.max(1, station.quantity);

  const baseCountMap = new Map<number, number>();
  for (const p of station.plates_per_side) {
    const w = Math.round(p * 100) / 100;
    baseCountMap.set(w, (baseCountMap.get(w) ?? 0) + 1);
  }

  // Effective base plates available per requested side (if pairMode=4 ends and station.quantity=1, only half ends are mounted)
  const effectiveBaseMap = new Map<number, number>();
  for (const [w, cnt] of baseCountMap.entries()) {
    const eff =
      sidesCount <= stationSidesTotal
        ? cnt
        : Math.floor((cnt * stationSidesTotal) / sidesCount);
    if (eff > 0) effectiveBaseMap.set(w, eff);
  }

  const compatibleFree = filterInventoryByBore(freePlates, bar.bore);
  const freeWeightTotals = new Map<number, number>();
  for (const item of compatibleFree) {
    freeWeightTotals.set(item.weight_kg, (freeWeightTotals.get(item.weight_kg) ?? 0) + item.count);
  }
  const freePerSideMap = new Map<number, number>();
  for (const [w, totalCnt] of freeWeightTotals.entries()) {
    const addable = Math.floor(totalCnt / sidesCount);
    if (addable > 0) {
      freePerSideMap.set(w, addable);
    }
  }

  const allWeights = Array.from(
    new Set([...effectiveBaseMap.keys(), ...freePerSideMap.keys()])
  ).sort((a, b) => b - a);

  let maxReachableCenti = 0;
  const denomItems = allWeights
    .map((w) => {
      const weightCenti = Math.round(w * 100);
      const base = effectiveBaseMap.get(w) ?? 0;
      const freeAdd = freePerSideMap.get(w) ?? 0;
      const maxUse = base + freeAdd;
      if (weightCenti > 0 && maxUse > 0) {
        maxReachableCenti += weightCenti * maxUse;
      }
      return { weight_kg: w, weightCenti, base, maxUse };
    })
    .filter((d) => d.weightCenti > 0 && d.maxUse > 0);

  const maxPerSide = Math.round(maxReachableCenti) / 100;
  const limit = Math.min(targetCenti, maxReachableCenti);

  interface DeltaState {
    plates: number[];
    edits: number;
    heavyScore: number;
  }

  let dp = new Map<number, DeltaState>();
  dp.set(0, { plates: [], edits: 0, heavyScore: 0 });

  for (const item of denomItems) {
    const next = new Map<number, DeltaState>();
    for (const [sum, state] of dp.entries()) {
      const maxK = Math.min(item.maxUse, Math.floor((limit - sum) / item.weightCenti));
      for (let k = 0; k <= maxK; k++) {
        const ns = sum + k * item.weightCenti;
        const candEdits = state.edits + Math.abs(k - item.base);
        const candLen = state.plates.length + k;
        const candScore = state.heavyScore + k * item.weight_kg * item.weight_kg;
        const prev = next.get(ns);

        const isBetter =
          !prev ||
          candEdits < prev.edits ||
          (candEdits === prev.edits && candLen < prev.plates.length) ||
          (candEdits === prev.edits &&
            candLen === prev.plates.length &&
            candScore > prev.heavyScore + 0.0001);

        if (isBetter) {
          const nextPlates =
            k === 0
              ? state.plates
              : [...state.plates, ...Array<number>(k).fill(item.weight_kg)];
          next.set(ns, {
            plates: nextPlates,
            edits: candEdits,
            heavyScore: candScore,
          });
        }
      }
    }
    dp = next;
  }

  let bestSum = 0;
  for (const sum of dp.keys()) {
    if (sum > bestSum) bestSum = sum;
  }

  const chosen = dp.get(bestSum) ?? { plates: [], edits: 0, heavyScore: 0 };
  const plates = [...chosen.plates].sort((a, b) => b - a);
  const chosenMap = new Map<number, number>();
  for (const p of plates) {
    chosenMap.set(p, (chosenMap.get(p) ?? 0) + 1);
  }

  const platesToRemove: Array<[number, number]> = [];
  const platesToAdd: Array<[number, number]> = [];
  for (const w of allWeights) {
    const base = effectiveBaseMap.get(w) ?? 0;
    const got = chosenMap.get(w) ?? 0;
    if (got < base) platesToRemove.push([w, base - got]);
    else if (got > base) platesToAdd.push([w, got - base]);
  }

  const achievedPerSide = Math.round(bestSum) / 100;
  const remainderPerSide = Math.max(0, Math.round((perSideTarget - achievedPerSide) * 100) / 100);

  return {
    plates,
    grouped: groupPlates(plates),
    achievedPerSide,
    remainderPerSide,
    maxPerSide,
    edits: chosen.edits,
    platesToRemove,
    platesToAdd,
  };
}

export interface StationHint {
  badge: string;
  detail: string;
  tone: 'ready' | 'delta' | 'borrow';
}

export interface BarLoadCalculation extends PlateCalculationResult {
  bar: BarInventoryItem;
  compatibleInventory: PlateInventoryItem[];
  freePlates: PlateInventoryItem[];
  matchedStation: StationPreset | null;
  requiresOtherStations: boolean;
  perSide: number;
  achievedTotalWeight: number;
  maxPossibleWeight: number;
  exceedsMax: boolean;
  pinCapExceeded: boolean;
  stationHint: StationHint | null;
}

export function calculateBarLoad(input: {
  barId: string;
  targetWeight: number;
  inventory: PlateInventoryItem[];
  bars?: BarInventoryItem[];
  stations?: StationPreset[];
  pairMode?: boolean;
}): BarLoadCalculation {
  const bars = input.bars && input.bars.length > 0 ? input.bars : DEFAULT_BAR_INVENTORY;
  const stations = input.stations ?? DEFAULT_STATION_PRESETS;
  const bar = getBarOption(input.barId, bars);
  const compatibleInventory = filterInventoryByBore(input.inventory, bar.bore);
  const freeSummary = computeFreePlates(input.inventory, bars, stations);

  const rawLoad = Math.max(0, input.targetWeight - bar.bar_weight_kg);
  const maxLoad =
    bar.max_load_kg !== null && bar.max_load_kg !== undefined && bar.max_load_kg > 0
      ? bar.max_load_kg
      : undefined;
  const cappedLoad = maxLoad !== undefined ? Math.min(rawLoad, maxLoad) : rawLoad;
  const perSide = bar.single_sided ? cappedLoad : cappedLoad / 2;
  const sidesCount = bar.single_sided ? 1 : bar.supports_pair && input.pairMode ? 4 : 2;

  const fullOptimal = computeOptimalPlates(perSide, compatibleInventory, sidesCount);

  // Pick closest station configured on this bar
  const barStations = stations.filter((s) => s.bar_id === bar.id);
  let matchedStation: StationPreset | null = null;
  let matchedStationWeight = 0;
  let bestDist = Infinity;
  for (const st of barStations) {
    const sw = computeStationWeight(st, bars).totalWeight;
    const dist = Math.abs(sw - input.targetWeight);
    if (dist < bestDist) {
      bestDist = dist;
      matchedStation = st;
      matchedStationWeight = sw;
    }
  }

  let finalResult: PlateCalculationResult = fullOptimal;
  let stationHint: StationHint | null = null;
  let requiresOtherStations = false;
  const sideLabel = t(
    bar.single_sided ? 'side::pime' : bar.supports_pair ? 'side::her uca' : 'side::her yana'
  );
  const sideShort = t(
    bar.single_sided ? 'side_short::pim' : bar.supports_pair ? 'side_short::uç' : 'side_short::yan'
  );

  if (matchedStation) {
    const delta = computeStationDeltaPlates({
      perSideTarget: perSide,
      station: matchedStation,
      bar,
      freePlates: freeSummary.free,
      sidesCount,
    });

    const coversFullReach = delta.achievedPerSide + 0.001 >= fullOptimal.achievedPerSide;

    if (coversFullReach) {
      finalResult = {
        plates: delta.plates,
        grouped: delta.grouped,
        achievedPerSide: delta.achievedPerSide,
        remainderPerSide: delta.remainderPerSide,
        maxPerSide: fullOptimal.maxPerSide,
      };

      if (delta.edits === 0 && Math.abs(matchedStationWeight - input.targetWeight) < 0.01) {
        stationHint = {
          badge: t('Sabit {kg} kg', { kg: fmtKgNum(matchedStationWeight) }),
          detail: t('Hazır istasyon: {station} ({kg} kg — değişiklik gerekmez).', {
            station: displayName(matchedStation.name),
            kg: fmtKgNum(matchedStationWeight),
          }),
          tone: 'ready',
        };
      } else if (delta.platesToRemove.length > 0 || delta.platesToAdd.length > 0) {
        const remStr = formatGroupedPlates(delta.platesToRemove);
        const addStr = formatGroupedPlates(delta.platesToAdd);
        if (delta.platesToRemove.length > 0 && delta.platesToAdd.length === 0) {
          stationHint = {
            badge: `${fmtKgNum(matchedStationWeight)} − ${remStr}/${sideShort}`,
            detail: t('{station} ({kg} kg) üzerinden {side} {remove} kg çıkar.', {
              station: displayName(matchedStation.name),
              kg: fmtKgNum(matchedStationWeight),
              side: sideLabel,
              remove: remStr,
            }),
            tone: 'delta',
          };
        } else if (delta.platesToAdd.length > 0 && delta.platesToRemove.length === 0) {
          stationHint = {
            badge: t('{kg} + {add} boşta', { kg: fmtKgNum(matchedStationWeight), add: addStr }),
            detail: t('{station} ({kg} kg) üzerine boştaki {add} kg ({side}) ekle.', {
              station: displayName(matchedStation.name),
              kg: fmtKgNum(matchedStationWeight),
              side: sideLabel,
              add: addStr,
            }),
            tone: 'delta',
          };
        } else {
          stationHint = {
            badge: `−${remStr} / +${addStr}`,
            detail: t('{station} ({kg} kg): {side} {remove} kg çıkar, boştaki {add} kg ekle.', {
              station: displayName(matchedStation.name),
              kg: fmtKgNum(matchedStationWeight),
              side: sideLabel,
              remove: remStr,
              add: addStr,
            }),
            tone: 'delta',
          };
        }
      }
    } else {
      requiresOtherStations = true;
      stationHint = {
        badge: t('Diğer istasyondan'),
        detail: t(
          '{station} ve boştaki plakalar bu ağırlığa yetmediği için diğer istasyonlardan plaka aktarımı gerekir.',
          { station: displayName(matchedStation.name) }
        ),
        tone: 'borrow',
      };
    }
  } else if (stations.length > 0 && perSide > 0) {
    const freeCompatible = filterInventoryByBore(freeSummary.free, bar.bore);
    const freeOptimal = computeOptimalPlates(perSide, freeCompatible, sidesCount);
    if (freeOptimal.achievedPerSide + 0.001 >= fullOptimal.achievedPerSide) {
      finalResult = {
        ...freeOptimal,
        maxPerSide: fullOptimal.maxPerSide,
      };
      stationHint = {
        badge: t('Boştaki plakalar'),
        detail: t('Diğer istasyonlara dokunmadan yalnızca boştaki plakalarla kurulabilir.'),
        tone: 'ready',
      };
    } else {
      requiresOtherStations = true;
      stationHint = {
        badge: t('Diğer istasyondan'),
        detail: t('Boştaki plakalar yetmediği için sabit istasyonlardan plaka aktarımı gerekir.'),
        tone: 'borrow',
      };
    }
  }

  const achievedTotalWeight = bar.single_sided
    ? bar.bar_weight_kg + finalResult.achievedPerSide
    : bar.bar_weight_kg + finalResult.achievedPerSide * 2;
  const rawMaxPossibleWeight = bar.single_sided
    ? bar.bar_weight_kg + fullOptimal.maxPerSide
    : bar.bar_weight_kg + fullOptimal.maxPerSide * 2;
  const maxPossibleWeight =
    maxLoad !== undefined
      ? Math.min(rawMaxPossibleWeight, bar.bar_weight_kg + maxLoad)
      : rawMaxPossibleWeight;

  const roundedAchieved = Math.round(achievedTotalWeight * 100) / 100;
  const roundedMax = Math.round(maxPossibleWeight * 100) / 100;

  return {
    ...finalResult,
    bar,
    compatibleInventory,
    freePlates: freeSummary.free,
    matchedStation,
    requiresOtherStations,
    perSide,
    achievedTotalWeight: roundedAchieved,
    maxPossibleWeight: roundedMax,
    exceedsMax: input.targetWeight > roundedMax + 0.01,
    pinCapExceeded: maxLoad !== undefined && rawLoad > maxLoad + 0.01,
    stationHint,
  };
}

export interface NextWeightRecommendation {
  bar: BarInventoryItem;
  nextWeightKg: number | null;
  increasePct: number | null;
  atLimit: boolean;
  requiresOtherStations: boolean;
  plateHint: string;
}

function enumerateReachablePerSide(
  inventory: PlateInventoryItem[],
  sidesCount: number,
  maxPerSideCenti: number
): number[] {
  const byWeight = new Map<number, number>();
  for (const item of normalizePlateInventory(inventory)) {
    byWeight.set(item.weight_kg, (byWeight.get(item.weight_kg) ?? 0) + item.count);
  }

  let sums = new Set<number>([0]);
  for (const [w, totalCnt] of byWeight.entries()) {
    const wCenti = Math.round(w * 100);
    const maxUse = Math.floor(totalCnt / sidesCount);
    if (wCenti <= 0 || maxUse <= 0) continue;
    for (let c = 0; c < maxUse; c++) {
      const next = new Set(sums);
      for (const s of sums) {
        const ns = s + wCenti;
        if (ns <= maxPerSideCenti) next.add(ns);
      }
      sums = next;
    }
  }

  return Array.from(sums)
    .sort((a, b) => a - b)
    .map((c) => Math.round(c) / 100);
}

export function recommendNextWeight(input: {
  currentWeight: number;
  barId: string;
  inventory: PlateInventoryItem[];
  bars?: BarInventoryItem[];
  stations?: StationPreset[];
  pairMode?: boolean;
}): NextWeightRecommendation {
  const bars = input.bars && input.bars.length > 0 ? input.bars : DEFAULT_BAR_INVENTORY;
  const stations = input.stations ?? DEFAULT_STATION_PRESETS;
  const bar = getBarOption(input.barId, bars);
  const compatible = filterInventoryByBore(input.inventory, bar.bore);
  const sidesCount = bar.single_sided ? 1 : bar.supports_pair && input.pairMode ? 4 : 2;
  const sideMultiplier = bar.single_sided ? 1 : 2;

  const maxLoad =
    bar.max_load_kg !== null && bar.max_load_kg !== undefined && bar.max_load_kg > 0
      ? bar.max_load_kg
      : undefined;

  // Cap enumeration slightly above +35% (or +10 kg) so DP stays instant
  const searchTotalCap = Math.min(
    maxLoad !== undefined ? bar.bar_weight_kg + maxLoad : Infinity,
    Math.max(input.currentWeight * 1.35, input.currentWeight + 10)
  );
  const maxPerSideCenti = Math.max(
    0,
    Math.round(((searchTotalCap - bar.bar_weight_kg) / sideMultiplier) * 100)
  );

  const reachableTotals = enumerateReachablePerSide(compatible, sidesCount, maxPerSideCenti)
    .map((perSide) => Math.round((bar.bar_weight_kg + perSide * sideMultiplier) * 100) / 100)
    .filter((w) => w > input.currentWeight + 0.01);

  if (reachableTotals.length === 0) {
    const capReason =
      maxLoad !== undefined && input.currentWeight >= bar.bar_weight_kg + maxLoad - 0.01
        ? t('{name} maks. {kg} kg kapasitede — tempo, duraklama veya tekrar artır.', {
            name: displayName(bar.name),
            kg: fmtKgNum(bar.bar_weight_kg + maxLoad),
          })
        : t('Mevcut {name} ve uyumlu plakalarla üst kilo oluşturulamıyor — tempo veya tekrar artır.', {
            name: displayName(bar.name),
          });
    return {
      bar,
      nextWeightKg: null,
      increasePct: null,
      atLimit: true,
      requiresOtherStations: false,
      plateHint: capReason,
    };
  }

  // Evidence-based double-progression target: ~5%-10% (sweet spot ~7.5%),
  // allowing up to +2.5 kg absolute step for Zero-Setup so lightweight dumbbells
  // use free 1.25 kg plates instead of cannibalizing other fixed stations.
  const idealTarget = input.currentWeight * 1.075;
  const softMax = input.currentWeight * 1.125;
  const zeroSoftMax = Math.max(softMax, input.currentWeight + 2.5);

  const evaluated = reachableTotals.map((w) => {
    const calc = calculateBarLoad({
      barId: bar.id,
      targetWeight: w,
      inventory: input.inventory,
      bars,
      stations,
      pairMode: input.pairMode,
    });
    const inSweetWindow = w <= softMax + 0.01;
    const inZeroWindow = w <= zeroSoftMax + 0.01;
    const distFromIdeal = Math.abs(w - idealTarget);
    const zeroSetup = !calc.requiresOtherStations;
    return { w, calc, inSweetWindow, inZeroWindow, distFromIdeal, zeroSetup };
  });

  // Priority:
  // 1) Zero-Setup reachable within sweet/2.5kg window (closest to +7.5%)
  // 2) Any reachable within +12.5% window (closest to +7.5%)
  // 3) Smallest physically reachable step above currentWeight (preferring Zero-Setup if close)
  const zeroInWindow = evaluated
    .filter((e) => e.inZeroWindow && e.zeroSetup)
    .sort((a, b) => a.distFromIdeal - b.distFromIdeal);
  const anyInWindow = evaluated
    .filter((e) => e.inSweetWindow)
    .sort((a, b) => a.distFromIdeal - b.distFromIdeal);
  const smallestStep = evaluated[0];
  const zeroSmallest = evaluated.find((e) => e.zeroSetup && e.w <= smallestStep.w + 2.5);

  const best = zeroInWindow[0] || anyInWindow[0] || zeroSmallest || smallestStep;
  const pct =
    input.currentWeight > 0
      ? Math.round(((best.w - input.currentWeight) / input.currentWeight) * 1000) / 10
      : null;

  const plateHint =
    best.calc.stationHint?.detail ||
    (best.calc.grouped.length > 0
      ? t(bar.single_sided ? 'Pime: {plates} kg' : 'Her yana: {plates} kg', {
          plates: formatGroupedPlates(best.calc.grouped),
        })
      : t('{name} boş bar', { name: displayName(bar.name) }));

  return {
    bar,
    nextWeightKg: best.w,
    increasePct: pct,
    atLimit: false,
    requiresOtherStations: best.calc.requiresOtherStations,
    plateHint,
  };
}

const PLATE_COLORS: Record<number, { bg: string; h: string }> = {
  25: { bg: 'bg-red-600 text-white', h: 'h-20' },
  20: { bg: 'bg-blue-700 text-white', h: 'h-20' },
  15: { bg: 'bg-yellow-500 text-slate-950', h: 'h-18' },
  10: { bg: 'bg-emerald-700 text-white', h: 'h-16' },
  7.5: { bg: 'bg-blue-600 text-white', h: 'h-16' },
  5: { bg: 'bg-emerald-600 text-white', h: 'h-14' },
  2.5: { bg: 'bg-amber-500 text-slate-950', h: 'h-12' },
  2: { bg: 'bg-indigo-500 text-white', h: 'h-11' },
  1.5: { bg: 'bg-purple-500 text-white', h: 'h-10' },
  1.25: { bg: 'bg-cyan-500 text-slate-950', h: 'h-9' },
  1: { bg: 'bg-slate-500 text-white', h: 'h-8' },
  0.5: { bg: 'bg-slate-400 text-slate-950', h: 'h-7' },
  0.25: { bg: 'bg-slate-300 text-slate-950', h: 'h-6' },
};

export function getPlateStyle(weightKg: number): { bg: string; h: string } {
  const exact = PLATE_COLORS[weightKg];
  if (exact) return exact;
  if (weightKg >= 10) return { bg: 'bg-slate-700 text-white', h: 'h-16' };
  if (weightKg >= 5) return { bg: 'bg-slate-600 text-white', h: 'h-14' };
  if (weightKg >= 2) return { bg: 'bg-slate-600 text-white', h: 'h-11' };
  return { bg: 'bg-slate-500 text-white', h: 'h-8' };
}
