import { NextResponse } from 'next/server';
import { deleteNutritionLog, updateNutritionLog } from '@/lib/nutrition-queries';
import { errorResponse } from '@/lib/http';
import { withLocale } from '@/lib/i18n/server';
import { t } from '@/lib/i18n';

async function handlePATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const entry = updateNutritionLog(Number(id), body?.profile_id, {
      meal_type: body?.meal_type,
      serving_label: body?.serving_label,
      serving_qty: body?.serving_qty !== undefined ? Number(body.serving_qty) : undefined,
      grams: body?.grams !== undefined ? Number(body.grams) : undefined,
      calories: body?.calories !== undefined ? Number(body.calories) : undefined,
      protein_g: body?.protein_g !== undefined ? Number(body.protein_g) : undefined,
      carbs_g: body?.carbs_g !== undefined ? Number(body.carbs_g) : undefined,
      fat_g: body?.fat_g !== undefined ? Number(body.fat_g) : undefined,
      fiber_g: body?.fiber_g !== undefined ? Number(body.fiber_g) : undefined,
      notes: body?.notes,
    });
    if (!entry) {
      return NextResponse.json({ error: t('Kayıt bulunamadı.') }, { status: 404 });
    }
    return NextResponse.json({ entry });
  } catch (err) {
    return errorResponse(err, 400);
  }
}

async function handleDELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { searchParams } = new URL(req.url);
    const profileId = searchParams.get('profileId') || undefined;
    const ok = deleteNutritionLog(Number(id), profileId);
    if (!ok) {
      return NextResponse.json({ error: t('Kayıt bulunamadı.') }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err, 500);
  }
}

export const PATCH = withLocale(handlePATCH);
export const DELETE = withLocale(handleDELETE);
