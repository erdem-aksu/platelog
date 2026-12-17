import type { ExternalFoodCandidate, FoodCategory, FoodServing } from '@/lib/types';
import { t, getLocale } from './i18n';

const OFF_USER_AGENT = 'PlateLog/1.0 (https://github.com/platelog; self-hosted)';
const OFF_FIELDS =
  'code,product_name,product_name_tr,product_name_en,brands,quantity,serving_size,serving_quantity,serving_quantity_unit,categories_tags,categories,nutriments';

const SEARCH_CACHE_TTL_MS = 15 * 60 * 1000;
const BARCODE_CACHE_TTL_MS = 30 * 60 * 1000;
const MAX_CACHE_ENTRIES = 200;

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const searchCache = new Map<string, CacheEntry<ExternalFoodCandidate[]>>();
const barcodeCache = new Map<string, CacheEntry<ExternalFoodCandidate | null>>();
const inFlightSearches = new Map<string, Promise<ExternalFoodCandidate[]>>();
const inFlightBarcodes = new Map<string, Promise<ExternalFoodCandidate | null>>();

function getCachedValue<T>(cache: Map<string, CacheEntry<T>>, key: string): T | undefined {
  const entry = cache.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return undefined;
  }
  return entry.value;
}

function setCachedValue<T>(
  cache: Map<string, CacheEntry<T>>,
  key: string,
  value: T,
  ttlMs: number
) {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) {
      cache.delete(oldestKey);
    }
  }
  cache.set(key, { value, expiresAt: Date.now() + ttlMs });
}

export class UpstreamSearchError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function pickCategory(tags: unknown): FoodCategory {
  const joined = Array.isArray(tags)
    ? tags.join(' ').toLowerCase()
    : typeof tags === 'string'
      ? tags.toLowerCase()
      : '';
  if (!joined) return 'snack';
  if (joined.includes('dairies') || joined.includes('cheese') || joined.includes('yogurt') || joined.includes('milk')) {
    return 'dairy';
  }
  if (joined.includes('meat') || joined.includes('poultry') || joined.includes('fish') || joined.includes('egg')) {
    return 'protein';
  }
  if (joined.includes('beverage') || joined.includes('drink') || joined.includes('juice') || joined.includes('coffee')) {
    return 'drink';
  }
  if (joined.includes('bread') || joined.includes('cereal') || joined.includes('pasta') || joined.includes('rice')) {
    return 'grain';
  }
  if (joined.includes('fruit')) return 'fruit';
  if (joined.includes('vegetable')) return 'vegetable';
  if (joined.includes('legume') || joined.includes('bean') || joined.includes('lentil')) return 'legume';
  if (joined.includes('nut') || joined.includes('oil') || joined.includes('seed')) return 'fat';
  if (joined.includes('meal') || joined.includes('soup')) return 'meal';
  return 'snack';
}

function sanitizeLuceneQuery(raw: string): string {
  const cleaned = raw
    .replace(/["():/\\^~*?!\[\]{}+-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned) return cleaned;
  return raw
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractBrand(raw: unknown): string | null {
  let first = '';
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === 'string' && item.trim()) {
        first = item.trim();
        break;
      }
    }
  } else if (typeof raw === 'string' && raw.trim()) {
    for (const part of raw.split(',')) {
      if (part.trim()) {
        first = part.trim();
        break;
      }
    }
  }
  if (!first) return null;
  const stripped = first.replace(/^[a-z]{2}:/i, '').trim();
  return stripped || null;
}

function detectBaseUnit(p: Record<string, unknown>): 'g' | 'ml' {
  const unit =
    typeof p.serving_quantity_unit === 'string'
      ? p.serving_quantity_unit.trim().toLowerCase()
      : '';
  if (unit === 'ml' || unit === 'l' || unit === 'cl' || unit === 'dl') {
    return 'ml';
  }
  const quantityStr = typeof p.quantity === 'string' ? p.quantity : '';
  if (/\b\d+([.,]\d+)?\s*(ml|cl|dl|l)\b/i.test(quantityStr)) {
    return 'ml';
  }
  return 'g';
}

