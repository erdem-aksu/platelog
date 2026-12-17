import { NextResponse } from 'next/server';
import { findFoodByBarcode, upsertCachedExternalFood } from '@/lib/nutrition-queries';
import {
  lookupExternalBarcode,
  searchExternalFoods,
  UpstreamSearchError,
} from '@/lib/openfoodfacts';
import type { ExternalFoodCandidate } from '@/lib/types';
import { errorResponse } from '@/lib/http';
import { withLocale } from '@/lib/i18n/server';
import { t } from '@/lib/i18n';

const FOOD_CATEGORIES = new Set<string>([
  'protein', 'dairy', 'grain', 'vegetable', 'fruit', 'legume', 'fat', 'snack', 'drink', 'meal', 'other',
]);

function cleanStr(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null;
  const t = v.trim().slice(0, max);
  return t || null;
}

function cleanNum(v: unknown, max: number): number {
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(n, max);
}

/** Validates a food candidate sent by the client and reduces it to safe fields. */
function sanitizeCandidate(raw: unknown): ExternalFoodCandidate | null {
  if (!raw || typeof raw !== 'object') return null;
  const c = raw as Record<string, unknown>;
  const name = cleanStr(c.name, 200);
  if (!name) return null;
  const barcode = cleanStr(c.barcode, 32);
  if (barcode && !/^[0-9A-Za-z-]+$/.test(barcode)) return null;
  const servings = Array.isArray(c.servings)
    ? c.servings.slice(0, 20).map((s) => {
        const o = (s && typeof s === 'object' ? s : {}) as Record<string, unknown>;
        return { label: cleanStr(o.label, 80) ?? '', grams: cleanNum(o.grams, 10000) };
      })
    : [];
  const category = typeof c.category === 'string' && FOOD_CATEGORIES.has(c.category) ? c.category : 'snack';
  return {
    external_id: cleanStr(c.external_id, 64) ?? '',
    name,
    brand: cleanStr(c.brand, 120),
    barcode,
    category: category as ExternalFoodCandidate['category'],
    base_unit: c.base_unit === 'ml' ? 'ml' : 'g',
    calories_per_100: cleanNum(c.calories_per_100, 1000),
    protein_per_100: cleanNum(c.protein_per_100, 100),
    carbs_per_100: cleanNum(c.carbs_per_100, 100),
    fat_per_100: cleanNum(c.fat_per_100, 100),
    fiber_per_100: cleanNum(c.fiber_per_100, 100),
    servings,
  };
}
async function handleGET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const barcode = searchParams.get('barcode')?.trim();
    const q = searchParams.get('q')?.trim();

    if (barcode) {
      const local = findFoodByBarcode(barcode);
      if (local) {
        return NextResponse.json({ local_food: local, candidates: [] });
      }

      const candidate = await lookupExternalBarcode(barcode);
      return NextResponse.json({
        local_food: null,
        candidates: candidate ? [candidate] : [],
      });
    }

    if (!q || q.length < 2) {
      return NextResponse.json({ candidates: [] });
    }

    const candidates = await searchExternalFoods(q);
    return NextResponse.json({ candidates });
  } catch (err) {
    if (err instanceof UpstreamSearchError) {
      return NextResponse.json(
        { error: err.message, candidates: [] },
        { status: err.status }
      );
    }
    return NextResponse.json(
      {
        error: t('Online besin araması sırasında beklenmeyen bir hata oluştu.'),
        candidates: [],
      },
      { status: 502 }
    );
  }
}

async function handlePOST(req: Request) {
  try {
    const body = await req.json();
    const candidate = sanitizeCandidate(body?.candidate);
    if (!candidate) {
      return NextResponse.json({ error: t('Geçersiz ürün verisi.') }, { status: 400 });
    }
    const food = upsertCachedExternalFood(candidate);
    return NextResponse.json({ food }, { status: 201 });
  } catch (err) {
    return errorResponse(err, 400);
  }
}

export const GET = withLocale(handleGET);
export const POST = withLocale(handlePOST);
