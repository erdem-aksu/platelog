import { NextResponse } from 'next/server';
import { addNutritionLog, getDailyNutrition } from '@/lib/nutrition-queries';
import { getLocalDateKey } from '@/lib/nutrition';
import { errorResponse } from '@/lib/http';
import { withLocale } from '@/lib/i18n/server';

async function handleGET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const profileId = searchParams.get('profileId') || undefined;
    const dateKey = searchParams.get('date') || getLocalDateKey();
    const data = getDailyNutrition(profileId, dateKey);
    return NextResponse.json(data);
  } catch (err) {
    return errorResponse(err, 500);
  }
}

async function handlePOST(req: Request) {
  try {
    const body = await req.json();
    const entry = addNutritionLog({
      profile_id: body?.profile_id,
      date_key: body?.date_key,
      meal_type: body?.meal_type,
      food_id: body?.food_id,
      food_name: body?.food_name,
      brand: body?.brand,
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
    return NextResponse.json({ entry }, { status: 201 });
  } catch (err) {
    return errorResponse(err, 400);
  }
}

export const GET = withLocale(handleGET);
export const POST = withLocale(handlePOST);