export function normalizeOffProduct(p: Record<string, unknown>): ExternalFoodCandidate | null {
  const name =
    (typeof p.product_name_tr === 'string' && p.product_name_tr.trim()) ||
    (typeof p.product_name === 'string' && p.product_name.trim()) ||
    (typeof p.product_name_en === 'string' && p.product_name_en.trim()) ||
    '';
  if (!name) return null;

  const nutriments = (p.nutriments && typeof p.nutriments === 'object'
    ? p.nutriments
    : {}) as Record<string, unknown>;

  let kcal = Number(nutriments['energy-kcal_100g'] ?? nutriments['energy-kcal']);
  if (!Number.isFinite(kcal) || kcal < 0) {
    const kj = Number(nutriments['energy_100g']);
    kcal = Number.isFinite(kj) && kj > 0 ? Math.round(kj / 4.184) : 0;
  }

  const protein = Math.max(0, Number(nutriments['proteins_100g']) || 0);
  const carbs = Math.max(0, Number(nutriments['carbohydrates_100g']) || 0);
  const fat = Math.max(0, Number(nutriments['fat_100g']) || 0);
  const fiber = Math.max(0, Number(nutriments['fiber_100g']) || 0);
  const barcode = typeof p.code === 'string' && p.code.trim() ? p.code.trim() : null;
  const brand = extractBrand(p.brands);

  const servings: FoodServing[] = [];
  const servingQuantity = Number(p.serving_quantity);
  if (Number.isFinite(servingQuantity) && servingQuantity > 0 && servingQuantity <= 1000) {
    servings.push({
      label: typeof p.serving_size === 'string' && p.serving_size.trim()
        ? t('1 porsiyon ({size})', { size: p.serving_size.trim() })
        : t('1 porsiyon ({size})', { size: `${Math.round(servingQuantity)} g` }),
      grams: Math.round(servingQuantity * 10) / 10,
    });
  }

  return {
    external_id: barcode || `${name}-${brand ?? ''}`,
    name,
    brand,
    barcode,
    category: pickCategory(p.categories_tags ?? p.categories),
    base_unit: detectBaseUnit(p),
    calories_per_100: Math.round(kcal * 10) / 10,
    protein_per_100: Math.round(protein * 10) / 10,
    carbs_per_100: Math.round(carbs * 10) / 10,
    fat_per_100: Math.round(fat * 10) / 10,
    fiber_per_100: Math.round(fiber * 10) / 10,
    servings,
  };
}

function hasNutritionData(c: ExternalFoodCandidate): boolean {
  return c.calories_per_100 > 0 || c.protein_per_100 > 0 || c.carbs_per_100 > 0 || c.fat_per_100 > 0;
}

