import { NextResponse } from 'next/server';
import {
  getNutritionMonthlyCorrelation,
  getNutritionWeeklyCorrelation,
} from '@/lib/nutrition-queries';
import { errorResponse } from '@/lib/http';
import { withLocale } from '@/lib/i18n/server';

async function handleGET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const profileId = searchParams.get('profileId') || undefined;
    const weeks = Number(searchParams.get('weeks')) || 4;
    const months = Number(searchParams.get('months')) || 12;
    const buckets = getNutritionWeeklyCorrelation(profileId, weeks);
    const monthlyBuckets = getNutritionMonthlyCorrelation(profileId, months);
    return NextResponse.json({ weeks: buckets, months: monthlyBuckets });
  } catch (err) {
    return errorResponse(err, 500);
  }
}

export const GET = withLocale(handleGET);
