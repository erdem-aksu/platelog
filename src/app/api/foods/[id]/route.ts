import { NextResponse } from 'next/server';
import {
  archiveOrDeleteFood,
  createOrUpdateRecipe,
  getFoodById,
  updateFood,
} from '@/lib/nutrition-queries';
import { errorResponse } from '@/lib/http';
import { withLocale } from '@/lib/i18n/server';
import { t } from '@/lib/i18n';

async function handleGET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const food = getFoodById(id);
    if (!food) {
      return NextResponse.json({ error: t('Besin bulunamadı.') }, { status: 404 });
    }
    return NextResponse.json({ food });
  } catch (err) {
    return errorResponse(err, 500);
  }
}

async function handlePATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    if (Array.isArray(body?.items)) {
      const recipe = createOrUpdateRecipe({
        id,
        name: String(body?.name ?? ''),
        portions: Number(body?.portions) || 1,
        category: body?.category || 'meal',
        items: body.items,
      });
      return NextResponse.json({ food: recipe });
    }

    const food = updateFood(id, {
      name: body?.name,
      brand: body?.brand,
      barcode: body?.barcode,
      category: body?.category,
      base_unit: body?.base_unit,
      calories_per_100: body?.calories_per_100,
      protein_per_100: body?.protein_per_100,
      carbs_per_100: body?.carbs_per_100,
      fat_per_100: body?.fat_per_100,
      fiber_per_100: body?.fiber_per_100,
      servings: body?.servings,
      is_archived: typeof body?.is_archived === 'boolean' ? body.is_archived : undefined,
    });
    if (!food) {
      return NextResponse.json({ error: t('Besin bulunamadı.') }, { status: 404 });
    }
    return NextResponse.json({ food });
  } catch (err) {
    return errorResponse(err, 400);
  }
}

async function handleDELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const result = archiveOrDeleteFood(id);
    if (result.action === 'not_found') {
      return NextResponse.json({ error: t('Besin bulunamadı.') }, { status: 404 });
    }
    return NextResponse.json({ ok: true, action: result.action });
  } catch (err) {
    return errorResponse(err, 500);
  }
}

export const GET = withLocale(handleGET);
export const PATCH = withLocale(handlePATCH);
export const DELETE = withLocale(handleDELETE);