function dedupeAndRankCandidates(list: ExternalFoodCandidate[]): ExternalFoodCandidate[] {
  const seen = new Set<string>();
  const withMacros: ExternalFoodCandidate[] = [];
  const withoutMacros: ExternalFoodCandidate[] = [];

  for (const item of list) {
    const key = item.barcode
      ? `b:${item.barcode}`
      : `n:${item.name.toLocaleLowerCase('tr-TR')}|${(item.brand ?? '').toLocaleLowerCase('tr-TR')}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (hasNutritionData(item)) {
      withMacros.push(item);
    } else {
      withoutMacros.push(item);
    }
  }

  return [...withMacros, ...withoutMacros].slice(0, 20);
}

type FetchJsonResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; isTimeout: boolean; isRateLimit: boolean };

function isRetryableStatus(status: number): boolean {
  return status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchJsonWithRetry<T>(
  url: string,
  opts: { timeoutMs: number; retries: number }
): Promise<FetchJsonResult<T>> {
  let lastStatus = 502;
  let lastTimeout = false;
  let lastRateLimit = false;
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (typeof window === 'undefined') {
    headers['User-Agent'] = OFF_USER_AGENT;
  }

  for (let attempt = 0; attempt <= opts.retries; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), opts.timeoutMs);
    try {
      const res = await fetch(url, {
        headers,
        signal: controller.signal,
        cache: 'no-store',
      });

      if (res.status === 404) {
        return { ok: false, status: 404, isTimeout: false, isRateLimit: false };
      }

      if (!res.ok) {
        lastStatus = res.status;
        lastTimeout = res.status === 504;
        lastRateLimit = res.status === 429;
        if (attempt < opts.retries && isRetryableStatus(res.status)) {
          await sleep(350 * (attempt + 1) + Math.floor(Math.random() * 150));
          continue;
        }
        return {
          ok: false,
          status: lastStatus,
          isTimeout: lastTimeout,
          isRateLimit: lastRateLimit,
        };
      }

      try {
        const data = (await res.json()) as T;
        return { ok: true, data };
      } catch {
        lastStatus = 502;
        lastTimeout = false;
        lastRateLimit = false;
        if (attempt < opts.retries) {
          await sleep(350 * (attempt + 1) + Math.floor(Math.random() * 150));
          continue;
        }
        return { ok: false, status: 502, isTimeout: false, isRateLimit: false };
      }
    } catch (err) {
      const isAbort = (err as Error)?.name === 'AbortError';
      lastStatus = isAbort ? 504 : 502;
      lastTimeout = isAbort;
      lastRateLimit = false;
      if (attempt < opts.retries) {
        await sleep(350 * (attempt + 1) + Math.floor(Math.random() * 150));
        continue;
      }
      return {
        ok: false,
        status: lastStatus,
        isTimeout: lastTimeout,
        isRateLimit: false,
      };
    } finally {
      clearTimeout(timeout);
    }
  }

  return {
    ok: false,
    status: lastStatus,
    isTimeout: lastTimeout,
    isRateLimit: lastRateLimit,
  };
}

export async function searchExternalFoods(q: string): Promise<ExternalFoodCandidate[]> {
  // Serving labels and error texts depend on the locale, so it is part of the key.
  const cacheKey = `${getLocale()}:${q.toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ').trim()}`;
  const cached = getCachedValue(searchCache, cacheKey);
  if (cached) return cached;

  const existingFlight = inFlightSearches.get(cacheKey);
  if (existingFlight) return existingFlight;

  const promise = (async () => {
    let sawRateLimit = false;
    let sawTimeout = false;

    const recordFailure = (res: { isRateLimit: boolean; isTimeout: boolean }) => {
      if (res.isRateLimit) sawRateLimit = true;
      if (res.isTimeout) sawTimeout = true;
    };

    // Provider 1: Search-a-licious (Elasticsearch)
    const safeQ = sanitizeLuceneQuery(q);
    if (safeQ.length >= 2) {
      const trQuery = `${safeQ} countries:"en:turkey"`;
      const trUrl = `https://search.openfoodfacts.org/search?q=${encodeURIComponent(trQuery)}&langs=tr,en&page_size=20&fields=${OFF_FIELDS}`;
      const trRes = await fetchJsonWithRetry<{ hits?: Array<Record<string, unknown>> }>(trUrl, {
        timeoutMs: 6000,
        retries: 1,
      });

      if (trRes.ok) {
        const trCandidates = (trRes.data.hits || [])
          .map(normalizeOffProduct)
          .filter((x): x is ExternalFoodCandidate => Boolean(x));

        let merged = trCandidates;
        if (trCandidates.length < 6) {
          const globalUrl = `https://search.openfoodfacts.org/search?q=${encodeURIComponent(safeQ)}&langs=tr,en&page_size=20&fields=${OFF_FIELDS}`;
          const globalRes = await fetchJsonWithRetry<{ hits?: Array<Record<string, unknown>> }>(
            globalUrl,
            { timeoutMs: 6000, retries: 1 }
          );
          if (globalRes.ok) {
            const globalCandidates = (globalRes.data.hits || [])
              .map(normalizeOffProduct)
              .filter((x): x is ExternalFoodCandidate => Boolean(x));
            merged = [...trCandidates, ...globalCandidates];
          }
        }

        const ranked = dedupeAndRankCandidates(merged);
        setCachedValue(searchCache, cacheKey, ranked, SEARCH_CACHE_TTL_MS);
        return ranked;
      }
      recordFailure(trRes);
    }

    // Provider 2: World legacy search fallback
    const worldUrl = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&cc=tr&lc=tr&search_simple=1&action=process&json=1&page_size=20&fields=${OFF_FIELDS}`;
    const worldRes = await fetchJsonWithRetry<{ products?: Array<Record<string, unknown>> }>(
      worldUrl,
      { timeoutMs: 10000, retries: 1 }
    );
    if (worldRes.ok) {
      const ranked = dedupeAndRankCandidates(
        (worldRes.data.products || [])
          .map(normalizeOffProduct)
          .filter((x): x is ExternalFoodCandidate => Boolean(x))
      );
      setCachedValue(searchCache, cacheKey, ranked, SEARCH_CACHE_TTL_MS);
      return ranked;
    }
    recordFailure(worldRes);

    // Provider 3: TR subdomain legacy search fallback
    const trLegacyUrl = `https://tr.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=20&fields=${OFF_FIELDS}`;
    const trLegacyRes = await fetchJsonWithRetry<{ products?: Array<Record<string, unknown>> }>(
      trLegacyUrl,
      { timeoutMs: 10000, retries: 0 }
    );
    if (trLegacyRes.ok) {
      const ranked = dedupeAndRankCandidates(
        (trLegacyRes.data.products || [])
          .map(normalizeOffProduct)
          .filter((x): x is ExternalFoodCandidate => Boolean(x))
      );
      setCachedValue(searchCache, cacheKey, ranked, SEARCH_CACHE_TTL_MS);
      return ranked;
    }
    recordFailure(trLegacyRes);

    if (sawRateLimit) {
      throw new UpstreamSearchError(
        t('Open Food Facts istek limiti aşıldı. Lütfen birkaç saniye bekleyip tekrar deneyin.'),
        429
      );
    }
    if (sawTimeout) {
      throw new UpstreamSearchError(
        t('Online besin araması zaman aşımına uğradı (internet bağlantınızı veya sunucu erişimini kontrol edin).'),
        504
      );
    }
    throw new UpstreamSearchError(
      t('Open Food Facts sunucuları şu an yanıt vermiyor. Lütfen biraz sonra tekrar deneyin.'),
      502
    );
  })().finally(() => {
    inFlightSearches.delete(cacheKey);
  });

  inFlightSearches.set(cacheKey, promise);
  return promise;
}

export async function lookupExternalBarcode(barcode: string): Promise<ExternalFoodCandidate | null> {
  const cacheKey = `${getLocale()}:${barcode}`;
  const cached = getCachedValue(barcodeCache, cacheKey);
  if (cached !== undefined) return cached;

  const existingFlight = inFlightBarcodes.get(cacheKey);
  if (existingFlight) return existingFlight;

  const promise = (async () => {
    const worldUrl = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode)}.json?fields=${OFF_FIELDS}`;
    const worldRes = await fetchJsonWithRetry<{ status?: number; product?: Record<string, unknown> }>(
      worldUrl,
      { timeoutMs: 6000, retries: 1 }
    );

    if (worldRes.ok) {
      const candidate =
        worldRes.data.status === 1 && worldRes.data.product
          ? normalizeOffProduct(worldRes.data.product)
          : null;
      setCachedValue(barcodeCache, cacheKey, candidate, BARCODE_CACHE_TTL_MS);
      return candidate;
    }

    if (worldRes.status === 404) {
      setCachedValue(barcodeCache, cacheKey, null, BARCODE_CACHE_TTL_MS);
      return null;
    }

    const trUrl = `https://tr.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode)}.json?fields=${OFF_FIELDS}`;
    const trRes = await fetchJsonWithRetry<{ status?: number; product?: Record<string, unknown> }>(
      trUrl,
      { timeoutMs: 8000, retries: 1 }
    );

    if (trRes.ok) {
      const candidate =
        trRes.data.status === 1 && trRes.data.product
          ? normalizeOffProduct(trRes.data.product)
          : null;
      setCachedValue(barcodeCache, cacheKey, candidate, BARCODE_CACHE_TTL_MS);
      return candidate;
    }

    if (trRes.status === 404) {
      setCachedValue(barcodeCache, cacheKey, null, BARCODE_CACHE_TTL_MS);
      return null;
    }

    if (worldRes.isRateLimit || trRes.isRateLimit) {
      throw new UpstreamSearchError(
        t('Open Food Facts istek limiti aşıldı. Lütfen birkaç saniye bekleyip tekrar deneyin.'),
        429
      );
    }
    if (worldRes.isTimeout || trRes.isTimeout) {
      throw new UpstreamSearchError(
        t('Barkod sorgulama zaman aşımına uğradı.'),
        504
      );
    }
    throw new UpstreamSearchError(t('Open Food Facts sunucusuna ulaşılamadı.'), 502);
  })().finally(() => {
    inFlightBarcodes.delete(cacheKey);
  });

  inFlightBarcodes.set(cacheKey, promise);
  return promise;
}
