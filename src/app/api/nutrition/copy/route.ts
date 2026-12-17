import { NextResponse } from 'next/server';
import { copyNutritionDayOrMeal } from '@/lib/nutrition-queries';
import { errorResponse } from '@/lib/http';
import { withLocale } from '@/lib/i18n/server';

async function handlePOST(req: Request) {
  try {
    const body = await req.json();
    const res = copyNutritionDayOrMeal({
      profile_id: body?.profile_id,
      from_date: String(body?.from_date ?? ''),
      to_date: String(body?.to_date ?? ''),
      meal_type: body?.meal_type,
    });
    return NextResponse.json(res);
  } catch (err) {
    return errorResponse(err, 400);
  }
}

export const POST = withLocale(handlePOST);
