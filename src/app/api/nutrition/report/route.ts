import { NextResponse } from 'next/server';
import { errorResponse } from '@/lib/http';
import { getLocalDateKey, parseLocalDateKey } from '@/lib/nutrition';
import { getNutritionWeekReport } from '@/lib/nutrition-queries';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const profileId = searchParams.get('profileId') || undefined;
    const selectedDate = searchParams.get('date') || getLocalDateKey();
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(selectedDate) ||
      getLocalDateKey(parseLocalDateKey(selectedDate)) !== selectedDate
    ) {
      return NextResponse.json({ error: 'Geçersiz rapor tarihi.' }, { status: 400 });
    }

    return NextResponse.json(getNutritionWeekReport(profileId, selectedDate));
  } catch (err) {
    return errorResponse(err, 500);
  }
}